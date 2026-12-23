import xmlViewer from '../../registry/tools/xml-viewer';
import {
  engine,
  getXmlKind,
  getXmlRowText,
  getXmlSource,
  getXPath,
  matchesXmlRow,
  type PackedXmlTree,
} from '../../engines/xml-viewer';
import type { Engine } from '../../workspace/contracts';
import { TreeWorkspace, type TreeWorkspaceConfig } from './TreeWorkspace';

function isPackedXmlTree(value: unknown): value is PackedXmlTree {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v['source'] === 'string' && v['parentId'] instanceof Int32Array;
}

const config: TreeWorkspaceConfig<PackedXmlTree> = {
  limits: xmlViewer.limits,
  autoPreferenceKey: 'cdt:ws:xml-viewer',
  format: 'XML',
  language: 'xml',
  processLabel: 'View XML Tree',
  inputPlaceholder: 'Paste XML here, or upload an .xml file…',
  outputPlaceholder: 'Select View XML Tree to open the document as a tree.',
  filterPlaceholder: 'Filter name, value, or path…',
  accept: '.xml,.xsd,.xsl,.xslt,.rss,.atom,.svg,.wsdl,application/xml,text/xml,text/plain',
  isTree: isPackedXmlTree,
  firstRow: () => 0,
  row: (tree, id) => ({
    label: tree.names[id] ?? '',
    value: getXmlRowText(tree, id),
    kind: getXmlKind(tree, id),
  }),
  matches: matchesXmlRow,
  path: getXPath,
  pathLabel: 'XPath',
  noPathText: 'none for this kind of row',
  copyActions: (tree, id) => {
    const path = getXPath(tree, id);
    const value = tree.values[id] ?? null;
    return [
      { label: 'Copy XPath', what: 'XPath', text: () => path, disabled: path === null },
      { label: 'Copy value', what: 'value', text: () => value, disabled: !value },
      { label: 'Copy XML', what: 'XML', text: () => getXmlSource(tree, id) },
    ];
  },
};

/** Interactive XML tree with XPath copying. */
export function XmlViewer({ name, sample }: { name: string; sample: string; slug: string }) {
  return (
    <TreeWorkspace
      name={name}
      sample={sample}
      config={config}
      inlineEngine={engine as Engine<unknown>}
      createWorker={() =>
        new Worker(new URL('../../engines/xml-viewer/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
    />
  );
}
