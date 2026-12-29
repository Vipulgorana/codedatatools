import type { Diagnostic, Engine, EngineContext } from '../../workspace/contracts';
import { type JsonAstNode } from '../json-shared/ast';
import { JSON_LINES_CODE, parseDocuments } from '../json-shared/lines';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';

export const VIEWER_MAX_DEPTH = 2_500;
export const VIEWER_MAX_NODES = 5_000_000;

export const JSON_VIEWER_ERROR_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
] as const;

export const JSON_VIEWER_WARNING_CODES = [...JSON_WARNING_CODES, JSON_LINES_CODE] as const;

export type ViewerNodeKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export const VIEWER_KIND_NAMES: readonly ViewerNodeKind[] = [
  'object',
  'array',
  'string',
  'number',
  'boolean',
  'null',
];

export interface ViewerTreeNode {
  id: number;
  parentId: number | null;
  depth: number;
  keyLabel: string;
  path: string;
  kind: ViewerNodeKind;
  /** Exact source or decoded preview text; numbers retain exact raw spelling. */
  valueText: string;
  childIds: number[];
  isDuplicateKey: boolean;
  offset: number;
}

export interface ViewerTreeData {
  rootId: number;
  nodes: ViewerTreeNode[];
  maxDepthSeen: number;
  nodeCount: number;
}

/**
 * Columnar representation of the lossless JSON tree using typed index arrays and lazy paths.
 * Avoids eager per-node JS objects, child arrays, `[i]` labels, and `JSON.stringify`/`JSON.parse`
 * across the Web Worker boundary on near-limit node counts.
 */
export interface PackedViewerTree {
  rootId: number;
  nodeCount: number;
  maxDepthSeen: number;
  parentId: Int32Array;
  depth: Uint16Array;
  kind: Uint8Array;
  duplicate: Uint8Array;
  offset: Int32Array;
  firstChild: Int32Array;
  nextSibling: Int32Array;
  childCount: Int32Array;
  /** Non-negative index for array elements; `-1` for root and object keys (stored in `keys`). */
  arrayIndex: Int32Array;
  keys: (string | null)[];
  /** Primitive text for scalar nodes; `null` for containers (formatted lazily via `childCount`). */
  values: (string | null)[];
}

export type PackedViewerResult =
  | { ok: true; tree: PackedViewerTree; diagnostics: Diagnostic[] }
  | { ok: false; diagnostics: Diagnostic[] };

export type ViewerTreeResult =
  | { ok: true; tree: ViewerTreeData; diagnostics: Diagnostic[] }
  | { ok: false; diagnostics: Diagnostic[] };

const KIND_INDEX: Record<ViewerNodeKind, number> = {
  object: 0,
  array: 1,
  string: 2,
  number: 3,
  boolean: 4,
  null: 5,
};

const IDENT_KEY_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function getPackedKind(tree: PackedViewerTree, id: number): ViewerNodeKind {
  return VIEWER_KIND_NAMES[tree.kind[id] ?? 0] ?? 'null';
}

export function getPackedKeyLabel(tree: PackedViewerTree, id: number): string {
  const idx = tree.arrayIndex[id] ?? -1;
  if (idx >= 0) return `[${idx}]`;
  return tree.keys[id] ?? 'root';
}

export function getPackedValueText(tree: PackedViewerTree, id: number): string {
  const stored = tree.values[id];
  if (stored !== null && stored !== undefined) return stored;
  const k = tree.kind[id];
  const n = tree.childCount[id] ?? 0;
  if (k === 0) return `{${n} ${n === 1 ? 'key' : 'keys'}}`;
  if (k === 1) return `[${n} ${n === 1 ? 'item' : 'items'}]`;
  return '';
}

/**
 * The node and everything below it as compact JSON: source number spelling, member order and
 * duplicate keys are kept. Compact, because indenting deep trees could grow without a useful bound.
 */
export function getPackedJson(tree: PackedViewerTree, rootId: number): string {
  const out: string[] = [];
  const closers: string[] = [];
  let id = rootId;
  while (true) {
    if (id !== rootId && (tree.arrayIndex[id] ?? -1) < 0) {
      out.push(JSON.stringify(tree.keys[id] ?? ''), ':');
    }
    const isObject = tree.kind[id] === KIND_INDEX.object;
    if (!isObject && tree.kind[id] !== KIND_INDEX.array) {
      out.push(tree.values[id] ?? 'null');
    } else {
      const child = tree.firstChild[id] ?? -1;
      if (child >= 0) {
        out.push(isObject ? '{' : '[');
        closers.push(isObject ? '}' : ']');
        id = child;
        continue;
      }
      out.push(isObject ? '{}' : '[]');
    }
    while (id !== rootId && (tree.nextSibling[id] ?? -1) < 0) {
      out.push(closers.pop() ?? '');
      id = tree.parentId[id] ?? rootId;
    }
    if (id === rootId) return out.join('');
    out.push(',');
    id = tree.nextSibling[id] ?? rootId;
  }
}

export function getPackedPath(tree: PackedViewerTree, id: number): string {
  if (id === tree.rootId) return '$';
  const segments: string[] = [];
  let cur = id;
  while (cur >= 0 && cur !== tree.rootId) {
    const arrIdx = tree.arrayIndex[cur] ?? -1;
    if (arrIdx >= 0) {
      segments.push(`[${arrIdx}]`);
    } else {
      const key = tree.keys[cur] ?? '';
      segments.push(IDENT_KEY_RE.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`);
    }
    cur = tree.parentId[cur] ?? -1;
  }
  segments.push('$');
  return segments.reverse().join('');
}

function childJsonPath(parentPath: string, keyOrIndex: string | number): string {
  if (typeof keyOrIndex === 'number') return `${parentPath}[${keyOrIndex}]`;
  if (IDENT_KEY_RE.test(keyOrIndex)) return `${parentPath}.${keyOrIndex}`;
  return `${parentPath}[${JSON.stringify(keyOrIndex)}]`;
}

/**
 * Builds a compact columnar tree directly from AST nodes without allocating per-node JS objects,
 * child arrays, or eager JSONPath strings.
 */
export function buildPackedViewerTree(input: string, ctx?: EngineContext): PackedViewerResult {
  const parsed = parseDocuments(
    input,
    { maxDepth: VIEWER_MAX_DEPTH, maxNodes: VIEWER_MAX_NODES },
    ctx,
  );
  if (!parsed.ok) return parsed;

  const count = parsed.nodeCount;
  const parentId = new Int32Array(count);
  const depth = new Uint16Array(count);
  const kind = new Uint8Array(count);
  const duplicate = new Uint8Array(count);
  const offset = new Int32Array(count);
  const firstChild = new Int32Array(count).fill(-1);
  const nextSibling = new Int32Array(count).fill(-1);
  const childCount = new Int32Array(count);
  const arrayIndex = new Int32Array(count).fill(-1);
  const keys = new Array<string | null>(count).fill(null);
  const values = new Array<string | null>(count).fill(null);

  let nextId = 0;
  const allocNode = (
    pId: number,
    d: number,
    key: string | null,
    arrIdx: number,
    ast: JsonAstNode,
    isDup: boolean,
  ): number => {
    const id = nextId++;
    parentId[id] = pId;
    depth[id] = d;
    kind[id] = KIND_INDEX[ast.kind];
    duplicate[id] = isDup ? 1 : 0;
    offset[id] = ast.offset;
    arrayIndex[id] = arrIdx;
    keys[id] = key;
    if (ast.kind === 'string') values[id] = JSON.stringify(ast.value);
    else if (ast.kind === 'number' || ast.kind === 'boolean' || ast.kind === 'null') {
      values[id] = ast.raw;
    } else if (ast.kind === 'object') {
      childCount[id] = ast.members.length;
    } else {
      childCount[id] = ast.items.length;
    }
    return id;
  };

  const rootId = allocNode(-1, 0, 'root', -1, parsed.root, false);
  const stack: { id: number; ast: JsonAstNode }[] = [{ id: rootId, ast: parsed.root }];

  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) break;
    const parentDepth = depth[cur.id] ?? 0;

    if (cur.ast.kind === 'object') {
      const seenKeys = new Set<string>();
      const pendingChildren: { id: number; ast: JsonAstNode }[] = [];
      let prevSiblingId = -1;
      for (const m of cur.ast.members) {
        const isDup = seenKeys.has(m.key);
        seenKeys.add(m.key);
        const childId = allocNode(cur.id, parentDepth + 1, m.key, -1, m.value, isDup);
        if (prevSiblingId === -1) firstChild[cur.id] = childId;
        else nextSibling[prevSiblingId] = childId;
        prevSiblingId = childId;
        if (m.value.kind === 'object' || m.value.kind === 'array') {
          pendingChildren.push({ id: childId, ast: m.value });
        }
      }
      for (let i = pendingChildren.length - 1; i >= 0; i--) {
        const child = pendingChildren[i];
        if (child) stack.push(child);
      }
    } else if (cur.ast.kind === 'array') {
      const pendingChildren: { id: number; ast: JsonAstNode }[] = [];
      let prevSiblingId = -1;
      for (let idx = 0; idx < cur.ast.items.length; idx++) {
        const item = cur.ast.items[idx];
        if (!item) continue;
        const childId = allocNode(cur.id, parentDepth + 1, null, idx, item, false);
        if (prevSiblingId === -1) firstChild[cur.id] = childId;
        else nextSibling[prevSiblingId] = childId;
        prevSiblingId = childId;
        if (item.kind === 'object' || item.kind === 'array') {
          pendingChildren.push({ id: childId, ast: item });
        }
      }
      for (let i = pendingChildren.length - 1; i >= 0; i--) {
        const child = pendingChildren[i];
        if (child) stack.push(child);
      }
    }
  }

  return {
    ok: true,
    tree: {
      rootId,
      nodeCount: nextId,
      maxDepthSeen: parsed.maxDepthSeen,
      parentId,
      depth,
      kind,
      duplicate,
      offset,
      firstChild,
      nextSibling,
      childCount,
      arrayIndex,
      keys,
      values,
    },
    diagnostics: parsed.diagnostics,
  };
}

/**
 * Builds an indexed lossless tree from JSON text preserving raw numeric spelling, original key
 * order, duplicate object keys, and exact JSONPath addresses without DOM allocation.
 */
export function buildJsonViewerTree(input: string, ctx?: EngineContext): ViewerTreeResult {
  const packedRes = buildPackedViewerTree(input, ctx);
  if (!packedRes.ok) return packedRes;
  const p = packedRes.tree;
  const nodes: ViewerTreeNode[] = new Array<ViewerTreeNode>(p.nodeCount);
  const paths = new Array<string>(p.nodeCount);

  for (let id = 0; id < p.nodeCount; id++) {
    const pId = p.parentId[id] ?? -1;
    const path =
      pId < 0
        ? '$'
        : childJsonPath(
            paths[pId] ?? '$',
            (p.arrayIndex[id] ?? -1) >= 0 ? (p.arrayIndex[id] ?? 0) : (p.keys[id] ?? ''),
          );
    paths[id] = path;
    const childIds: number[] = [];
    let cid = p.firstChild[id] ?? -1;
    while (cid >= 0) {
      childIds.push(cid);
      cid = p.nextSibling[cid] ?? -1;
    }
    nodes[id] = {
      id,
      parentId: pId >= 0 ? pId : null,
      depth: p.depth[id] ?? 0,
      keyLabel: getPackedKeyLabel(p, id),
      path,
      kind: getPackedKind(p, id),
      valueText: getPackedValueText(p, id),
      childIds,
      isDuplicateKey: (p.duplicate[id] ?? 0) === 1,
      offset: p.offset[id] ?? 0,
    };
  }

  return {
    ok: true,
    tree: { rootId: p.rootId, nodes, maxDepthSeen: p.maxDepthSeen, nodeCount: p.nodeCount },
    diagnostics: packedRes.diagnostics,
  };
}

/**
 * Worker-compatible engine returning packed tree buffers for the interactive JSON Viewer island,
 * JSON-serialized tree data when requested (`format: 'json-tree'`), or a text outline for docs.
 */
export const engine: Engine<{ format?: 'packed-tree' | 'json-tree' | 'outline' } | undefined> = (
  input,
  options,
  ctx,
) => {
  if (options?.format === 'packed-tree') {
    const res = buildPackedViewerTree(input, ctx);
    if (!res.ok) return res;
    return { ok: true, output: '', data: res.tree, diagnostics: res.diagnostics };
  }
  const res = buildJsonViewerTree(input, ctx);
  if (!res.ok) return res;
  if (options?.format === 'json-tree') {
    return { ok: true, output: JSON.stringify(res.tree), diagnostics: res.diagnostics };
  }
  const lines = res.tree.nodes.slice(0, 60).map((n) => {
    const indent = '  '.repeat(n.depth);
    const dup = n.isDuplicateKey ? ' (duplicate)' : '';
    return `${indent}${n.keyLabel}${dup}: ${n.valueText}  [${n.path}]`;
  });
  if (res.tree.nodes.length > 60) {
    lines.push(`… (${(res.tree.nodes.length - 60).toLocaleString('en-US')} more nodes)`);
  }
  return { ok: true, output: lines.join('\n'), diagnostics: res.diagnostics };
};
