import viewerTool from '../../registry/tools/json-viewer';
import {
  engine,
  getPackedJson,
  getPackedKeyLabel,
  getPackedKind,
  getPackedPath,
  getPackedValueText,
  type PackedViewerTree,
} from '../../engines/json-viewer';
import type { Engine } from '../../workspace/contracts';
import { TreeWorkspace, type TreeWorkspaceConfig } from './TreeWorkspace';

function isPackedViewerTree(value: unknown): value is PackedViewerTree {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v['rootId'] === 'number' &&
    typeof v['nodeCount'] === 'number' &&
    v['parentId'] instanceof Int32Array &&
    v['firstChild'] instanceof Int32Array
  );
}

const config: TreeWorkspaceConfig<PackedViewerTree> = {
  limits: viewerTool.limits,
  autoPreferenceKey: 'cdt:ws:json-viewer',
  format: 'JSON',
  language: 'json',
  processLabel: 'View JSON Tree',
  inputPlaceholder: 'Paste JSON here to inspect its collapsible tree structure…',
  outputPlaceholder:
    'Click View JSON Tree to explore keys, values, and JSONPath addresses interactively.',
  filterPlaceholder: 'Filter key, value, or path…',
  accept: '.json,application/json,text/plain',
  isTree: isPackedViewerTree,
  firstRow: (tree) => tree.rootId,
  row: (tree, id) => ({
    label: getPackedKeyLabel(tree, id),
    value: getPackedValueText(tree, id),
    kind: getPackedKind(tree, id),
    badge: tree.duplicate[id] === 1 ? 'duplicate' : undefined,
  }),
  matches: (tree, id, query) =>
    getPackedKeyLabel(tree, id).toLowerCase().includes(query) ||
    getPackedValueText(tree, id).toLowerCase().includes(query) ||
    getPackedPath(tree, id).toLowerCase().includes(query),
  path: getPackedPath,
  pathLabel: 'Path',
  copyActions: (tree, id) => {
    const path = getPackedPath(tree, id);
    return [
      { label: 'Copy path', what: `path ${path}`, text: () => path },
      { label: 'Copy value', what: 'node value', text: () => getPackedJson(tree, id) },
    ];
  },
};

/** Interactive lossless JSON tree with JSONPath copying. */
export function JsonViewer({ name, sample }: { name: string; sample: string; slug: string }) {
  return (
    <TreeWorkspace
      name={name}
      sample={sample}
      config={config}
      inlineEngine={engine as Engine<unknown>}
      createWorker={() =>
        new Worker(new URL('../../engines/json-viewer/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
    />
  );
}
