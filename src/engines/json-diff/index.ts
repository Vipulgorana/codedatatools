import type { Diagnostic, Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { parseJsonAst, serializeCompactJson, type JsonAstNode } from '../json-shared/ast';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { childPath, ignoredFields, pairItems, sameTextOf, type DiffListMode } from './match';
import { numbersEqual } from './numbers';
import { jsonPatch } from './patch';

export type DiffNumericMode = 'exact-text' | 'numeric-value';

export interface JsonDiffOptions {
  ignoreKeyOrder?: boolean;
  numericMode?: DiffNumericMode;
  /** How list items find their partner: `field` uses the value of `listField`, such as an id. */
  listMode?: DiffListMode;
  listField?: string;
  /** Names or paths to leave out, separated by commas. See `ignoredFields`. */
  ignored?: string;
  /** Also lay out both documents line by line. */
  withRows?: boolean;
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
  'PATCH_REPEATED_NAME',
] as const;

export const JSON_DIFF_WARNING_CODES = [...JSON_WARNING_CODES, 'DIFF_OUTPUT_TRUNCATED'] as const;

export type DiffKind = 'added' | 'removed' | 'changed' | 'unchanged';

export interface DiffEntry {
  path: string;
  kind: DiffKind;
  leftValue?: string;
  rightValue?: string;
  /** Set when the two values have different types, for example `type number → string`. */
  note?: string;
}

export interface DiffSummary {
  added: number;
  removed: number;
  /** Values that differ, including those of a different type. */
  changed: number;
  /** The part of `changed` where the type differs. */
  typeChanged: number;
  unchanged: number;
  /** Fields left out by the `ignored` option. */
  ignored: number;
  /** The counts are complete, but not every entry is listed. */
  truncated: boolean;
}

export const ROW_KINDS = ['same', 'removed', 'added', 'type', 'value', 'ignored'] as const;
export type DiffRowKind = (typeof ROW_KINDS)[number];

/** The right side reads the same as the left, apart from the comma. */
export const SAME_TEXT = 0;

/**
 * One line of the two formatted documents, matching lines side by side. Kept as a tuple because a
 * document can have several hundred thousand lines.
 */
export type DiffRow = [
  /** Index into `ROW_KINDS`. */
  kind: number,
  depth: number,
  /** Member name as written on the left (on the right if only there), or ''. */
  rawKey: string,
  /** Value or bracket without the comma. `null`: no such line on this side. */
  left: string | null,
  right: string | null | typeof SAME_TEXT,
  /** 1: comma on the left, 2: comma on the right. */
  commas: number,
  /** Index into `entries`, or -1. */
  entry: number,
  /** Only when both sides have a line and the name on the right is different, or differently written. */
  rightRawKey?: string,
];

export interface DiffComparisonResult {
  ok: true;
  entries: DiffEntry[];
  /** Empty unless asked for. */
  rows: DiffRow[];
  summary: DiffSummary;
  diagnostics: Diagnostic[];
  /** JSON Patch from left to right, or `undefined` if an object repeats a name. */
  patch: () => string | undefined;
}

export interface DiffComparisonError {
  ok: false;
  side: 'left' | 'right';
  diagnostics: Diagnostic[];
}

function previewValue(node: JsonAstNode): string {
  if (node.kind === 'string') return JSON.stringify(node.value);
  if (node.kind === 'number' || node.kind === 'boolean' || node.kind === 'null') return node.raw;
  const full = serializeCompactJson(node);
  return full.length > 200 ? full.slice(0, 197) + '…' : full;
}

interface FormattedLine {
  depth: number;
  key: string;
  text: string;
  comma: boolean;
}

/** The value as indented lines, without recursion. */
function formatLines(
  root: JsonAstNode,
  rootKey: string,
  rootDepth: number,
  rootComma: boolean,
): FormattedLine[] {
  const lines: FormattedLine[] = [];
  const stack: (FormattedLine & { node?: JsonAstNode })[] = [
    { node: root, key: rootKey, depth: rootDepth, comma: rootComma, text: '' },
  ];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) break;
    const { node, ...line } = cur;
    if (!node) {
      lines.push(line);
      continue;
    }
    if (node.kind !== 'array' && node.kind !== 'object') {
      lines.push({ ...line, text: node.raw });
      continue;
    }
    const [open, close] = node.kind === 'array' ? ['[', ']'] : ['{', '}'];
    const children: { rawKey?: string; value: JsonAstNode }[] =
      node.kind === 'array' ? node.items.map((value) => ({ value })) : node.members;
    if (children.length === 0) {
      lines.push({ ...line, text: open + close });
      continue;
    }
    lines.push({ ...line, text: open, comma: false });
    stack.push({ ...line, key: '', text: close });
    for (let i = children.length - 1; i >= 0; i--) {
      const child = children[i];
      if (child)
        stack.push({
          node: child.value,
          key: child.rawKey ?? '',
          depth: line.depth + 1,
          comma: i < children.length - 1,
          text: '',
        });
    }
  }
  return lines;
}

interface Side {
  key?: string;
  rawKey?: string;
  value: JsonAstNode;
}
type Member = Extract<JsonAstNode, { kind: 'object' }>['members'][number];

/**
 * Pairs members by name in the order of the left side. A name that is only on the right comes after
 * the shared name it follows there. The nth copy of a repeated name is paired with the nth copy.
 */
function pairMembers(
  left: Member[],
  right: Member[],
  add: (name: string, left?: Side, right?: Side) => void,
): void {
  const group = (members: Member[]) => {
    const byName = new Map<string, Member[]>();
    for (const m of members) {
      const bucket = byName.get(m.key);
      if (bucket) bucket.push(m);
      else byName.set(m.key, [m]);
    }
    return byName;
  };
  const lefts = group(left);
  const rights = group(right);

  const onlyRightAfter = new Map<string | null, string[]>();
  let anchor: string | null = null;
  for (const name of rights.keys()) {
    if (lefts.has(name)) anchor = name;
    else {
      const names = onlyRightAfter.get(anchor);
      if (names) names.push(name);
      else onlyRightAfter.set(anchor, [name]);
    }
  }
  const addName = (name: string) => {
    const l = lefts.get(name) ?? [];
    const r = rights.get(name) ?? [];
    for (let i = 0; i < Math.max(l.length, r.length); i++)
      add(i === 0 ? name : `${name} (${i + 1})`, l[i], r[i]);
  };
  onlyRightAfter.get(null)?.forEach(addName);
  for (const name of lefts.keys()) {
    addName(name);
    onlyRightAfter.get(name)?.forEach(addName);
  }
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
  const ignored = ignoredFields(options.ignored ?? '');
  const same = { ignoreKeyOrder, numericValue: numericMode === 'numeric-value', ignored };
  const textOf = sameTextOf(same);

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
  const rows: DiffRow[] = [];
  const withRows = options.withRows === true;
  const summary: DiffSummary = {
    added: 0,
    removed: 0,
    changed: 0,
    typeChanged: 0,
    unchanged: 0,
    ignored: 0,
    truncated: false,
  };
  let listedDifferences = 0;

  /** Counts every entry and lists as many as fit. Equal values never use up the room of others. */
  const addEntry = (entry: DiffEntry): number => {
    summary[entry.kind]++;
    const equal = entry.kind === 'unchanged';
    const listed = equal ? entries.length - listedDifferences : listedDifferences;
    if (listed >= DIFF_MAX_ENTRIES) {
      if (!equal) summary.truncated = true;
      return -1;
    }
    if (!equal) listedDifferences++;
    return entries.push(entry) - 1;
  };

  interface Frame {
    path: string;
    /** Member name, if this is a field. */
    name?: string | undefined;
    depth: number;
    left?: JsonAstNode | undefined;
    right?: JsonAstNode | undefined;
    leftKey: string;
    rightKey: string;
    commas: number;
  }

  const addRow = (
    kind: DiffRowKind,
    f: Frame,
    left: string | null,
    right: string | null,
    entry = -1,
  ) => {
    const row: DiffRow = [
      ROW_KINDS.indexOf(kind),
      f.depth,
      left === null ? f.rightKey : f.leftKey,
      left,
      left !== null && left === right ? SAME_TEXT : right,
      f.commas,
      entry,
    ];
    if (left !== null && right !== null && f.leftKey !== f.rightKey) row.push(f.rightKey);
    rows.push(row);
  };

  /** Lines for a value that has no counterpart, or one of another type. */
  const addUnpaired = (kind: DiffRowKind, f: Frame, entry: number) => {
    const left = f.left ? formatLines(f.left, f.leftKey, f.depth, (f.commas & 1) !== 0) : [];
    const right = f.right ? formatLines(f.right, f.rightKey, f.depth, (f.commas & 2) !== 0) : [];
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      const l = left[i];
      const r = right[i];
      const at = l ?? r;
      if (!at) break;
      // A row has one indentation, so lines of different depth follow each other.
      const paired = l && r && l.depth === r.depth;
      const line = (
        a: FormattedLine | undefined,
        b: FormattedLine | undefined,
        of: FormattedLine,
      ) =>
        addRow(
          kind,
          {
            path: '',
            depth: of.depth,
            leftKey: a?.key ?? '',
            rightKey: b?.key ?? '',
            commas: (a?.comma ? 1 : 0) | (b?.comma ? 2 : 0),
          },
          a?.text ?? null,
          b?.text ?? null,
          entry,
        );
      if (paired) line(l, r, l);
      else {
        if (l) line(l, undefined, l);
        if (r) line(undefined, r, r);
      }
    }
  };

  const stack: (Frame | { close: Frame; text: string })[] = [
    {
      path: '$',
      depth: 0,
      left: leftParsed.root,
      right: rightParsed.root,
      leftKey: '',
      rightKey: '',
      commas: 0,
    },
  ];

  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) break;
    if ('close' in cur) {
      addRow('same', cur.close, cur.text, cur.text);
      continue;
    }
    const { path, left, right } = cur;

    if (ignored && cur.name !== undefined && ignored(path, cur.name)) {
      summary.ignored++;
      if (withRows) addUnpaired('ignored', cur, -1);
      continue;
    }

    if (!left || !right) {
      const kind = left ? 'removed' : 'added';
      const entry = left
        ? addEntry({ path, kind, leftValue: previewValue(left) })
        : right
          ? addEntry({ path, kind, rightValue: previewValue(right) })
          : -1;
      if (withRows) addUnpaired(kind, cur, entry);
      continue;
    }

    if (left.kind !== right.kind) {
      summary.typeChanged++;
      const entry = addEntry({
        path,
        kind: 'changed',
        leftValue: previewValue(left),
        rightValue: previewValue(right),
        note: `type ${left.kind} → ${right.kind}`,
      });
      if (withRows) addUnpaired('type', cur, entry);
      continue;
    }

    if (left.kind !== 'array' && left.kind !== 'object') {
      // Same kind on both sides, and not a container.
      const other = right as typeof left;
      const equal =
        left.kind === 'number'
          ? numbersEqual(left.raw, other.raw, numericMode)
          : left.kind === 'string'
            ? left.value === (other as typeof left).value
            : left.raw === other.raw;
      const entry = addEntry({
        path,
        kind: equal ? 'unchanged' : 'changed',
        leftValue: previewValue(left),
        rightValue: previewValue(other),
      });
      if (withRows) addRow(equal ? 'same' : 'value', cur, left.raw, other.raw, equal ? -1 : entry);
      continue;
    }

    const isArray = left.kind === 'array';
    const children: Frame[] = [];
    const add = (childOf: string | number, l?: Side, r?: Side) =>
      children.push({
        path: childPath(path, childOf),
        name: l?.key ?? r?.key,
        depth: cur.depth + 1,
        left: l?.value,
        right: r?.value,
        leftKey: l?.rawKey ?? '',
        rightKey: r?.rawKey ?? '',
        commas: 0,
      });

    if (left.kind === 'array' && right.kind === 'array') {
      const pairs = pairItems(
        left.items,
        right.items,
        path,
        options.listMode ?? 'position',
        options.listField || 'id',
        textOf,
      );
      for (const [i, j] of pairs) {
        const l = i === undefined ? undefined : left.items[i];
        const r = j === undefined ? undefined : right.items[j];
        add(i ?? j ?? 0, l && { value: l }, r && { value: r });
      }
    } else if (left.kind === 'object' && right.kind === 'object') {
      if (ignoreKeyOrder) pairMembers(left.members, right.members, add);
      else
        for (let i = 0; i < Math.max(left.members.length, right.members.length); i++) {
          const lm = left.members[i];
          const rm = right.members[i];
          if (lm && rm && lm.key === rm.key) add(lm.key, lm, rm);
          else {
            if (lm) add(lm.key, lm);
            if (rm) add(rm.key, undefined, rm);
          }
        }
    }

    const [open, close] = isArray ? ['[', ']'] : ['{', '}'];
    if (children.length === 0) {
      addEntry({ path, kind: 'unchanged', leftValue: open + close, rightValue: open + close });
      if (withRows) addRow('same', cur, open + close, open + close);
      continue;
    }
    if (withRows) {
      addRow('same', { ...cur, commas: 0 }, open, open);
      stack.push({ close: { ...cur, leftKey: '', rightKey: '' }, text: close });
    }
    // From the last child back: each side has a comma if a later line follows on that side.
    let following = 0;
    for (let i = children.length - 1; i >= 0; i--) {
      const child = children[i];
      if (!child) continue;
      child.commas = following & ((child.left ? 1 : 0) | (child.right ? 2 : 0));
      following |= (child.left ? 1 : 0) | (child.right ? 2 : 0);
      stack.push(child);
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
      message: `Only the first ${DIFF_MAX_ENTRIES.toLocaleString('en-US')} differences are listed. The counts are complete.`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  return {
    ok: true,
    entries,
    rows,
    summary,
    diagnostics,
    patch: () => jsonPatch(leftParsed.root, rightParsed.root, same),
  };
}

/**
 * Worker-compatible engine wrapper for JSON Diff.
 * Accepts `{ "left": "<json>", "right": "<json>" }` JSON payload (used both by the two-input
 * workspace worker and by build-time doc examples).
 */
export const engine: Engine<
  (JsonDiffOptions & { format?: 'json-diff' | 'json-patch' | 'report' }) | undefined
> = (input, options, ctx): EngineResult => {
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

  const forWorkspace = options?.format === 'json-diff';
  const compared = compareJson(left, right, { ...options, withRows: forWorkspace }, ctx);
  if (!compared.ok) {
    return { ok: false, diagnostics: compared.diagnostics };
  }
  if (forWorkspace) {
    const { entries, rows, summary } = compared;
    return {
      ok: true,
      output: JSON.stringify({ entries, rows, summary }),
      diagnostics: compared.diagnostics,
    };
  }
  if (options?.format === 'json-patch') {
    const patch = compared.patch();
    if (patch !== undefined) return { ok: true, output: patch, diagnostics: [] };
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'PATCH_REPEATED_NAME',
          message:
            'JSON Patch cannot describe these documents, because an object uses the same name twice.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  const differences = compared.entries.filter((e) => e.kind !== 'unchanged');
  return {
    ok: true,
    output: reportText(differences.slice(0, 40), compared.summary),
    diagnostics: compared.diagnostics,
  };
};

/** The differences as text, one per line. */
export function reportText(differences: readonly DiffEntry[], summary: DiffSummary): string {
  const header = `Added: ${summary.added} · Removed: ${summary.removed} · Changed: ${summary.changed} · Unchanged: ${summary.unchanged}`;
  const lines = differences.map((e) => {
    if (e.kind === 'added') return `+ ${e.path}: ${e.rightValue}`;
    if (e.kind === 'removed') return `- ${e.path}: ${e.leftValue}`;
    return `~ ${e.path}: ${e.leftValue} → ${e.rightValue}`;
  });
  return [header, ...(lines.length ? lines : ['No structural differences.'])].join('\n');
}
