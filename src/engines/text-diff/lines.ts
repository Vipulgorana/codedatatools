import { markChange, type TextPart } from '../../workspace/mark-change';
import type { SideBySideRow } from './index';
import { myersDiffIndices, type DiffRun } from './myers';

/** Blocks with more line pairs than this are matched by position only. */
const MAX_PAIRS = 40_000;
/** Lines with less in common than this are not two versions of one line. */
const MIN_SIMILARITY = 0.4;
/** Longer lines get one mark from the first to the last change. */
const MAX_WORD_LINE = 5_000;
const MAX_WORD_STEPS = 400;

const words = (line: string) =>
  line.slice(0, 1_000).match(/[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];

/** Share of words that two lines have in common, from 0 to 1. */
function similarity(a: readonly string[], b: readonly string[]): number {
  if (a.length + b.length === 0) return 0;
  const left = new Map<string, number>();
  for (const w of a) left.set(w, (left.get(w) ?? 0) + 1);
  let shared = 0;
  for (const w of b) {
    const n = left.get(w) ?? 0;
    if (n > 0) shared++;
    left.set(w, n - 1);
  }
  return (2 * shared) / (a.length + b.length);
}

/** Pairs of old and new lines that belong together, in order, with the highest total similarity. */
function pairLines(dels: readonly string[], ins: readonly string[]): [number, number][] {
  if (dels.length * ins.length > MAX_PAIRS) return [];
  const left = dels.map(words);
  const right = ins.map(words);
  const width = ins.length + 1;
  const score = new Float64Array((dels.length + 1) * width);
  const sim = new Float64Array(score.length);
  for (let i = dels.length - 1; i >= 0; i--)
    for (let j = ins.length - 1; j >= 0; j--) {
      const at = i * width + j;
      const s = similarity(left[i] ?? [], right[j] ?? []);
      sim[at] = s >= MIN_SIMILARITY ? s : 0;
      score[at] = Math.max(
        score[at + width] ?? 0,
        score[at + 1] ?? 0,
        s >= MIN_SIMILARITY ? s + (score[at + width + 1] ?? 0) : 0,
      );
    }
  const pairs: [number, number][] = [];
  for (let i = 0, j = 0; i < dels.length && j < ins.length;) {
    const at = i * width + j;
    const s = sim[at] ?? 0;
    if (s > 0 && score[at] === s + (score[at + width + 1] ?? 0)) pairs.push([i++, j++]);
    else if (score[at] === score[at + width]) i++;
    else j++;
  }
  return pairs;
}

/** Lines of both texts in one list of rows. Two versions of one line share a row. */
export function layoutLines(
  left: readonly string[],
  right: readonly string[],
  runs: readonly DiffRun[],
): SideBySideRow[] {
  const text = (token: string | undefined) => (token ?? '').replace(/\n$/, '');
  const rows: SideBySideRow[] = [];
  const removed = (a: number) =>
    rows.push({ kind: 'removed', leftLine: a + 1, leftText: text(left[a]), rightText: '' });
  const added = (b: number) =>
    rows.push({ kind: 'added', rightLine: b + 1, leftText: '', rightText: text(right[b]) });
  const both = (kind: 'equal' | 'changed', a: number, b: number) =>
    rows.push({
      kind,
      leftLine: a + 1,
      rightLine: b + 1,
      leftText: text(left[a]),
      rightText: text(right[b]),
    });

  /** Lines without a partner: as changed lines if the numbers match, else as removed and added. */
  const unpaired = (aFrom: number, aTo: number, bFrom: number, bTo: number) => {
    const size = aTo - aFrom;
    const large = size * (bTo - bFrom) > MAX_PAIRS;
    const pairs = size === bTo - bFrom ? size : large ? Math.min(size, bTo - bFrom) : 0;
    for (let k = 0; k < pairs; k++) both('changed', aFrom + k, bFrom + k);
    for (let a = aFrom + pairs; a < aTo; a++) removed(a);
    for (let b = bFrom + pairs; b < bTo; b++) added(b);
  };

  let a = 0;
  let b = 0;
  let aEnd = 0;
  let bEnd = 0;
  const flush = () => {
    const pairs = pairLines(left.slice(a, aEnd), right.slice(b, bEnd));
    let i = a;
    let j = b;
    for (const [da, db] of pairs) {
      unpaired(i, a + da, j, b + db);
      both('changed', a + da, b + db);
      i = a + da + 1;
      j = b + db + 1;
    }
    unpaired(i, aEnd, j, bEnd);
  };
  for (const run of runs) {
    if (run.kind === 'delete') aEnd = run.aTo;
    else if (run.kind === 'insert') bEnd = run.bTo;
    else {
      flush();
      for (let k = 0; k < run.aTo - run.aFrom; k++) {
        // Both texts end with a line break: there is no further line to show.
        const last = run.aFrom + k === left.length - 1 && run.bFrom + k === right.length - 1;
        if (last && left.length > 1 && left.at(-1) === '' && right.at(-1) === '') continue;
        both('equal', run.aFrom + k, run.bFrom + k);
      }
      a = aEnd = run.aTo;
      b = bEnd = run.bTo;
    }
  }
  flush();
  return rows;
}

const segmenter = new Intl.Segmenter('und', { granularity: 'word' });

/** Marks the words that differ between two versions of a line. */
export function markWords(
  left: string,
  right: string,
  options: { ignoreWhitespace: boolean; ignoreCase: boolean },
): { left: TextPart[]; right: TextPart[] } {
  if (Math.max(left.length, right.length) > MAX_WORD_LINE) return markChange(left, right);
  const split = (s: string) => Array.from(segmenter.segment(s), (w) => w.segment);
  const key = (word: string) => {
    const spaced = options.ignoreWhitespace && !word.trim() ? ' ' : word;
    return options.ignoreCase ? spaced.toLowerCase() : spaced;
  };
  const a = split(left);
  const b = split(right);
  const diff = myersDiffIndices(a.map(key), b.map(key), MAX_WORD_STEPS);
  if (!diff.ok) return markChange(left, right);

  const parts = { left: [] as TextPart[], right: [] as TextPart[] };
  const add = (to: TextPart[], tokens: string[], mark: boolean) => {
    const text = tokens.join('');
    if (!text) return;
    const last = to.at(-1);
    if (last?.mark === mark) last.text += text;
    else to.push({ text, mark });
  };
  let shared = 0;
  for (const run of diff.edits) {
    const equal = run.kind === 'equal';
    if (run.kind !== 'insert') add(parts.left, a.slice(run.aFrom, run.aTo), !equal);
    if (run.kind !== 'delete') add(parts.right, b.slice(run.bFrom, run.bTo), !equal);
    if (equal) shared += a.slice(run.aFrom, run.aTo).join('').trim().length;
  }
  // Marks around single shared letters or commas would only be noise.
  if (shared * 4 < Math.min(left.trim().length, right.trim().length)) {
    const whole = (text: string) => (text ? [{ text, mark: true }] : []);
    return { left: whole(left), right: whole(right) };
  }
  return parts;
}
