import type { Diagnostic, Engine, EngineContext } from '../../workspace/contracts';
import { parseJsonAst, type JsonAstNode } from '../json-shared/ast';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';

export const VIEWER_MAX_DEPTH = 2_500;
export const VIEWER_MAX_NODES = 500_000;

export const JSON_VIEWER_ERROR_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
] as const;

export const JSON_VIEWER_WARNING_CODES = JSON_WARNING_CODES;

export type ViewerNodeKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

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

export type ViewerTreeResult =
  | { ok: true; tree: ViewerTreeData; diagnostics: Diagnostic[] }
  | { ok: false; diagnostics: Diagnostic[] };

const IDENT_KEY_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function childJsonPath(parentPath: string, keyOrIndex: string | number): string {
  if (typeof keyOrIndex === 'number') return `${parentPath}[${keyOrIndex}]`;
  if (IDENT_KEY_RE.test(keyOrIndex)) return `${parentPath}.${keyOrIndex}`;
  return `${parentPath}[${JSON.stringify(keyOrIndex)}]`;
}

/**
 * Builds an indexed lossless tree from JSON text preserving raw numeric spelling, original key
 * order, duplicate object keys, and exact JSONPath addresses without DOM allocation.
 */
export function buildJsonViewerTree(input: string, ctx?: EngineContext): ViewerTreeResult {
  const parsed = parseJsonAst(
    input,
    { maxDepth: VIEWER_MAX_DEPTH, maxNodes: VIEWER_MAX_NODES },
    ctx,
  );
  if (!parsed.ok) return parsed;

  const nodes: ViewerTreeNode[] = [];
  const createNode = (
    parentId: number | null,
    depth: number,
    keyLabel: string,
    path: string,
    ast: JsonAstNode,
    isDuplicateKey: boolean,
  ): number => {
    const id = nodes.length;
    let valueText: string;
    if (ast.kind === 'string') valueText = JSON.stringify(ast.value);
    else if (ast.kind === 'number' || ast.kind === 'boolean' || ast.kind === 'null') {
      valueText = ast.raw;
    } else if (ast.kind === 'object') {
      valueText = `{${ast.members.length} ${ast.members.length === 1 ? 'key' : 'keys'}}`;
    } else {
      valueText = `[${ast.items.length} ${ast.items.length === 1 ? 'item' : 'items'}]`;
    }
    nodes.push({
      id,
      parentId,
      depth,
      keyLabel,
      path,
      kind: ast.kind,
      valueText,
      childIds: [],
      isDuplicateKey,
      offset: ast.offset,
    });
    return id;
  };

  const rootId = createNode(null, 0, 'root', '$', parsed.root, false);
  const stack: { id: number; ast: JsonAstNode }[] = [{ id: rootId, ast: parsed.root }];

  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) break;
    const parent = nodes[cur.id];
    if (!parent) continue;

    if (cur.ast.kind === 'object') {
      const seenKeys = new Set<string>();
      const pendingChildren: { id: number; ast: JsonAstNode }[] = [];
      for (const m of cur.ast.members) {
        const isDup = seenKeys.has(m.key);
        seenKeys.add(m.key);
        const childId = createNode(
          cur.id,
          parent.depth + 1,
          m.key,
          childJsonPath(parent.path, m.key),
          m.value,
          isDup,
        );
        parent.childIds.push(childId);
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
      for (let idx = 0; idx < cur.ast.items.length; idx++) {
        const item = cur.ast.items[idx];
        if (!item) continue;
        const childId = createNode(
          cur.id,
          parent.depth + 1,
          `[${idx}]`,
          childJsonPath(parent.path, idx),
          item,
          false,
        );
        parent.childIds.push(childId);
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
    tree: { rootId, nodes, maxDepthSeen: parsed.maxDepthSeen, nodeCount: nodes.length },
    diagnostics: parsed.diagnostics,
  };
}

/**
 * Worker-compatible engine returning serialized tree data for the JSON Viewer island
 * (and a concise text tree outline when invoked directly for build-time doc examples).
 */
export const engine: Engine<{ format?: 'json-tree' | 'outline' } | undefined> = (
  input,
  options,
  ctx,
) => {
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
