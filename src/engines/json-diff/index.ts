import type { Diagnostic, Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { parseJsonAst, serializeCompactJson, type JsonAstNode } from '../json-shared/ast';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';

export type DiffNumericMode = 'exact-text' | 'numeric-value';

export interface JsonDiffOptions {
  ignoreKeyOrder?: boolean;
  numericMode?: DiffNumericMode;
}

export const DIFF_MAX_DEPTH = 1_000;
export const DIFF_MAX_NODES_PER_SIDE = 200_000;
export const DIFF_MAX_ENTRIES = 25_000;

export const JSON_DIFF_ERROR_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  'DIFF_LEFT_INVALID',
  'DIFF_RIGHT_INVALID',
] as const;

export const JSON_DIFF_WARNING_CODES = [...JSON_WARNING_CODES, 'DIFF_OUTPUT_TRUNCATED'] as const;

export type DiffKind = 'added' | 'removed' | 'changed' | 'unchanged';

export interface DiffEntry {
  path: string;
  kind: DiffKind;
  leftValue?: string;
  rightValue?: string;
  note?: string;
}

export interface DiffSummary {
  added: number;
  removed: number;
  changed: number;
  unchanged: number;
  truncated: boolean;
}

export interface DiffComparisonResult {
  ok: true;
  entries: DiffEntry[];
  summary: DiffSummary;
  diagnostics: Diagnostic[];
}

export interface DiffComparisonError {
  ok: false;
  side: 'left' | 'right';
  diagnostics: Diagnostic[];
}

const IDENT_KEY_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function childPath(parent: string, keyOrIndex: string | number): string {
  if (typeof keyOrIndex === 'number') return `${parent}[${keyOrIndex}]`;
  if (IDENT_KEY_RE.test(keyOrIndex)) return `${parent}.${keyOrIndex}`;
  return `${parent}[${JSON.stringify(keyOrIndex)}]`;
}

function previewValue(node: JsonAstNode): string {
  if (node.kind === 'string') return JSON.stringify(node.value);
  if (node.kind === 'number' || node.kind === 'boolean' || node.kind === 'null') return node.raw;
  const full = serializeCompactJson(node);
  return full.length > 200 ? full.slice(0, 197) + '…' : full;
}

/**
 * Exact canonical string representation of a finite JSON decimal number (no float rounding!) so
 * `1.00`, `1e0`, `1` compare equal in numeric-value mode while `90071992547409931234` and
 * `90071992547409920000` still compare accurately.
 */
function canonicalNumericKey(raw: string): string {
  let s = raw;
  const negative = s.startsWith('-');
  if (negative) s = s.slice(1);
  const expIdx = s.search(/[eE]/);
  let exp = 0n;
  let mantissa = s;
  if (expIdx >= 0) {
    exp = BigInt(s.slice(expIdx + 1));
    mantissa = s.slice(0, expIdx);
  }
  const dotIdx = mantissa.indexOf('.');
  const digits = dotIdx >= 0 ? mantissa.slice(0, dotIdx) + mantissa.slice(dotIdx + 1) : mantissa;
  const fracLen = dotIdx >= 0 ? mantissa.length - dotIdx - 1 : 0;
  const shift = exp - BigInt(fracLen);

  const withoutLeading = digits.replace(/^0+/, '');
  const trimmed = withoutLeading.replace(/0+$/, '');
  if (trimmed.length === 0) return '0'; // -0 == 0 numerically
  const trailingZerosTrimmed = withoutLeading.length - trimmed.length;
  const scale = shift + BigInt(trailingZerosTrimmed + trimmed.length);
  return `${negative ? '-' : ''}${trimmed}e${scale.toString()}`;
}

function numbersEqual(a: string, b: string, mode: DiffNumericMode): boolean {
  if (a === b) return true;
  if (mode === 'exact-text') return false;
  return canonicalNumericKey(a) === canonicalNumericKey(b);
}

/**
 * Compares two JSON documents structurally using lossless ASTs:
 * - Preserves big ints, decimals, duplicate keys (paired by occurrence index), and key order.
 * - Supports ignoring key order (default on) or enforcing key order, and exact-text vs numeric-value comparison.
 */
export function compareJson(
  leftInput: string,
  rightInput: string,
  options: JsonDiffOptions = {},
  ctx?: EngineContext,
): DiffComparisonResult | DiffComparisonError {
  const ignoreKeyOrder = options.ignoreKeyOrder !== false;
  const numericMode: DiffNumericMode = options.numericMode ?? 'exact-text';

  const leftParsed = parseJsonAst(
    leftInput,
    { maxDepth: DIFF_MAX_DEPTH, maxNodes: DIFF_MAX_NODES_PER_SIDE },
    ctx,
  );
  if (!leftParsed.ok) {
    return {
      ok: false,
      side: 'left',
      diagnostics: leftParsed.diagnostics.map((d) => ({
        ...d,
        code:
          d.code === 'INPUT_TOO_DEEP' || d.code === 'INPUT_TOO_COMPLEX'
            ? d.code
            : 'DIFF_LEFT_INVALID',
        message: `Left JSON: ${d.message}`,
      })),
    };
  }

  const rightParsed = parseJsonAst(
    rightInput,
    { maxDepth: DIFF_MAX_DEPTH, maxNodes: DIFF_MAX_NODES_PER_SIDE },
    ctx,
  );
  if (!rightParsed.ok) {
    return {
      ok: false,
      side: 'right',
      diagnostics: rightParsed.diagnostics.map((d) => ({
        ...d,
        code:
          d.code === 'INPUT_TOO_DEEP' || d.code === 'INPUT_TOO_COMPLEX'
            ? d.code
            : 'DIFF_RIGHT_INVALID',
        message: `Right JSON: ${d.message}`,
      })),
    };
  }

  const entries: DiffEntry[] = [];
  const summary: DiffSummary = { added: 0, removed: 0, changed: 0, unchanged: 0, truncated: false };

  const pushEntry = (entry: DiffEntry): boolean => {
    if (entries.length >= DIFF_MAX_ENTRIES) {
      summary.truncated = true;
      return false;
    }
    summary[entry.kind]++;
    entries.push(entry);
    return true;
  };

  interface Frame {
    path: string;
    left?: JsonAstNode | undefined;
    right?: JsonAstNode | undefined;
  }

  const stack: Frame[] = [{ path: '$', left: leftParsed.root, right: rightParsed.root }];

  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) break;
    const { path, left, right } = cur;

    if (!left && right) {
      if (!pushEntry({ path, kind: 'added', rightValue: previewValue(right) })) break;
      continue;
    }
    if (left && !right) {
      if (!pushEntry({ path, kind: 'removed', leftValue: previewValue(left) })) break;
      continue;
    }
    if (!left || !right) continue;

    if (left.kind !== right.kind) {
      if (
        !pushEntry({
          path,
          kind: 'changed',
          leftValue: previewValue(left),
          rightValue: previewValue(right),
          note: `type ${left.kind} → ${right.kind}`,
        })
      )
        break;
      continue;
    }

    if (left.kind === 'null' && right.kind === 'null') {
      if (!pushEntry({ path, kind: 'unchanged', leftValue: 'null', rightValue: 'null' })) break;
      continue;
    }
    if (left.kind === 'boolean' && right.kind === 'boolean') {
      const same = left.value === right.value;
      if (
        !pushEntry({
          path,
          kind: same ? 'unchanged' : 'changed',
          leftValue: left.raw,
          rightValue: right.raw,
        })
      )
        break;
      continue;
    }
    if (left.kind === 'string' && right.kind === 'string') {
      const same = left.value === right.value;
      if (
        !pushEntry({
          path,
          kind: same ? 'unchanged' : 'changed',
          leftValue: JSON.stringify(left.value),
          rightValue: JSON.stringify(right.value),
        })
      )
        break;
      continue;
    }
    if (left.kind === 'number' && right.kind === 'number') {
      const same = numbersEqual(left.raw, right.raw, numericMode);
      if (
        !pushEntry({
          path,
          kind: same ? 'unchanged' : 'changed',
          leftValue: left.raw,
          rightValue: right.raw,
        })
      )
        break;
      continue;
    }

    if (left.kind === 'array' && right.kind === 'array') {
      const len = Math.max(left.items.length, right.items.length);
      if (len === 0) {
        if (!pushEntry({ path, kind: 'unchanged', leftValue: '[]', rightValue: '[]' })) break;
        continue;
      }
      for (let i = len - 1; i >= 0; i--) {
        stack.push({
          path: childPath(path, i),
          left: left.items[i],
          right: right.items[i],
        });
      }
      continue;
    }

    if (left.kind === 'object' && right.kind === 'object') {
      if (left.members.length === 0 && right.members.length === 0) {
        if (!pushEntry({ path, kind: 'unchanged', leftValue: '{}', rightValue: '{}' })) break;
        continue;
      }

      if (!ignoreKeyOrder) {
        const len = Math.max(left.members.length, right.members.length);
        for (let i = len - 1; i >= 0; i--) {
          const lm = left.members[i];
          const rm = right.members[i];
          if (lm && rm && lm.key === rm.key) {
            stack.push({ path: childPath(path, lm.key), left: lm.value, right: rm.value });
          } else {
            if (rm) {
              stack.push({ path: childPath(path, rm.key), right: rm.value });
            }
            if (lm) {
              stack.push({ path: childPath(path, lm.key), left: lm.value });
            }
          }
        }
        continue;
      }

      // Key-order-independent comparison, pairing duplicate keys deterministically by occurrence index.
      const leftBuckets = new Map<string, JsonAstNode[]>();
      const orderedKeys: string[] = [];
      for (const lm of left.members) {
        let bucket = leftBuckets.get(lm.key);
        if (!bucket) {
          bucket = [];
          leftBuckets.set(lm.key, bucket);
          orderedKeys.push(lm.key);
        }
        bucket.push(lm.value);
      }
      const rightBuckets = new Map<string, JsonAstNode[]>();
      for (const rm of right.members) {
        let bucket = rightBuckets.get(rm.key);
        if (!bucket) {
          bucket = [];
          rightBuckets.set(rm.key, bucket);
          if (!leftBuckets.has(rm.key)) orderedKeys.push(rm.key);
        }
        bucket.push(rm.value);
      }

      const pairs: Frame[] = [];
      for (const key of orderedKeys) {
        const lb = leftBuckets.get(key) ?? [];
        const rb = rightBuckets.get(key) ?? [];
        const occCount = Math.max(lb.length, rb.length);
        for (let occ = 0; occ < occCount; occ++) {
          const label = occ === 0 ? key : `${key} (${occ + 1})`;
          pairs.push({
            path: childPath(path, label),
            left: lb[occ],
            right: rb[occ],
          });
        }
      }
      for (let i = pairs.length - 1; i >= 0; i--) {
        const p = pairs[i];
        if (p) stack.push(p);
      }
    }
  }

  const diagnostics: Diagnostic[] = [
    ...leftParsed.diagnostics.map((d) => ({ ...d, message: `Left JSON: ${d.message}` })),
    ...rightParsed.diagnostics.map((d) => ({ ...d, message: `Right JSON: ${d.message}` })),
  ];
  if (summary.truncated) {
    diagnostics.push({
      severity: 'warning',
      code: 'DIFF_OUTPUT_TRUNCATED',
      message: `Showing first ${DIFF_MAX_ENTRIES.toLocaleString('en-US')} comparison entries to keep memory bounded.`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  return { ok: true, entries, summary, diagnostics };
}

/**
 * Worker-compatible engine wrapper for JSON Diff.
 * Accepts `{ "left": "<json>", "right": "<json>" }` JSON payload (used both by the two-input
 * workspace worker and by build-time doc examples).
 */
export const engine: Engine<(JsonDiffOptions & { format?: 'json-diff' | 'report' }) | undefined> = (
  input,
  options,
  ctx,
): EngineResult => {
  let left: string;
  let right: string;
  try {
    const envelope: unknown = JSON.parse(input);
    if (
      envelope &&
      typeof envelope === 'object' &&
      'left' in envelope &&
      'right' in envelope &&
      typeof (envelope as { left: unknown }).left === 'string' &&
      typeof (envelope as { right: unknown }).right === 'string'
    ) {
      left = (envelope as { left: string }).left;
      right = (envelope as { right: string }).right;
    } else {
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'DIFF_LEFT_INVALID',
            message: 'Expected a {"left": "...", "right": "..."} comparison payload.',
            line: 1,
            column: 1,
            offset: 0,
          },
        ],
      };
    }
  } catch {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'DIFF_LEFT_INVALID',
          message: 'Comparison envelope must be valid JSON.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const compared = compareJson(left, right, options, ctx);
  if (!compared.ok) {
    return { ok: false, diagnostics: compared.diagnostics };
  }
  if (options?.format === 'json-diff') {
    return {
      ok: true,
      output: JSON.stringify({ entries: compared.entries, summary: compared.summary }),
      diagnostics: compared.diagnostics,
    };
  }
  const { summary, entries } = compared;
  const header = `Added: ${summary.added} · Removed: ${summary.removed} · Changed: ${summary.changed} · Unchanged: ${summary.unchanged}`;
  const diffLines = entries
    .filter((e) => e.kind !== 'unchanged')
    .slice(0, 40)
    .map((e) => {
      if (e.kind === 'added') return `+ ${e.path}: ${e.rightValue}`;
      if (e.kind === 'removed') return `- ${e.path}: ${e.leftValue}`;
      return `~ ${e.path}: ${e.leftValue} → ${e.rightValue}`;
    });
  return {
    ok: true,
    output: [header, ...(diffLines.length ? diffLines : ['No structural differences.'])].join('\n'),
    diagnostics: compared.diagnostics,
  };
};
