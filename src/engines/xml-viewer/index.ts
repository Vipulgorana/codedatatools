import type { Diagnostic, Engine, EngineContext } from '../../workspace/contracts';
import {
  isWhitespaceOnlyXmlText,
  normalizedAttributeValue,
  parseXmlDocument,
  XML_ERROR_CODES,
  type XmlAttribute,
  type XmlChildNode,
  type XmlElement,
} from '../xml-shared/parser';

export const XML_VIEWER_MAX_ROWS = 500_000;
/** Longest text drawn in one row. Copying always uses the whole value. */
export const XML_VIEWER_ROW_TEXT = 300;

export const XML_VIEWER_ERROR_CODES = XML_ERROR_CODES;
export const XML_VIEWER_WARNING_CODES = ['INPUT_BOM_STRIPPED'] as const;

export const XML_ROW_KINDS = [
  'element',
  'attribute',
  'namespace',
  'text',
  'cdata',
  'comment',
  'instruction',
  'declaration',
] as const;
export type XmlRowKind = (typeof XML_ROW_KINDS)[number];

/**
 * Columnar XML tree that crosses the worker boundary cheaply. Rows are elements, their attributes
 * and namespace declarations, and other content. White space used as layout has no row, and an
 * element that holds only one piece of text carries it in `values` instead of in a child row.
 */
export interface PackedXmlTree {
  /** Row of the document element. Rows before it belong to the prolog. */
  rootId: number;
  nodeCount: number;
  maxDepthSeen: number;
  parentId: Int32Array;
  depth: Uint16Array;
  kind: Uint8Array;
  firstChild: Int32Array;
  nextSibling: Int32Array;
  /** Number of child elements. */
  elementCount: Int32Array;
  /** Position used in the XPath step, or 0 when the step needs none. */
  position: Int32Array;
  /** 1 for an element in a default namespace, which XPath 1.0 cannot select by its plain name. */
  inDefaultNamespace: Uint8Array;
  /** Source range of the row, end exclusive. */
  start: Int32Array;
  end: Int32Array;
  names: string[];
  /** Decoded value; `null` for an element that has other content than one text. */
  values: (string | null)[];
  /** The parsed text, without a leading BOM. */
  source: string;
}

export type PackedXmlResult =
  | { ok: true; tree: PackedXmlTree; diagnostics: Diagnostic[] }
  | { ok: false; diagnostics: Diagnostic[] };

const KIND = Object.fromEntries(XML_ROW_KINDS.map((k, i) => [k, i])) as Record<XmlRowKind, number>;

const localName = (name: string): string => name.slice(name.indexOf(':') + 1);
const usesDefaultNamespace = (el: XmlElement): boolean =>
  el.namespaceUri !== '' && !el.name.includes(':');

/** The text of an element whose only content is one text, or an empty string if it has none. */
function onlyText(el: XmlElement): string | null {
  const [first, second] = el.children;
  if (!first) return '';
  return !second && first.kind === 'text' ? first.value : null;
}

/**
 * XPath position of each child. Elements are counted among the siblings that their own step would
 * select, and adjacent text and CDATA count as one text node, as in the XPath data model.
 */
function childPositions(children: readonly XmlChildNode[]): number[] {
  const totals = new Map<string, number>();
  const bump = (key: string): number => {
    const n = (totals.get(key) ?? 0) + 1;
    totals.set(key, n);
    return n;
  };
  const seen: { key: string; position: number }[] = [];
  let afterText = false;
  for (const ch of children) {
    const isText = ch.kind === 'text' || ch.kind === 'cdata';
    if (ch.kind === 'element') {
      const local = localName(ch.name);
      const byLocalName = `l:${local}`;
      const byFullName = `q:${ch.namespaceUri} ${local}`;
      const localPosition = bump(byLocalName);
      const full = bump(byFullName);
      seen.push(
        usesDefaultNamespace(ch)
          ? { key: byLocalName, position: localPosition }
          : { key: byFullName, position: full },
      );
    } else if (isText) {
      seen.push({ key: 't', position: afterText ? (totals.get('t') ?? 1) : bump('t') });
    } else {
      const key = ch.kind === 'pi' ? `p:${ch.target}` : 'c';
      seen.push({ key, position: bump(key) });
    }
    afterText = isText;
  }
  return seen.map(({ key, position }) => ((totals.get(key) ?? 0) > 1 ? position : 0));
}

export function buildXmlTree(input: string, ctx?: EngineContext): PackedXmlResult {
  const parsed = parseXmlDocument(input, undefined, ctx);
  if (!parsed.ok) return parsed;
  const doc = parsed.document;
  const source = doc.hadBom ? input.slice(1) : input;

  // An upper bound: layout white space and inlined text get no row.
  const capacity = Math.min(doc.nodeCount + doc.attributeCount + 1, XML_VIEWER_MAX_ROWS);
  const parentId = new Int32Array(capacity).fill(-1);
  const depth = new Uint16Array(capacity);
  const kind = new Uint8Array(capacity);
  const firstChild = new Int32Array(capacity).fill(-1);
  const nextSibling = new Int32Array(capacity).fill(-1);
  const elementCount = new Int32Array(capacity);
  const position = new Int32Array(capacity);
  const inDefaultNamespace = new Uint8Array(capacity);
  const start = new Int32Array(capacity);
  const end = new Int32Array(capacity);
  const names: string[] = [];
  const values: (string | null)[] = [];
  const lastChild = new Int32Array(capacity).fill(-1);
  let lastTopLevel = -1;
  let rowCount = 0;

  const addRow = (
    parent: number,
    rowKind: XmlRowKind,
    name: string,
    value: string | null,
    span: { start: number; end: number },
    pos = 0,
  ): number => {
    const id = rowCount++;
    if (id >= capacity) return id; // reported below
    parentId[id] = parent;
    kind[id] = KIND[rowKind];
    position[id] = pos;
    start[id] = span.start;
    end[id] = span.end;
    names.push(name);
    values.push(value);
    const previous = parent < 0 ? lastTopLevel : (lastChild[parent] ?? -1);
    if (previous >= 0) nextSibling[previous] = id;
    if (parent < 0) {
      lastTopLevel = id;
    } else {
      if (previous < 0) firstChild[parent] = id;
      lastChild[parent] = id;
      depth[id] = (depth[parent] ?? 0) + 1;
    }
    return id;
  };

  const pending: { id: number; el: XmlElement }[] = [];
  const addAttribute = (parent: number, a: XmlAttribute): void => {
    const isNamespace = a.name === 'xmlns' || a.name.startsWith('xmlns:');
    const value = normalizedAttributeValue(a);
    addRow(parent, isNamespace ? 'namespace' : 'attribute', `@${a.name}`, value, a);
  };
  const addNode = (parent: number, node: XmlChildNode, pos: number): number => {
    switch (node.kind) {
      case 'element': {
        const id = addRow(parent, 'element', node.name, onlyText(node), node, pos);
        if (id < capacity && usesDefaultNamespace(node)) inDefaultNamespace[id] = 1;
        pending.push({ id, el: node });
        return id;
      }
      case 'text':
        return addRow(parent, 'text', '#text', node.value, node, pos);
      case 'cdata':
        return addRow(parent, 'cdata', '#cdata', node.raw.slice(9, -3), node, pos);
      case 'comment':
        return addRow(parent, 'comment', '#comment', node.raw.slice(4, -3), node, pos);
      case 'pi':
        return addRow(parent, 'instruction', `?${node.target}`, node.data, node, pos);
    }
  };

  if (doc.declaration) {
    const { raw } = doc.declaration;
    const value = raw.slice(5, -2).trim();
    addRow(-1, 'declaration', '?xml', value, { start: 0, end: raw.length });
  }
  const topLevel = [...doc.prolog, doc.root, ...doc.epilog];
  const topPositions = childPositions(topLevel);
  let rootId = 0;
  topLevel.forEach((node, i) => {
    const id = addNode(-1, node, topPositions[i] ?? 0);
    if (node === doc.root) rootId = id;
  });

  while (pending.length > 0 && rowCount <= capacity) {
    const { id, el } = pending.pop() as { id: number; el: XmlElement };
    for (const a of el.attributes) addAttribute(id, a);
    if (values[id] !== null) continue;
    const positions = childPositions(el.children);
    el.children.forEach((ch, i) => {
      if (ch.kind === 'text' && !el.preserveSpace && isWhitespaceOnlyXmlText(ch.raw)) return;
      if (ch.kind === 'element') elementCount[id] = (elementCount[id] ?? 0) + 1;
      addNode(id, ch, positions[i] ?? 0);
    });
  }

  if (rowCount > capacity) {
    return {
      ok: false,
      diagnostics: [
        ...parsed.diagnostics,
        {
          severity: 'error',
          code: 'INPUT_TOO_COMPLEX',
          message: `Elements, attributes and other nodes together exceed the ${XML_VIEWER_MAX_ROWS.toLocaleString('en-US')}-row viewer limit.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  return {
    ok: true,
    tree: {
      rootId,
      nodeCount: rowCount,
      maxDepthSeen: doc.maxDepthSeen,
      parentId,
      depth,
      kind,
      firstChild,
      nextSibling,
      elementCount,
      position,
      inDefaultNamespace,
      start,
      end,
      names,
      values,
      source,
    },
    diagnostics: parsed.diagnostics,
  };
}

export function getXmlKind(tree: PackedXmlTree, id: number): XmlRowKind {
  return XML_ROW_KINDS[tree.kind[id] ?? 0] ?? 'element';
}

function shorten(text: string): string {
  if (text.length <= XML_VIEWER_ROW_TEXT) return text;
  const cut = text.slice(0, XML_VIEWER_ROW_TEXT);
  return `${/[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut}…`;
}

const count = (n: number, noun: string): string =>
  `${n.toLocaleString('en-US')} ${noun}${n === 1 ? '' : 's'}`;

/** What a row shows after its name: the value, or attributes and the number of child elements. */
export function getXmlRowText(tree: PackedXmlTree, id: number): string {
  const value = tree.values[id];
  if (value) return isWhitespaceOnlyXmlText(value) ? '(white space)' : shorten(value);
  if (getXmlKind(tree, id) !== 'element') return '(empty)';

  let attributes = '';
  let others = 0;
  for (let c = tree.firstChild[id] ?? -1; c >= 0; c = tree.nextSibling[c] ?? -1) {
    const childKind = getXmlKind(tree, c);
    if (childKind === 'element') break; // counted in `elementCount`
    if (childKind === 'attribute') {
      if (attributes.length <= XML_VIEWER_ROW_TEXT)
        attributes += `${tree.names[c]?.slice(1) ?? ''}="${tree.values[c] ?? ''}" `;
    } else if (childKind !== 'namespace') others++;
  }
  const elements = tree.elementCount[id] ?? 0;
  const content =
    elements > 0 ? count(elements, 'element') : others > 0 ? count(others, 'node') : 'empty';
  return `${shorten(attributes.trimEnd())} (${content})`.trim();
}

/** Names from the document element down to the row, for filtering: `/feed/entry/@id`. */
export function getXmlNamePath(tree: PackedXmlTree, id: number): string {
  const names: string[] = [];
  for (let cur = id; cur >= 0; cur = tree.parentId[cur] ?? -1) names.push(tree.names[cur] ?? '');
  return `/${names.reverse().join('/')}`;
}

/**
 * XPath 1.0 expression that selects exactly this row, or `null` for the XML declaration and
 * namespace declarations, which are not nodes that a path can select. A name without a prefix
 * means "no namespace" in XPath 1.0, so elements in a default namespace are matched by local name.
 */
export function getXPath(tree: PackedXmlTree, id: number): string | null {
  const steps: string[] = [];
  for (let cur = id; cur >= 0; cur = tree.parentId[cur] ?? -1) {
    const name = tree.names[cur] ?? '';
    let step: string;
    switch (getXmlKind(tree, cur)) {
      case 'declaration':
      case 'namespace':
        return null;
      case 'element':
        step = tree.inDefaultNamespace[cur] ? `*[local-name()='${name}']` : name;
        break;
      case 'attribute':
        step = name;
        break;
      case 'comment':
        step = 'comment()';
        break;
      case 'instruction':
        step = `processing-instruction('${name.slice(1)}')`;
        break;
      default:
        step = 'text()';
    }
    const pos = tree.position[cur] ?? 0;
    steps.push(pos > 0 ? `${step}[${pos}]` : step);
  }
  return `/${steps.reverse().join('/')}`;
}

/** The row exactly as it is written in the source. */
export function getXmlSource(tree: PackedXmlTree, id: number): string {
  return tree.source.slice(tree.start[id] ?? 0, tree.end[id] ?? 0);
}

/** `query` must be trimmed and in lower case. Paths are compared only when it contains a slash. */
export function matchesXmlRow(tree: PackedXmlTree, id: number, query: string): boolean {
  return (
    (tree.names[id] ?? '').toLowerCase().includes(query) ||
    (tree.values[id] ?? '').toLowerCase().includes(query) ||
    (query.includes('/') && getXmlNamePath(tree, id).toLowerCase().includes(query))
  );
}

const OUTLINE_ROWS = 60;

/** Returns the packed tree for the viewer, or a text outline for the documentation examples. */
export const engine: Engine<{ format?: 'packed-tree' | 'outline' } | undefined> = (
  input,
  options,
  ctx,
) => {
  const res = buildXmlTree(input, ctx);
  if (!res.ok) return res;
  const { tree, diagnostics } = res;
  if (options?.format === 'packed-tree') return { ok: true, output: '', data: tree, diagnostics };

  const lines: string[] = [];
  const stack = [0];
  while (stack.length > 0 && lines.length < OUTLINE_ROWS) {
    const id = stack.pop() ?? 0;
    const path = getXPath(tree, id);
    const text = `${'  '.repeat(tree.depth[id] ?? 0)}${tree.names[id] ?? ''}: ${getXmlRowText(tree, id)}`;
    lines.push(path ? `${text}  [${path}]` : text);
    const next = tree.nextSibling[id] ?? -1;
    const child = tree.firstChild[id] ?? -1;
    if (next >= 0) stack.push(next);
    if (child >= 0) stack.push(child);
  }
  const hidden = tree.nodeCount - lines.length;
  if (hidden > 0) lines.push(`… (${hidden.toLocaleString('en-US')} more rows)`);
  return { ok: true, output: lines.join('\n'), diagnostics };
};
