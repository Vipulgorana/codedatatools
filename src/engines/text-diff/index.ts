import { formatBytes } from '../../workspace/format';
import type { Diagnostic, Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';
import { layoutLines } from './lines';
import { myersDiffIndices } from './myers';

export type DiffGranularity = 'line' | 'word' | 'char';

export interface TextDiffOptions {
  granularity?: DiffGranularity | undefined;
  ignoreWhitespace?: boolean | undefined;
  ignoreCase?: boolean | undefined;
}

export const TEXT_DIFF_HARD_BYTES = 2_000_000; // both texts together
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
  // A line is the same line whether or not it is the last one, which has no line break.
  let k = granularity === 'line' && token.endsWith('\n') ? token.slice(0, -1) : token;
  if (opts.ignoreWs) {
    if (granularity === 'line') {
      k = k.trim().replace(/[ \t]+/g, ' ');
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
          message: `The two texts together are larger than the ${formatBytes(TEXT_DIFF_HARD_BYTES)} limit.`,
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
          message: `Each side can have ${tokenCap.toLocaleString('en-US')} ${granularity === 'char' ? 'characters' : 'lines or words'} at most. Compare by line, or use shorter parts.`,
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
          message: `The texts have more than ${TEXT_DIFF_MAX_EDIT_D.toLocaleString('en-US')} differences. Compare smaller parts.`,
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
      if (granularity !== 'line' && ops.length >= TEXT_DIFF_MAX_OUTPUT_OPS) {
        truncated = true;
        break;
      }
      ops.push({ kind: run.kind, value: chunk });
    }
  }

  const sideRows: SideBySideRow[] =
    granularity === 'line'
      ? layoutLines(leftTokens, rightTokens, diffRes.edits)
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
  if (granularity === 'line') {
    const line = (prefix: string, token: string | undefined) =>
      unifiedLines.push(prefix + (token ?? '').replace(/\n$/, ''));
    for (const run of diffRes.edits) {
      if (run.kind === 'insert')
        for (let k = run.bFrom; k < run.bTo; k++) line('+ ', rightTokens[k]);
      else
        for (let k = run.aFrom; k < run.aTo; k++) {
          // Both texts end with a line break: there is no further line to show.
          if (run.kind === 'equal' && k === leftTokens.length - 1 && leftTokens[k] === '') continue;
          line(run.kind === 'equal' ? '  ' : '- ', leftTokens[k]);
        }
    }
  } else {
    for (const op of ops) {
      const [start, end] =
        op.kind === 'equal' ? ['', ''] : op.kind === 'insert' ? ['{+', '+}'] : ['{-', '-}'];
      unifiedLines.push(`${start}${op.value}${end}`);
    }
  }

  const diagnostics: Diagnostic[] = [];
  if (truncated) {
    diagnostics.push({
      severity: 'warning',
      code: 'DIFF_OUTPUT_TRUNCATED',
      message: `Only the first ${TEXT_DIFF_MAX_OUTPUT_OPS.toLocaleString('en-US')} differences are shown.`,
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
