/**
 * Reads an SVG file: size, contents, and anything that will not work where the file is shown as an
 * image. Also builds the copy that is drawn. That copy only ever reaches an <img> (ADR-051, ADR-057),
 * so nothing here tries to make hostile markup safe for inline use.
 */
import type { Diagnostic, EngineContext } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';
import { parseXmlDocument, type XmlElement } from '../xml-shared/parser';

export const SVG_HARD_BYTES = 5_000_000;
export const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';

/** `<use>` can repeat groups that repeat groups. Above this many drawn elements nothing is drawn. */
export const MAX_DRAWN_ELEMENTS = 200_000;
/** Text that short entities may add in total. */
const MAX_ENTITY_GROWTH = 1024 * 1024;
/** Default size of an image without one (CSS Images 3 §4.1). */
const DEFAULT_SIZE = { width: 300, height: 150 };

export const SVG_WARNING_CODES = [
  'SVG_NAMESPACE_ADDED',
  'SVG_NO_SIZE',
  'SVG_NO_VIEWBOX',
  'SVG_INVALID_VIEWBOX',
  'SVG_NOTHING_DRAWN',
  'SVG_TOO_COMPLEX_TO_DRAW',
  'SVG_SCRIPT',
  'SVG_EXTERNAL_FILE',
  'SVG_FOREIGN_OBJECT',
] as const;
export type SvgWarningCode = (typeof SVG_WARNING_CODES)[number];

export interface SvgInfo {
  /** Size in CSS pixels at which a browser shows the file when nothing else sets one. */
  width: number;
  height: number;
  /** Where the size comes from. */
  sizeFrom: 'attributes' | 'viewBox' | 'default';
  viewBox: string | null;
  title: string;
  elementCount: number;
  /** Most frequent element names first. */
  elements: readonly (readonly [name: string, count: number])[];
  /** Self-contained SVG with an explicit size and viewBox; null when it is too complex to draw. */
  drawable: string | null;
}

export type ReadSvgResult =
  | { ok: true; info: SvgInfo; code: string; diagnostics: Diagnostic[] }
  | { ok: false; diagnostics: Diagnostic[] };

interface Edit {
  from: number;
  to: number;
  insert: string;
}

function applyEdits(text: string, edits: readonly Edit[]): string {
  let out = '';
  let at = 0;
  for (const e of edits) {
    out += text.slice(at, e.from) + e.insert;
    at = e.to;
  }
  return out + text.slice(at);
}

/** Position in the original text of a position in the edited text. */
function originalOffset(offset: number, edits: readonly Edit[]): number {
  let shift = 0;
  for (const e of edits) {
    const start = e.from + shift;
    if (offset < start) break;
    if (offset < start + e.insert.length) return e.from;
    shift += e.insert.length - (e.to - e.from);
  }
  return offset - shift;
}

/** End of a declaration or tag, skipping quoted text and, for a DOCTYPE, its `[…]` part. */
function endOfTag(text: string, from: number): number {
  let quote = '';
  let brackets = 0;
  for (let i = from; i < text.length; i++) {
    const c = text.charAt(i);
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '[') brackets++;
    else if (c === ']') brackets--;
    else if (c === '>' && brackets <= 0) return i + 1;
    else if (brackets > 0 && text.startsWith('<!--', i)) {
      const end = text.indexOf('-->', i + 4);
      if (end < 0) return -1;
      i = end + 2;
    }
  }
  return -1;
}

interface Prolog {
  doctype: { from: number; to: number } | null;
  /** Start of the first element, or -1. */
  rootAt: number;
  /** A comment, instruction or DOCTYPE before the first element never ends. */
  unclosed: boolean;
}

function readProlog(text: string): Prolog {
  let doctype: Prolog['doctype'] = null;
  const after = (mark: string, from: number) => {
    const found = text.indexOf(mark, from);
    return found < 0 ? -1 : found + mark.length;
  };
  let i = 0;
  while (i < text.length) {
    i = text.indexOf('<', i);
    if (i < 0) break;
    let end: number;
    if (text.startsWith('<!--', i)) end = after('-->', i + 4);
    else if (text.startsWith('<?', i)) end = after('?>', i);
    else if (/^<!doctype/i.test(text.slice(i, i + 9))) {
      end = endOfTag(text, i + 9);
      if (end > 0) doctype = { from: i, to: end };
    } else return { doctype, rootAt: i, unclosed: false };
    if (end < 0) return { doctype, rootAt: -1, unclosed: true };
    i = end;
  }
  return { doctype, rootAt: -1, unclosed: false };
}

/**
 * Old Illustrator files name their namespaces with entities. Only plain text is taken from the
 * DOCTYPE: nothing is loaded, and an entity that uses another one stays unknown, so nested
 * definitions cannot grow.
 */
function readEntities(doctype: string): Map<string, string> {
  const entities = new Map<string, string>();
  const subset = doctype.replace(/<!--[\s\S]*?-->/g, '');
  for (const m of subset.matchAll(/<!ENTITY\s+([\w:.-]+)\s+(?:"([^"]*)"|'([^']*)')\s*>/g)) {
    const value = m[2] ?? m[3] ?? '';
    if (!/[&%<"']/.test(value) && !entities.has(m[1] ?? '')) entities.set(m[1] ?? '', value);
  }
  return entities;
}

/** A length in CSS pixels. Percentages and font-relative units have no fixed size. */
export function lengthInPixels(value: string | undefined): number | null {
  const m = /^\s*(\+?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(px|pt|pc|mm|cm|in|q)?\s*$/i.exec(
    value ?? '',
  );
  if (!m) return null;
  const unit = { px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 9.6 / 2.54, q: 2.4 / 2.54 };
  const pixels = Number(m[1]) * unit[(m[2] ?? 'px').toLowerCase() as keyof typeof unit];
  return Number.isFinite(pixels) && pixels > 0 ? pixels : null;
}

export function parseViewBox(value: string): [number, number, number, number] | null {
  const parts = value.trim().split(/\s*,\s*|\s+/);
  if (
    parts.length !== 4 ||
    !parts.every((p) => /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(p))
  )
    return null;
  const box = parts.map(Number) as [number, number, number, number];
  return box.every(Number.isFinite) && box[2] > 0 && box[3] > 0 ? box : null;
}

const localName = (name: string): string => name.slice(name.indexOf(':') + 1);
const attribute = (el: XmlElement, name: string): string | undefined =>
  el.attributes.find((a) => a.name === name)?.value;
const isSvgElement = (el: XmlElement): boolean => el.namespaceUri === SVG_NS;

const SHAPES = new Set(
  'path rect circle ellipse line polyline polygon text image use foreignObject'.split(' '),
);
/** Their content is drawn only when something refers to it. */
const DEFINITIONS = new Set(
  'defs symbol clipPath mask pattern marker linearGradient radialGradient filter'.split(' '),
);

/** Addresses in CSS text or in an attribute such as `fill`. */
function cssAddresses(css: string): string[] {
  const found: string[] = [];
  for (const m of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')\s]*))/gi))
    found.push(m[1] ?? m[2] ?? m[3] ?? '');
  for (const m of css.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi))
    found.push(m[1] ?? m[2] ?? '');
  return found;
}

interface Contents {
  counts: Map<string, number>;
  title: string;
  shapes: number;
  drawn: number;
  scripts: number[];
  external: { at: number; address: string }[];
  foreignObjects: number[];
}

/** One pass over the tree. Positions are those of the element or attribute. */
function readContents(root: XmlElement): Contents {
  const c: Contents = {
    counts: new Map(),
    title: '',
    shapes: 0,
    drawn: 0,
    scripts: [],
    external: [],
    foreignObjects: [],
  };
  const byId = new Map<string, XmlElement>();
  const references = new Map<XmlElement, string[]>();
  const queue: { el: XmlElement; inDefinition: boolean }[] = [{ el: root, inDefinition: false }];

  for (let item = queue.pop(); item; item = queue.pop()) {
    const { el, inDefinition } = item;
    const name = localName(el.name);
    c.counts.set(name, (c.counts.get(name) ?? 0) + 1);
    if (isSvgElement(el)) {
      if (SHAPES.has(name) && !inDefinition) c.shapes++;
      if (name === 'foreignObject') c.foreignObjects.push(el.start);
    }
    if (name === 'script') c.scripts.push(el.start);

    const refs: string[] = [];
    const noteAddress = (address: string, at: number) => {
      const value = address.trim();
      if (value.startsWith('#')) refs.push(value.slice(1));
      else if (value !== '' && !/^data:/i.test(value)) c.external.push({ at, address: value });
    };
    for (const a of el.attributes) {
      const attr = localName(a.name).toLowerCase();
      if (a.name === 'id') {
        if (!byId.has(a.value)) byId.set(a.value, el);
      } else if (a.name.startsWith('xmlns')) continue;
      else if (/^on[a-z]/.test(attr) && !a.name.includes(':')) c.scripts.push(a.start);
      else if (attr === 'href' || attr === 'src') {
        // eslint-disable-next-line no-control-regex -- browsers ignore these inside a scheme
        if (/^javascript:/i.test(a.value.replace(/[\u0000- ]/g, ''))) c.scripts.push(a.start);
        else if (name !== 'a') noteAddress(a.value, a.start);
      } else if (/url\(/i.test(a.value))
        for (const address of cssAddresses(a.value)) noteAddress(address, a.start);
    }

    const definition = inDefinition || (isSvgElement(el) && DEFINITIONS.has(name));
    for (let i = el.children.length - 1; i >= 0; i--) {
      const child = el.children[i];
      if (child?.kind === 'element') queue.push({ el: child, inDefinition: definition });
      else if (name === 'style' && (child?.kind === 'text' || child?.kind === 'cdata')) {
        const css = child.kind === 'text' ? child.value : child.raw;
        for (const address of cssAddresses(css)) noteAddress(address, child.start);
      } else if (name === 'title' && c.title === '' && child?.kind === 'text')
        c.title = child.value.trim().replace(/\s+/g, ' ');
    }
    if (refs.length) references.set(el, refs);
  }
  c.drawn = drawnElements(root, byId, references);
  return c;
}

/**
 * Elements a browser has to draw when every reference is followed. A reference to an element that
 * is still being counted is a cycle, which browsers do not follow.
 */
function drawnElements(
  root: XmlElement,
  byId: ReadonlyMap<string, XmlElement>,
  references: ReadonlyMap<XmlElement, string[]>,
): number {
  const total = new Map<XmlElement, number>();
  const open = new Set<XmlElement>();
  const next = (el: XmlElement): XmlElement[] => [
    ...el.children.filter((child): child is XmlElement => child.kind === 'element'),
    ...(references.get(el) ?? []).flatMap((id) => byId.get(id) ?? []),
  ];
  const stack: { el: XmlElement; targets: XmlElement[]; at: number; sum: number }[] = [];
  const enter = (el: XmlElement) => {
    open.add(el);
    stack.push({ el, targets: next(el), at: 0, sum: 1 });
  };
  enter(root);
  for (let frame = stack.at(-1); frame; frame = stack.at(-1)) {
    const target = frame.targets[frame.at];
    if (!target) {
      total.set(frame.el, Math.min(frame.sum, Number.MAX_SAFE_INTEGER));
      open.delete(frame.el);
      stack.pop();
      continue;
    }
    const known = total.get(target);
    if (known !== undefined) {
      frame.sum += known;
      frame.at++;
    } else if (open.has(target)) frame.at++;
    else enter(target);
  }
  return total.get(root) ?? 0;
}

const round = (n: number): number => Number(n.toFixed(2));
const escapeAttribute = (s: string): string =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/** The file with an explicit size, so that every browser scales it the same way. */
function withSize(source: string, root: XmlElement, width: number, height: number, box: string) {
  const kept = root.attributes.filter(
    (a) => !['width', 'height', 'viewBox', 'style'].includes(a.name),
  );
  const last = root.attributes.at(-1);
  const tagEnd = last ? last.end : root.start + 1 + root.name.length;
  // A size in the style attribute would win over the attributes.
  const style = (attribute(root, 'style') ?? '')
    .split(';')
    .filter((rule) => !/^\s*(?:(?:min|max)-)?(?:width|height)\s*:/i.test(rule))
    .join(';');
  return (
    `<${root.name}` +
    kept.map((a) => ` ${source.slice(a.start, a.end)}`).join('') +
    (style.trim() ? ` style="${escapeAttribute(style)}"` : '') +
    ` width="${width}" height="${height}" viewBox="${box}"` +
    source.slice(tagEnd, root.end)
  );
}

const plural = (n: number, one: string, many = `${one}s`) =>
  n === 1 ? `1 ${one}` : `${n.toLocaleString('en-US')} ${many}`;

export function readSvg(rawInput: string, ctx?: EngineContext): ReadSvgResult {
  const input = rawInput.startsWith('\uFEFF') ? rawInput.slice(1) : rawInput;
  const at = (severity: Diagnostic['severity'], code: string, message: string, offset = 0) => ({
    severity,
    code,
    message,
    ...textLocation(input, offset),
  });
  const fail = (code: string, message: string, offset = 0): ReadSvgResult => ({
    ok: false,
    diagnostics: [at('error', code, message, offset)],
  });

  if (input.trim() === '') return fail('SVG_EMPTY_INPUT', 'There is no SVG to show.');
  if (utf8ByteLength(input) > SVG_HARD_BYTES)
    return fail(
      'INPUT_TOO_LARGE',
      `The file is larger than the ${formatBytes(SVG_HARD_BYTES)} limit.`,
    );

  const { doctype, rootAt, unclosed } = readProlog(input);
  const rootTag = rootAt < 0 ? '' : input.slice(rootAt, rootAt + 80);
  const rootName = /^<((?:[\w.-]+:)?svg)(?=[\s/>]|$)/.exec(rootTag)?.[1];
  if (unclosed) {
    // The XML parser names the part that is not closed.
    const parsed = parseXmlDocument(input);
    if (!parsed.ok) return parsed;
  }
  if (!rootName) {
    const other = /^<([^\s/>]{1,40})/.exec(rootTag)?.[1];
    return fail(
      'SVG_NOT_FOUND',
      other
        ? `The first element is <${other}>, not <svg>. Paste the code from <svg to </svg>.`
        : 'No <svg> element was found. Paste the code of an SVG file, or upload one.',
      Math.max(rootAt, 0),
    );
  }

  // Code copied from a web page often lacks the namespaces, which a separate file needs.
  const namespaces: string[] = [];
  const tagEnd = endOfTag(input, rootAt);
  const openTag = input.slice(rootAt, tagEnd < 0 ? undefined : tagEnd);
  if (!rootName.includes(':') && !/\sxmlns\s*=/.test(openTag)) namespaces.push(`xmlns="${SVG_NS}"`);
  if (/\sxlink:[\w-]+\s*=/.test(input) && !/\sxmlns:xlink\s*=/.test(input))
    namespaces.push(`xmlns:xlink="${XLINK_NS}"`);
  const afterName = rootAt + 1 + rootName.length;
  const added: Edit[] = namespaces.length
    ? [{ from: afterName, to: afterName, insert: ` ${namespaces.join(' ')}` }]
    : [];

  const entities = doctype
    ? readEntities(input.slice(doctype.from, doctype.to))
    : new Map<string, string>();
  const edits: Edit[] = doctype ? [{ ...doctype, insert: '' }] : [];
  edits.push(...added);
  if (entities.size) {
    let growth = 0;
    for (const m of input.slice(rootAt).matchAll(/&([\w:.-]+);/g)) {
      const value = entities.get(m[1] ?? '');
      if (value === undefined) continue;
      const from = rootAt + m.index;
      growth += value.length;
      if (growth > MAX_ENTITY_GROWTH)
        return fail(
          'INPUT_TOO_COMPLEX',
          'The entities of this file expand to too much text.',
          from,
        );
      edits.push({ from, to: from + m[0].length, insert: value });
    }
  }
  const source = applyEdits(input, edits);

  const parsed = parseXmlDocument(
    source,
    { hardBytes: SVG_HARD_BYTES * 2, maxNodes: 500_000 },
    ctx,
  );
  if (!parsed.ok)
    return {
      ok: false,
      diagnostics: parsed.diagnostics.map((d) => ({
        ...d,
        ...textLocation(input, originalOffset(d.offset, edits)),
      })),
    };
  const { root } = parsed.document;
  if (!isSvgElement(root))
    return fail(
      'SVG_WRONG_NAMESPACE',
      `The <svg> element has the namespace "${root.namespaceUri.slice(0, 80)}". Browsers draw it only with xmlns="${SVG_NS}".`,
      rootAt,
    );

  const contents = readContents(root);
  const diagnostics: Diagnostic[] = [];
  const warn = (code: SvgWarningCode, message: string, offset = root.start) =>
    diagnostics.push(at('warning', code, message, originalOffset(offset, edits)));

  if (namespaces.length)
    warn(
      'SVG_NAMESPACE_ADDED',
      `Added ${namespaces.map((n) => n.replace(/=.*/, '')).join(' and ')} to the <svg> element. Code inside a web page works without it, but an .svg file does not.`,
    );

  const rawBox = attribute(root, 'viewBox');
  const box = rawBox === undefined ? null : parseViewBox(rawBox);
  if (rawBox !== undefined && !box)
    warn(
      'SVG_INVALID_VIEWBOX',
      'The viewBox needs four numbers: left, top, and a width and height above zero. It was ignored.',
    );
  const givenWidth = lengthInPixels(attribute(root, 'width'));
  const givenHeight = lengthInPixels(attribute(root, 'height'));
  const width =
    givenWidth ??
    (box ? (givenHeight ? (givenHeight * box[2]) / box[3] : box[2]) : DEFAULT_SIZE.width);
  const height =
    givenHeight ??
    (box ? (givenWidth ? (givenWidth * box[3]) / box[2] : box[3]) : DEFAULT_SIZE.height);
  const sizeFrom = givenWidth && givenHeight ? 'attributes' : box ? 'viewBox' : 'default';
  if (sizeFrom === 'default')
    warn(
      'SVG_NO_SIZE',
      'The file has no complete size and no viewBox, so parts of the drawing may be cut off. Add a viewBox such as viewBox="0 0 24 24".',
    );
  else if (rawBox === undefined)
    warn(
      'SVG_NO_VIEWBOX',
      `There is no viewBox, so the drawing is cropped instead of scaled when CSS changes its size. For the full area use viewBox="0 0 ${round(width)} ${round(height)}".`,
    );

  if (contents.shapes === 0)
    warn(
      'SVG_NOTHING_DRAWN',
      'The file draws nothing by itself. Shapes inside <defs> or <symbol> appear only where a <use> element refers to them.',
    );
  const [script] = contents.scripts;
  if (script !== undefined)
    warn(
      'SVG_SCRIPT',
      `Contains ${plural(contents.scripts.length, 'script or script attribute', 'scripts or script attributes')}. They did not run here, but they can run when the file is opened directly or placed inline in a page.`,
      script,
    );
  const [external] = contents.external;
  if (external)
    warn(
      'SVG_EXTERNAL_FILE',
      `Refers to ${plural(contents.external.length, 'other file')}, not loaded here or in an <img> element. First one: ${external.address.slice(0, 80)}`,
      external.at,
    );
  const [foreign] = contents.foreignObjects;
  if (foreign !== undefined)
    warn(
      'SVG_FOREIGN_OBJECT',
      'Contains HTML in a <foreignObject>. Browsers show it, but many drawing programs do not.',
      foreign,
    );
  const drawable = contents.drawn <= MAX_DRAWN_ELEMENTS;
  if (!drawable)
    warn(
      'SVG_TOO_COMPLEX_TO_DRAW',
      `Not drawn: with every reference followed, the file has more than ${MAX_DRAWN_ELEMENTS.toLocaleString('en-US')} elements and could freeze the browser.`,
    );

  const viewBox = box ? box.join(' ') : null;
  return {
    ok: true,
    code: applyEdits(input, added),
    diagnostics,
    info: {
      width,
      height,
      sizeFrom,
      viewBox,
      title: contents.title.slice(0, 200),
      elementCount: parsed.document.elementCount,
      elements: [...contents.counts].sort((a, b) => b[1] - a[1]),
      drawable: drawable
        ? withSize(source, root, width, height, viewBox ?? `0 0 ${width} ${height}`)
        : null,
    },
  };
}
