import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';

export interface DedupeLinesOptions {
  /**
   * `first` (default) and `last` keep one of each line. `once` keeps the lines that have no copy,
   * `repeated` one of each line that has, and `all` every line, for sorting or trimming only.
   */
  keep?: 'first' | 'last' | 'once' | 'repeated' | 'all';
  sort?: 'none' | 'asc' | 'desc';
  ignoreCase?: boolean;
  trim?: boolean;
  removeEmpty?: boolean;
}

export const LINES_HARD_BYTES = 10 * 1024 * 1024;

export const DEDUPE_LINES_CODES = [
  'LINES_EMPTY_INPUT',
  'LINES_REMOVED',
  'LINES_SPACES_DIFFER',
  'LINES_NONE_LEFT',
  'INPUT_TOO_LARGE',
] as const;

const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** Blank lines separate groups, so they are not duplicates of each other. */
export const engine: Engine<DedupeLinesOptions | undefined> = (input, options, ctx) => {
  const { keep = 'first', sort = 'none', ignoreCase = false } = options ?? {};
  const trim = options?.trim ?? false;
  const removeEmpty = options?.removeEmpty ?? false;
  const at = (
    severity: Diagnostic['severity'],
    code: (typeof DEDUPE_LINES_CODES)[number],
    message: string,
    line = 1,
    offset = 0,
  ): Diagnostic => ({ severity, code, message, line, column: 1, offset });

  if (input.trim() === '')
    return {
      ok: false,
      diagnostics: [at('error', 'LINES_EMPTY_INPUT', 'There are no lines with text.')],
    };
  if (utf8ByteLength(input) > LINES_HARD_BYTES)
    return {
      ok: false,
      diagnostics: [
        at(
          'error',
          'INPUT_TOO_LARGE',
          `The text is larger than the ${formatBytes(LINES_HARD_BYTES)} limit.`,
        ),
      ],
    };

  const lineBreak = /\r\n|\r|\n/.exec(input)?.[0] ?? '\n';
  const raw = input.split(/\r\n|\r|\n/);
  const endsWithBreak = raw.length > 1 && raw.at(-1) === '';
  if (endsWithBreak) raw.pop();
  const lines = trim ? raw.map((line) => line.trim()) : raw;
  const blank = (line: string) => line.trim() === '';
  const keyOf = (line: string) => (ignoreCase ? line.toLowerCase() : line);

  const copies = new Map<string, { first: number; last: number; n: number }>();
  for (const [i, line] of lines.entries()) {
    if (i % 65536 === 0) ctx.progress(i, lines.length);
    if (blank(line)) continue;
    const key = keyOf(line);
    const known = copies.get(key);
    if (known) {
      known.last = i;
      known.n++;
    } else copies.set(key, { first: i, last: i, n: 1 });
  }

  let firstRemoved = -1;
  let removed = 0;
  let emptyRemoved = 0;
  let kept = lines.filter((line, i) => {
    if (blank(line)) {
      if (removeEmpty) {
        emptyRemoved++;
        if (firstRemoved < 0) firstRemoved = i;
      }
      return !removeEmpty;
    }
    const seen = copies.get(keyOf(line));
    if (!seen || keep === 'all') return true;
    const stays =
      keep === 'once'
        ? seen.n === 1
        : keep === 'last'
          ? i === seen.last
          : i === seen.first && (keep !== 'repeated' || seen.n > 1);
    if (!stays) {
      removed++;
      if (firstRemoved < 0) firstRemoved = i;
    }
    return stays;
  });
  const left = kept.filter((line) => !blank(line)).length;

  if (sort !== 'none') {
    // Numbers count as numbers, so "item 2" comes before "item 10". Blank lines have no place in a list.
    const { compare } = new Intl.Collator('en', { numeric: true });
    kept = kept.filter((line) => !blank(line)).sort(compare);
    if (sort === 'desc') kept.reverse();
  }

  const diagnostics: Diagnostic[] = [];
  const offsetOf = (index: number) => {
    let offset = 0;
    const breaks = /\r\n|\r|\n/g;
    for (let line = 0; line < index; line++) {
      const found = breaks.exec(input);
      if (!found) break;
      offset = found.index + found[0].length;
    }
    return offset;
  };
  if (removed + emptyRemoved > 0)
    diagnostics.push(
      at(
        'info',
        'LINES_REMOVED',
        [
          removed ? `${count(removed, 'line')} removed` : '',
          emptyRemoved ? `${count(emptyRemoved, 'empty line')} removed` : '',
          `${count(left, 'line')} left.`,
        ]
          .filter(Boolean)
          .join(', '),
        Math.max(firstRemoved, 0) + 1,
        offsetOf(Math.max(firstRemoved, 0)),
      ),
    );
  if (left === 0)
    diagnostics.push(
      at('info', 'LINES_NONE_LEFT', 'No line fits this choice, so the result has no text.'),
    );
  if (!trim && keep !== 'all') {
    const trimmed = new Map<string, number>();
    for (const [key, { first }] of copies) {
      const short = key.trim();
      const other = trimmed.get(short);
      if (other === undefined) trimmed.set(short, first);
      else {
        const line = Math.max(other, first);
        diagnostics.push(
          at(
            'info',
            'LINES_SPACES_DIFFER',
            'Some lines differ only in spaces at the start or end. Turn on Trim spaces to treat them as the same.',
            line + 1,
            offsetOf(line),
          ),
        );
        break;
      }
    }
  }
  return {
    ok: true,
    output: kept.join(lineBreak) + (endsWithBreak && kept.length ? lineBreak : ''),
    diagnostics,
  };
};
