import type { Diagnostic, Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';

export type DiffGranularity = 'line' | 'word' | 'char';

export interface TextDiffOptions {
  granularity?: DiffGranularity | undefined;
  ignoreWhitespace?: boolean | undefined;
  ignoreCase?: boolean | undefined;
}

export const TEXT_DIFF_HARD_BYTES = 2 * 1024 * 1024; // 2 MiB combined
export const TEXT_DIFF_MAX_TOKENS_PER_SIDE = 25_000;
export const TEXT_DIFF_MAX_CHARS_PER_SIDE = 12_000;
export const TEXT_DIFF_MAX_EDIT_D = 4_000;
export const TEXT_DIFF_MAX_OUTPUT_OPS = 30_000;

export type DiffOpKind = 'equal' | 'insert' | 'delete';

export interface TextDiffOp {
  kind: DiffOpKind;
  value: string;
}

export interface SideBySideRow {
  kind: 'equal' | 'changed' | 'added' | 'removed';
  leftLine?: number;
  rightLine?: number;
  leftText: string;
  rightText: string;
}

export interface TextDiffSummary {
  added: number;
  removed: number;
  changed: number;
  unchanged: number;
  truncated: boolean;
}

export interface TextDiffData {
  granularity: DiffGranularity;
  ops: TextDiffOp[];
  sideRows: SideBySideRow[];
  summary: TextDiffSummary;
}

const wordSegmenter = new Intl.Segmenter('und', { granularity: 'word' });
const graphemeSegmenter = new Intl.Segmenter('und', { granularity: 'grapheme' });

function tokenize(text: string, granularity: DiffGranularity): string[] {
  if (text.length === 0) return [];
  if (granularity === 'line') {
    const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    // Keep line breaks attached cleanly via split preserving segments per line
    const parts = normalized.split('\n');
    return parts.map((line, idx) => (idx < parts.length - 1 ? `${line}\n` : line));
  }
  if (granularity === 'word') {
    const out: string[] = [];
    for (const seg of wordSegmenter.segment(text)) {
      out.push(seg.segment);
    }
    return out;
  }
  return Array.from(graphemeSegmenter.segment(text), (s) => s.segment);
}

function normalizeForKey(
  token: string,
  granularity: DiffGranularity,
  opts: { ignoreWs: boolean; ignoreCase: boolean },
): string {
  let k = token;
  if (opts.ignoreWs) {
    if (granularity === 'line') {
      const hasNl = k.endsWith('\n');
      const body = (hasNl ? k.slice(0, -1) : k).trim().replace(/[ \t]+/g, ' ');
      k = hasNl ? `${body}\n` : body;
    } else if (/^\s+$/u.test(k)) {
      k = ' ';
    } else {
      k = k.trim();
    }
  }
  if (opts.ignoreCase) {
    k = k.toLowerCase();
  }
  return k;
}

interface Range {
  aStart: number;
  aEnd: number;
  bStart: number;
  bEnd: number;
}

/**
 * Linear-space Myers `O((N+M)D)` middle-snake solver (`O(D)` stack + `O(D)` int buffers).
 * Returns edit script as index runs on `aKeys` / `bKeys`, or `'EDIT_LIMIT'` if `D > maxD`.
 */
function myersDiffIndices(
  aKeys: readonly string[],
  bKeys: readonly string[],
  maxD: number,
  ctx?: EngineContext,
):
  | {
      ok: true;
      edits: { kind: DiffOpKind; aFrom: number; aTo: number; bFrom: number; bTo: number }[];
    }
  | { ok: false } {
  const result: { kind: DiffOpKind; aFrom: number; aTo: number; bFrom: number; bTo: number }[] = [];

  function findMiddleSnake(
    aStart: number,
    aEnd: number,
    bStart: number,
    bEnd: number,
  ): { x: number; y: number; u: number; v: number } | null {
    const N = aEnd - aStart;
    const M = bEnd - bStart;
    const delta = N - M;
    const odd = (delta & 1) !== 0;
    const maxStep = Math.min(Math.ceil((N + M) / 2), maxD);
    const offset = maxStep + 1;
    const vLen = 2 * offset + 2;
    const vf = new Int32Array(vLen);
    const vb = new Int32Array(vLen);
    vf.fill(-1);
    vb.fill(-1);
    vf[offset + 1] = 0;
    vb[offset + 1] = 0;

    for (let d = 0; d <= maxStep; d++) {
      if ((d & 63) === 0) ctx?.progress(d, maxStep);
      // Forward pass
      for (let k = -d; k <= d; k += 2) {
        const kOff = k + offset;
        let x =
          k === -d || (k !== d && (vf[kOff - 1] ?? 0) < (vf[kOff + 1] ?? 0))
            ? (vf[kOff + 1] ?? 0)
            : (vf[kOff - 1] ?? 0) + 1;
        let y = x - k;
        const startX = x;
        const startY = y;
        while (x < N && y < M && aKeys[aStart + x] === bKeys[bStart + y]) {
          x++;
          y++;
        }
        vf[kOff] = x;

        if (odd && k >= delta - (d - 1) && k <= delta + (d - 1)) {
          const revK = delta - k;
          const bx = vb[revK + offset] ?? -1;
          if (bx >= 0 && x + bx >= N) {
            return {
              x: aStart + startX,
              y: bStart + startY,
              u: aStart + x,
              v: bStart + y,
            };
          }
        }
      }

      // Backward pass
      for (let k = -d; k <= d; k += 2) {
        const kOff = k + offset;
        let x =
          k === -d || (k !== d && (vb[kOff - 1] ?? 0) < (vb[kOff + 1] ?? 0))
            ? (vb[kOff + 1] ?? 0)
            : (vb[kOff - 1] ?? 0) + 1;
        let y = x - k;
        const startX = x;
        const startY = y;
        while (x < N && y < M && aKeys[aEnd - 1 - x] === bKeys[bEnd - 1 - y]) {
          x++;
          y++;
        }
        vb[kOff] = x;

        if (!odd && k >= delta - d && k <= delta + d) {
          const fwdK = delta - k;
          const fx = vf[fwdK + offset] ?? -1;
          if (fx >= 0 && fx + x >= N) {
            return {
              x: aEnd - x,
              y: bEnd - y,
              u: aEnd - startX,
              v: bEnd - startY,
            };
          }
        }
      }
    }
    return null;
  }

  // Iterative work stack preserving left-to-right order (push right subproblem then left)
  const stack: Range[] = [{ aStart: 0, aEnd: aKeys.length, bStart: 0, bEnd: bKeys.length }];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) break;
    let { aStart, aEnd, bStart, bEnd } = cur;

    // Trim common prefix & suffix in O(N)
    while (aStart < aEnd && bStart < bEnd && aKeys[aStart] === bKeys[bStart]) {
      result.push({
        kind: 'equal',
        aFrom: aStart,
        aTo: aStart + 1,
        bFrom: bStart,
        bTo: bStart + 1,
      });
      aStart++;
      bStart++;
    }
    const suffixStartA = aEnd;
    let tailLen = 0;
    while (
      aStart < aEnd - tailLen &&
      bStart < bEnd - tailLen &&
      aKeys[aEnd - 1 - tailLen] === bKeys[bEnd - 1 - tailLen]
    ) {
      tailLen++;
    }
    aEnd -= tailLen;
    bEnd -= tailLen;

    const pushTail = () => {
      if (tailLen > 0) {
        stack.push({
          aStart: suffixStartA - tailLen,
          aEnd: suffixStartA,
          bStart: bEnd,
          bEnd: bEnd + tailLen,
        });
      }
    };

    if (aStart === aEnd && bStart === bEnd) {
      pushTail();
      continue;
    }
    if (aStart === aEnd) {
      result.push({ kind: 'insert', aFrom: aStart, aTo: aStart, bFrom: bStart, bTo: bEnd });
      pushTail();
      continue;
    }
    if (bStart === bEnd) {
      result.push({ kind: 'delete', aFrom: aStart, aTo: aEnd, bFrom: bStart, bTo: bStart });
      pushTail();
      continue;
    }

    const snake = findMiddleSnake(aStart, aEnd, bStart, bEnd);
    if (!snake) {
      return { ok: false };
    }

    pushTail();
    // Push in reverse order onto LIFO stack: suffix -> middle snake -> prefix
    stack.push({ aStart: snake.u, aEnd, bStart: snake.v, bEnd });
    if (snake.u > snake.x || snake.v > snake.y) {
      stack.push({ aStart: snake.x, aEnd: snake.u, bStart: snake.y, bEnd: snake.v });
    }
    stack.push({ aStart, aEnd: snake.x, bStart, bEnd: snake.y });
  }

  return { ok: true, edits: result };
}

function buildLineSideRows(ops: readonly TextDiffOp[]): SideBySideRow[] {
  // Split ops into discrete lines per op kind and pair adjacent delete+insert blocks as changed rows
  const expanded: { kind: DiffOpKind; lineText: string }[] = [];
  for (const op of ops) {
    const rawLines = op.value.split('\n');
    // Ignore phantom trailing '' when value ends with '\n'
    const count = op.value.endsWith('\n') ? rawLines.length - 1 : rawLines.length;
    for (let i = 0; i < count; i++) {
      expanded.push({ kind: op.kind, lineText: rawLines[i] ?? '' });
    }
  }

  const rows: SideBySideRow[] = [];
  let lNo = 1;
  let rNo = 1;
  let i = 0;
  while (i < expanded.length) {
    const item = expanded[i];
    if (!item) break;
    if (item.kind === 'equal') {
      rows.push({
        kind: 'equal',
        leftLine: lNo++,
        rightLine: rNo++,
        leftText: item.lineText,
        rightText: item.lineText,
      });
      i++;
      continue;
    }

    const dels: string[] = [];
    const ins: string[] = [];
    while (i < expanded.length && expanded[i]?.kind !== 'equal') {
      const cur = expanded[i];
      if (!cur) break;
      if (cur.kind === 'delete') dels.push(cur.lineText);
      else if (cur.kind === 'insert') ins.push(cur.lineText);
      i++;
    }
    const maxLen = Math.max(dels.length, ins.length);
    for (let k = 0; k < maxLen; k++) {
      const l = dels[k];
      const r = ins[k];
      if (l !== undefined && r !== undefined) {
        rows.push({
          kind: 'changed',
          leftLine: lNo++,
          rightLine: rNo++,
          leftText: l,
          rightText: r,
        });
      } else if (l !== undefined) {
        rows.push({
          kind: 'removed',
          leftLine: lNo++,
          leftText: l,
          rightText: '',
        });
      } else if (r !== undefined) {
        rows.push({
          kind: 'added',
          rightLine: rNo++,
          leftText: '',
          rightText: r,
        });
      }
    }
  }
  return rows;
}

export function compareTexts(
  leftInput: string,
  rightInput: string,
  options: TextDiffOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const granularity: DiffGranularity =
    options.granularity === 'word' || options.granularity === 'char' ? options.granularity : 'line';
  const ignoreWs = options.ignoreWhitespace === true;
  const ignoreCase = options.ignoreCase === true;

  const combinedBytes = utf8ByteLength(leftInput) + utf8ByteLength(rightInput);
  if (combinedBytes > TEXT_DIFF_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Combined input is ${combinedBytes.toLocaleString('en-US')} bytes; the limit is 2 MiB.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const leftTokens = tokenize(leftInput, granularity);
  const rightTokens = tokenize(rightInput, granularity);

  const tokenCap =
    granularity === 'char' ? TEXT_DIFF_MAX_CHARS_PER_SIDE : TEXT_DIFF_MAX_TOKENS_PER_SIDE;
  if (leftTokens.length > tokenCap || rightTokens.length > tokenCap) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'DIFF_INPUT_TOO_LARGE_FOR_GRANULARITY',
          message: `${granularity === 'char' ? 'Character' : 'Line/Word'} diff allows up to ${tokenCap.toLocaleString('en-US')} tokens per side. Try Line mode or shorter excerpts.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const normOpts = { ignoreWs, ignoreCase };
  const aKeys = leftTokens.map((t) => normalizeForKey(t, granularity, normOpts));
  const bKeys = rightTokens.map((t) => normalizeForKey(t, granularity, normOpts));

  const diffRes = myersDiffIndices(aKeys, bKeys, TEXT_DIFF_MAX_EDIT_D, ctx);
  if (!diffRes.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'DIFF_EDIT_LIMIT_EXCEEDED',
          message: `Differences exceed ${TEXT_DIFF_MAX_EDIT_D.toLocaleString('en-US')} Myers edit steps. Compare smaller sections cleanly.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  // Merge adjacent same-kind segments into coalesced TextDiffOp entries
  const ops: TextDiffOp[] = [];
  let truncated = false;
  for (const run of diffRes.edits) {
    const chunk =
      run.kind === 'insert'
        ? rightTokens.slice(run.bFrom, run.bTo).join('')
        : leftTokens.slice(run.aFrom, run.aTo).join('');
    if (chunk.length === 0) continue;
    const prev = ops[ops.length - 1];
    if (prev && prev.kind === run.kind) {
      prev.value += chunk;
    } else {
      if (ops.length >= TEXT_DIFF_MAX_OUTPUT_OPS) {
        truncated = true;
        break;
      }
      ops.push({ kind: run.kind, value: chunk });
    }
  }

  const sideRows: SideBySideRow[] =
    granularity === 'line'
      ? buildLineSideRows(ops)
      : ops.map((op) =>
          op.kind === 'equal'
            ? { kind: 'equal', leftText: op.value, rightText: op.value }
            : op.kind === 'delete'
              ? { kind: 'removed', leftText: op.value, rightText: '' }
              : { kind: 'added', leftText: '', rightText: op.value },
        );

  const summary: TextDiffSummary = {
    added: sideRows.filter((r) => r.kind === 'added').length,
    removed: sideRows.filter((r) => r.kind === 'removed').length,
    changed: sideRows.filter((r) => r.kind === 'changed').length,
    unchanged: sideRows.filter((r) => r.kind === 'equal').length,
    truncated,
  };

  // Build plain-text unified diff representation (also used for Copy/Download and docs examples)
  const unifiedLines: string[] = [];
  for (const op of ops) {
    if (granularity === 'line') {
      const prefix = op.kind === 'equal' ? '  ' : op.kind === 'insert' ? '+ ' : '- ';
      const split = op.value.split('\n');
      const count = op.value.endsWith('\n') ? split.length - 1 : split.length;
      for (let k = 0; k < count; k++) {
        unifiedLines.push(`${prefix}${split[k] ?? ''}`);
      }
    } else {
      const tag = op.kind === 'equal' ? '' : op.kind === 'insert' ? '{+' : '{-';
      const end = op.kind === 'equal' ? '' : op.kind === 'insert' ? '+}' : '-}';
      unifiedLines.push(`${tag}${op.value}${end}`);
    }
  }

  const diagnostics: Diagnostic[] = [];
  if (truncated) {
    diagnostics.push({
      severity: 'warning',
      code: 'DIFF_OUTPUT_TRUNCATED',
      message: `Output truncated at ${TEXT_DIFF_MAX_OUTPUT_OPS.toLocaleString('en-US')} diff hunks to keep rendering responsive.`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  const output = granularity === 'line' ? unifiedLines.join('\n') : unifiedLines.join('');
  ctx?.progress(1, 1);
  return {
    ok: true,
    output,
    data: { granularity, ops, sideRows, summary } satisfies TextDiffData,
    diagnostics,
  };
}

export const engine: Engine<TextDiffOptions | undefined> = (
  input: string,
  options?: TextDiffOptions,
  ctx?: EngineContext,
): EngineResult => {
  try {
    const parsed = JSON.parse(input) as {
      left?: string;
      right?: string;
      granularity?: DiffGranularity;
      ignoreWhitespace?: boolean;
      ignoreCase?: boolean;
    };
    if (parsed && typeof parsed.left === 'string' && typeof parsed.right === 'string') {
      return compareTexts(
        parsed.left,
        parsed.right,
        {
          granularity: options?.granularity ?? parsed.granularity,
          ignoreWhitespace: options?.ignoreWhitespace ?? parsed.ignoreWhitespace,
          ignoreCase: options?.ignoreCase ?? parsed.ignoreCase,
        },
        ctx,
      );
    }
  } catch {
    // Allow separator format `left\n===\nright` cleanly too
  }
  const sepIdx = input.indexOf('\n---\n');
  if (sepIdx >= 0) {
    return compareTexts(input.slice(0, sepIdx), input.slice(sepIdx + 5), options ?? {}, ctx);
  }
  return compareTexts(input, '', options ?? {}, ctx);
};
