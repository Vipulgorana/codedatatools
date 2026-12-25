import type { Diagnostic, EngineContext } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';

export const XML_HARD_BYTES = 10 * 1024 * 1024;
export const XML_SOFT_BYTES = 512 * 1024;
export const XML_WORKER_THRESHOLD_BYTES = 128 * 1024;
export const XML_TIMEOUT_MS = 30_000;
export const XML_MAX_DEPTH = 2_500;
export const XML_MAX_NODES = 500_000;
export const XML_MAX_ATTRIBUTES = 10_000;
export const XML_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

export const XML_ERROR_CODES = [
  'XML_EMPTY_INPUT',
  'XML_INVALID_DECLARATION',
  'XML_INVALID_COMMENT',
  'XML_INVALID_PI',
  'XML_DTD_UNSUPPORTED',
  'XML_UNCLOSED_CDATA',
  'XML_INVALID_CDATA_END',
  'XML_INVALID_NAME',
  'XML_INVALID_ATTRIBUTE',
  'XML_DUPLICATE_ATTRIBUTE',
  'XML_UNBOUND_NAMESPACE',
  'XML_UNKNOWN_ENTITY',
  'XML_INVALID_ENTITY_REF',
  'XML_INVALID_CHARACTER',
  'XML_TAG_MISMATCH',
  'XML_UNCLOSED_TAG',
  'XML_MULTIPLE_ROOTS',
  'XML_MISSING_ROOT',
  'XML_UNEXPECTED_CONTENT',
  'XML_UNEXPECTED_EOF',
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_DEEP',
  'INPUT_TOO_COMPLEX',
] as const;

/** Where a construct stands in the source, after a leading BOM is removed: `[start, end)`. */
export interface XmlSpan {
  start: number;
  end: number;
}

export interface XmlAttribute extends XmlSpan {
  name: string;
  quote: '"' | "'";
  rawValue: string;
  value: string;
}

export interface XmlTextNode extends XmlSpan {
  kind: 'text';
  raw: string;
  value: string;
}

export interface XmlCdataNode extends XmlSpan {
  kind: 'cdata';
  raw: string;
}

export interface XmlCommentNode extends XmlSpan {
  kind: 'comment';
  raw: string;
}

export interface XmlPiNode extends XmlSpan {
  kind: 'pi';
  target: string;
  data: string;
  raw: string;
}

export type XmlChildNode = XmlElement | XmlTextNode | XmlCdataNode | XmlCommentNode | XmlPiNode;
export type XmlMiscNode = XmlCommentNode | XmlPiNode;

export interface XmlElement extends XmlSpan {
  kind: 'element';
  name: string;
  /** Resolved namespace URI; empty when the element is in no namespace. */
  namespaceUri: string;
  attributes: XmlAttribute[];
  selfClosing: boolean;
  preserveSpace: boolean;
  children: XmlChildNode[];
}

export interface XmlDeclaration {
  raw: string;
  version: string;
  encoding?: string | undefined;
  standalone?: string | undefined;
}

export interface XmlDocument {
  declaration?: XmlDeclaration | undefined;
  prolog: XmlMiscNode[];
  root: XmlElement;
  epilog: XmlMiscNode[];
  maxDepthSeen: number;
  nodeCount: number;
  elementCount: number;
  attributeCount: number;
  hadBom: boolean;
}

export interface ParseXmlOptions {
  hardBytes?: number;
  maxDepth?: number;
  maxNodes?: number;
  maxAttributes?: number;
}

export type ParseXmlResult =
  | { ok: true; document: XmlDocument; diagnostics: Diagnostic[] }
  | { ok: false; diagnostics: Diagnostic[] };

const XML_URI = 'http://www.w3.org/XML/1998/namespace';
const XMLNS_URI = 'http://www.w3.org/2000/xmlns/';

function isXmlWhitespaceCode(c: number): boolean {
  return c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0d;
}

export function isWhitespaceOnlyXmlText(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    if (!isXmlWhitespaceCode(text.charCodeAt(i))) return false;
  }
  return true;
}

export function isValidXml10CodePoint(cp: number): boolean {
  return (
    cp === 0x09 ||
    cp === 0x0a ||
    cp === 0x0d ||
    (cp >= 0x20 && cp <= 0xd7ff) ||
    (cp >= 0xe000 && cp <= 0xfffd) ||
    (cp >= 0x10000 && cp <= 0x10ffff)
  );
}

function isNameStartCodePoint(cp: number): boolean {
  return (
    cp === 0x3a ||
    cp === 0x5f ||
    (cp >= 0x41 && cp <= 0x5a) ||
    (cp >= 0x61 && cp <= 0x7a) ||
    (cp >= 0xc0 && cp <= 0xd6) ||
    (cp >= 0xd8 && cp <= 0xf6) ||
    (cp >= 0xf8 && cp <= 0x2ff) ||
    (cp >= 0x370 && cp <= 0x37d) ||
    (cp >= 0x37f && cp <= 0x1fff) ||
    (cp >= 0x200c && cp <= 0x200d) ||
    (cp >= 0x2070 && cp <= 0x218f) ||
    (cp >= 0x2c00 && cp <= 0x2fef) ||
    (cp >= 0x3001 && cp <= 0xd7ff) ||
    (cp >= 0xf900 && cp <= 0xfdcf) ||
    (cp >= 0xfdf0 && cp <= 0xfffd) ||
    (cp >= 0x10000 && cp <= 0xeffff)
  );
}

function isNameCharCodePoint(cp: number): boolean {
  return (
    isNameStartCodePoint(cp) ||
    cp === 0x2d ||
    cp === 0x2e ||
    (cp >= 0x30 && cp <= 0x39) ||
    cp === 0xb7 ||
    (cp >= 0x0300 && cp <= 0x036f) ||
    (cp >= 0x203f && cp <= 0x2040)
  );
}

function isValidQName(name: string): boolean {
  if (name.length === 0) return false;
  let colonCount = 0;
  let colonPos = -1;
  let first = true;
  for (let i = 0; i < name.length;) {
    const cp = name.codePointAt(i) ?? -1;
    const step = cp > 0xffff ? 2 : 1;
    if (first) {
      if (!isNameStartCodePoint(cp) || cp === 0x3a) return false;
      first = false;
    } else if (cp === 0x3a) {
      colonCount++;
      colonPos = i;
      if (colonCount > 1) return false;
    } else if (!isNameCharCodePoint(cp)) {
      return false;
    }
    i += step;
  }
  if (colonCount === 1) {
    if (colonPos === 0 || colonPos === name.length - 1) return false;
    const afterColon = name.codePointAt(colonPos + 1) ?? -1;
    if (!isNameStartCodePoint(afterColon) || afterColon === 0x3a) return false;
  }
  return true;
}

function validateXmlCharsAndResolveEntities(
  raw: string,
  src: string,
  baseOffset: number,
  options: { decodeEntities: boolean },
): { ok: true; value: string } | { ok: false; diagnostic: Diagnostic } {
  const errAt = (rel: number, code: string, message: string): Diagnostic => {
    const loc = textLocation(src, baseOffset + rel);
    return { severity: 'error', code, message, ...loc };
  };

  let out = '';
  for (let i = 0; i < raw.length;) {
    const code = raw.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdfff) {
      const low = raw.charCodeAt(i + 1);
      if (code <= 0xdbff && low >= 0xdc00 && low <= 0xdfff) {
        const cp = ((code - 0xd800) << 10) + (low - 0xdc00) + 0x10000;
        if (!isValidXml10CodePoint(cp)) {
          return {
            ok: false,
            diagnostic: errAt(i, 'XML_INVALID_CHARACTER', 'XML does not allow this character.'),
          };
        }
        out += raw.slice(i, i + 2);
        i += 2;
        continue;
      }
      return {
        ok: false,
        diagnostic: errAt(
          i,
          'INPUT_INVALID_UNICODE',
          'The text contains half of a character (an unpaired surrogate).',
        ),
      };
    }
    if (!isValidXml10CodePoint(code)) {
      return {
        ok: false,
        diagnostic: errAt(
          i,
          'XML_INVALID_CHARACTER',
          `XML does not allow the character U+${code.toString(16).toUpperCase().padStart(4, '0')}.`,
        ),
      };
    }
    if (options.decodeEntities && code === 0x26 /* & */) {
      const semi = raw.indexOf(';', i + 1);
      if (semi === -1) {
        return {
          ok: false,
          diagnostic: errAt(
            i,
            'XML_INVALID_ENTITY_REF',
            'This & starts an entity that has no ; at the end. For a plain & write &amp;.',
          ),
        };
      }
      const ref = raw.slice(i + 1, semi);
      if (ref === 'amp') out += '&';
      else if (ref === 'lt') out += '<';
      else if (ref === 'gt') out += '>';
      else if (ref === 'quot') out += '"';
      else if (ref === 'apos') out += "'";
      else if (ref.startsWith('#x')) {
        const hex = ref.slice(2);
        if (!/^[0-9A-Fa-f]+$/.test(hex)) {
          return {
            ok: false,
            diagnostic: errAt(
              i,
              'XML_INVALID_ENTITY_REF',
              `"&${ref};" has no hex number after the x.`,
            ),
          };
        }
        const cp = Number.parseInt(hex, 16);
        if (!Number.isSafeInteger(cp) || !isValidXml10CodePoint(cp)) {
          return {
            ok: false,
            diagnostic: errAt(
              i,
              'XML_INVALID_ENTITY_REF',
              `"&${ref};" stands for a character that XML does not allow.`,
            ),
          };
        }
        out += String.fromCodePoint(cp);
      } else if (ref.startsWith('#')) {
        const dec = ref.slice(1);
        if (!/^[0-9]+$/.test(dec)) {
          return {
            ok: false,
            diagnostic: errAt(i, 'XML_INVALID_ENTITY_REF', `"&${ref};" has no number after the #.`),
          };
        }
        const cp = Number.parseInt(dec, 10);
        if (!Number.isSafeInteger(cp) || !isValidXml10CodePoint(cp)) {
          return {
            ok: false,
            diagnostic: errAt(
              i,
              'XML_INVALID_ENTITY_REF',
              `"&${ref};" stands for a character that XML does not allow.`,
            ),
          };
        }
        out += String.fromCodePoint(cp);
      } else {
        return {
          ok: false,
          diagnostic: errAt(
            i,
            'XML_UNKNOWN_ENTITY',
            `XML does not know the entity "&${ref};". It has only &amp;, &lt;, &gt;, &quot; and &apos;. Write other characters directly or as a number.`,
          ),
        };
      }
      i = semi + 1;
      continue;
    }
    out += raw[i] ?? '';
    i++;
  }
  return { ok: true, value: out };
}

/**
 * Attribute value as an XML application receives it: literal tabs and line breaks become spaces
 * (XML 1.0 §3.3.3), while references such as `&#10;` keep their character. Expects a value that
 * `parseXmlDocument` accepted.
 */
export function normalizedAttributeValue(attr: XmlAttribute): string {
  if (!/[\t\r\n]/.test(attr.rawValue)) return attr.value;
  const raw = attr.rawValue.replace(/\r\n|[\t\r\n]/g, ' ');
  const decoded = validateXmlCharsAndResolveEntities(raw, raw, 0, { decodeEntities: true });
  return decoded.ok ? decoded.value : attr.value;
}

interface StackFrame {
  element: XmlElement;
  namespaces: Map<string, string>;
  preserveSpace: boolean;
}

/**
 * Iterative XML 1.0 (Fifth Edition) + Namespaces in XML 1.0 well-formedness parser.
 * Disables DOCTYPE and external entity resolution for local security (SECURITY.md §3).
 */
export function parseXmlDocument(
  rawInput: string,
  options: ParseXmlOptions = {},
  ctx?: EngineContext,
): ParseXmlResult {
  const hardBytes = options.hardBytes ?? XML_HARD_BYTES;
  const maxDepth = options.maxDepth ?? XML_MAX_DEPTH;
  const maxNodes = options.maxNodes ?? XML_MAX_NODES;
  const maxAttributes = options.maxAttributes ?? XML_MAX_ATTRIBUTES;

  const diagnostics: Diagnostic[] = [];
  let hadBom = false;
  let src = rawInput;
  if (src.startsWith('\uFEFF')) {
    hadBom = true;
    src = src.slice(1);
    diagnostics.push({
      severity: 'info',
      code: 'INPUT_BOM_STRIPPED',
      message: 'A byte order mark at the start was removed.',
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  const bytes = utf8ByteLength(src);
  if (bytes > hardBytes) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `The input is larger than the ${formatBytes(hardBytes)} limit.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  if (src.trim().length === 0) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'XML_EMPTY_INPUT',
          message: 'There is no XML here.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const fail = (offset: number, code: string, message: string): ParseXmlResult => ({
    ok: false,
    diagnostics: [
      ...diagnostics.filter((d) => d.severity !== 'error'),
      { severity: 'error', code, message, ...textLocation(src, offset) },
    ],
  });

  const len = src.length;
  let i = 0;
  let declaration: XmlDeclaration | undefined;
  const prolog: XmlMiscNode[] = [];
  const epilog: XmlMiscNode[] = [];
  let root: XmlElement | null = null;
  const stack: StackFrame[] = [];
  let maxDepthSeen = 0;
  let nodeCount = 0;
  let elementCount = 0;
  let attributeCount = 0;
  let nextProgress = 131_072;

  const bumpNodes = (at: number): ParseXmlResult | null => {
    nodeCount++;
    if (nodeCount > maxNodes) {
      return fail(
        at,
        'INPUT_TOO_COMPLEX',
        `The document has more than ${maxNodes.toLocaleString('en-US')} elements, texts and comments, which is too much for one run.`,
      );
    }
    return null;
  };

  const skipWs = () => {
    while (i < len && isXmlWhitespaceCode(src.charCodeAt(i))) i++;
  };

  const readNameAtCurrent = (): string => {
    const start = i;
    while (i < len) {
      const cp = src.codePointAt(i) ?? 0;
      if (!isNameCharCodePoint(cp)) break;
      i += cp > 0xffff ? 2 : 1;
    }
    return src.slice(start, i);
  };

  const parseXmlDeclaration = (declStart: number): ParseXmlResult | null => {
    const closeIdx = src.indexOf('?>', declStart + 5);
    if (closeIdx === -1) {
      return fail(declStart, 'XML_INVALID_DECLARATION', 'The XML declaration has no closing ?>.');
    }
    const raw = src.slice(declStart, closeIdx + 2);
    const body = src.slice(declStart + 5, closeIdx);
    const checked = validateXmlCharsAndResolveEntities(body, src, declStart + 5, {
      decodeEntities: false,
    });
    if (!checked.ok) return { ok: false, diagnostics: [checked.diagnostic] };

    const declMatch =
      /^\s+version\s*=\s*(?:"(1\.[01])"|'(1\.[01])')(?:\s+encoding\s*=\s*(?:"([A-Za-z][A-Za-z0-9._-]*)"|'([A-Za-z][A-Za-z0-9._-]*)'))?(?:\s+standalone\s*=\s*(?:"(yes|no)"|'(yes|no)'))?\s*$/.exec(
        body,
      );
    if (!declMatch) {
      return fail(
        declStart,
        'XML_INVALID_DECLARATION',
        'The XML declaration is not written correctly. The usual form is <?xml version="1.0" encoding="UTF-8"?>.',
      );
    }
    const version = declMatch[1] ?? declMatch[2] ?? '1.0';
    const encoding = declMatch[3] ?? declMatch[4];
    const standalone = declMatch[5] ?? declMatch[6];
    declaration = { raw, version, encoding, standalone };
    i = closeIdx + 2;
    return null;
  };

  while (i < len) {
    if (ctx && i >= nextProgress) {
      ctx.progress(i, len);
      nextProgress = i + 131_072;
    }

    const lt = src.indexOf('<', i);
    if (lt === -1) {
      const trailing = src.slice(i);
      const v = validateXmlCharsAndResolveEntities(trailing, src, i, { decodeEntities: true });
      if (!v.ok) return { ok: false, diagnostics: [v.diagnostic] };
      if (stack.length > 0) {
        const unclosed = stack[stack.length - 1];
        return fail(
          len,
          'XML_UNCLOSED_TAG',
          `The document ends while <${unclosed?.element.name ?? ''}> is still open.`,
        );
      }
      if (!isWhitespaceOnlyXmlText(trailing)) {
        return fail(i, 'XML_UNEXPECTED_CONTENT', 'There is text outside the root element.');
      }
      break;
    }

    if (lt > i) {
      const textStart = i;
      const rawText = src.slice(i, lt);
      const cdataEndPos = rawText.indexOf(']]>');
      if (cdataEndPos !== -1) {
        return fail(
          textStart + cdataEndPos,
          'XML_INVALID_CDATA_END',
          'Text cannot contain ]]>. Write ]]&gt; instead.',
        );
      }
      const resText = validateXmlCharsAndResolveEntities(rawText, src, textStart, {
        decodeEntities: true,
      });
      if (!resText.ok) return { ok: false, diagnostics: [resText.diagnostic] };

      const top = stack[stack.length - 1];
      if (!top) {
        if (!isWhitespaceOnlyXmlText(rawText)) {
          return fail(
            textStart,
            'XML_UNEXPECTED_CONTENT',
            'There is text outside the root element.',
          );
        }
      } else {
        const err = bumpNodes(textStart);
        if (err) return err;
        top.element.children.push({
          kind: 'text',
          raw: rawText,
          value: resText.value,
          start: textStart,
          end: lt,
        });
      }
      i = lt;
    }

    // Now src[i] === '<'
    if (src.startsWith('<!--', i)) {
      const start = i;
      const end = src.indexOf('-->', start + 4);
      if (end === -1) {
        return fail(start, 'XML_INVALID_COMMENT', 'This comment has no closing -->.');
      }
      const inner = src.slice(start + 4, end);
      const invalidHyphen = inner.indexOf('--');
      if (invalidHyphen !== -1) {
        return fail(
          start + 4 + invalidHyphen,
          'XML_INVALID_COMMENT',
          'A comment cannot contain two hyphens in a row.',
        );
      }
      if (inner.endsWith('-')) {
        return fail(end - 1, 'XML_INVALID_COMMENT', 'A comment cannot end with --->');
      }
      const checked = validateXmlCharsAndResolveEntities(inner, src, start + 4, {
        decodeEntities: false,
      });
      if (!checked.ok) return { ok: false, diagnostics: [checked.diagnostic] };
      const err = bumpNodes(start);
      if (err) return err;
      const commentNode: XmlCommentNode = {
        kind: 'comment',
        raw: src.slice(start, end + 3),
        start,
        end: end + 3,
      };
      const top = stack[stack.length - 1];
      if (top) top.element.children.push(commentNode);
      else if (root === null) prolog.push(commentNode);
      else epilog.push(commentNode);
      i = end + 3;
      continue;
    }

    if (src.startsWith('<![CDATA[', i)) {
      const start = i;
      if (stack.length === 0) {
        return fail(
          start,
          'XML_UNEXPECTED_CONTENT',
          'A CDATA section can only stand inside an element.',
        );
      }
      const end = src.indexOf(']]>', start + 9);
      if (end === -1) {
        return fail(start, 'XML_UNCLOSED_CDATA', 'This CDATA section has no closing ]]>.');
      }
      const inner = src.slice(start + 9, end);
      const checked = validateXmlCharsAndResolveEntities(inner, src, start + 9, {
        decodeEntities: false,
      });
      if (!checked.ok) return { ok: false, diagnostics: [checked.diagnostic] };
      const err = bumpNodes(start);
      if (err) return err;
      stack[stack.length - 1]?.element.children.push({
        kind: 'cdata',
        raw: src.slice(start, end + 3),
        start,
        end: end + 3,
      });
      i = end + 3;
      continue;
    }

    if (src.startsWith('<!', i)) {
      return fail(
        i,
        'XML_DTD_UNSUPPORTED',
        'This tool does not read DOCTYPE declarations, because they can load other files. Remove it and try again.',
      );
    }

    if (src.startsWith('<?', i)) {
      const start = i;
      if (
        start === 0 &&
        root === null &&
        prolog.length === 0 &&
        src.startsWith('<?xml', start) &&
        isXmlWhitespaceCode(src.charCodeAt(start + 5))
      ) {
        const declErr = parseXmlDeclaration(start);
        if (declErr) return declErr;
        continue;
      }
      i += 2;
      const targetStart = i;
      const target = readNameAtCurrent();
      if (!target || target.includes(':') || !isValidQName(target)) {
        return fail(targetStart, 'XML_INVALID_PI', 'A name must follow <?.');
      }
      if (target.toLowerCase() === 'xml') {
        if (start > 0 || declaration !== undefined || prolog.length > 0 || root !== null) {
          return fail(
            start,
            'XML_INVALID_DECLARATION',
            'The XML declaration must be the very first thing in the document, without a space or line break before it.',
          );
        }
        const declErr = parseXmlDeclaration(start);
        if (declErr) return declErr;
        continue;
      }
      if (i < len && !isXmlWhitespaceCode(src.charCodeAt(i)) && !src.startsWith('?>', i)) {
        return fail(i, 'XML_INVALID_PI', 'A space or ?> must follow this name.');
      }
      const closeIdx = src.indexOf('?>', i);
      if (closeIdx === -1) {
        return fail(start, 'XML_INVALID_PI', `<?${target} has no closing ?>.`);
      }
      const rawData = src.slice(i, closeIdx);
      const checked = validateXmlCharsAndResolveEntities(rawData, src, i, {
        decodeEntities: false,
      });
      if (!checked.ok) return { ok: false, diagnostics: [checked.diagnostic] };
      const err = bumpNodes(start);
      if (err) return err;
      const piNode: XmlPiNode = {
        kind: 'pi',
        target,
        data: rawData.trimStart(),
        raw: src.slice(start, closeIdx + 2),
        start,
        end: closeIdx + 2,
      };
      const top = stack[stack.length - 1];
      if (top) top.element.children.push(piNode);
      else if (root === null) prolog.push(piNode);
      else epilog.push(piNode);
      i = closeIdx + 2;
      continue;
    }

    if (src.startsWith('</', i)) {
      const start = i;
      i += 2;
      const nameStart = i;
      const closeName = readNameAtCurrent();
      if (!isValidQName(closeName)) {
        return fail(
          nameStart,
          'XML_INVALID_NAME',
          `"${closeName || '?'}" is not a name that a closing tag can have.`,
        );
      }
      skipWs();
      if (i >= len || src[i] !== '>') {
        return fail(i, 'XML_INVALID_NAME', `The > of </${closeName}> is missing.`);
      }
      i++;
      const top = stack.pop();
      if (!top) {
        return fail(
          start,
          'XML_TAG_MISMATCH',
          `Nothing is open where this </${closeName}> stands.`,
        );
      }
      if (top.element.name !== closeName) {
        return fail(
          start,
          'XML_TAG_MISMATCH',
          `This is </${closeName}>, but <${top.element.name}> is the element that is open.`,
        );
      }
      top.element.end = i;
      continue;
    }

    // Opening tag: '<' Name (S Attribute)* S? '/'? '>'
    const tagStart = i;
    i++;
    const nameStart = i;
    const tagName = readNameAtCurrent();
    if (!isValidQName(tagName)) {
      return fail(
        nameStart,
        'XML_INVALID_NAME',
        `"${tagName || src.slice(nameStart, nameStart + 12)}" is not a valid element name. For a plain < write &lt;.`,
      );
    }
    if (stack.length === 0 && root !== null) {
      return fail(
        tagStart,
        'XML_MULTIPLE_ROOTS',
        `<${tagName}> is a second root element. XML allows one, so put both inside another element.`,
      );
    }

    const parentFrame = stack[stack.length - 1];
    const inheritedNs = parentFrame ? new Map(parentFrame.namespaces) : new Map<string, string>();
    let preserveSpace = parentFrame ? parentFrame.preserveSpace : false;

    const attributes: XmlAttribute[] = [];
    const seenAttrNames = new Set<string>();
    let selfClosing = false;

    while (i < len) {
      const hadWs = i < len && isXmlWhitespaceCode(src.charCodeAt(i));
      skipWs();
      if (i >= len) {
        return fail(
          tagStart,
          'XML_UNEXPECTED_EOF',
          `The document ends inside the <${tagName}> tag.`,
        );
      }
      if (src.startsWith('/>', i)) {
        selfClosing = true;
        i += 2;
        break;
      }
      if (src[i] === '>') {
        i++;
        break;
      }
      if (attributes.length > 0 && !hadWs) {
        return fail(i, 'XML_INVALID_ATTRIBUTE', 'A space is missing before this attribute.');
      }
      const attrNameStart = i;
      const attrName = readNameAtCurrent();
      if (!isValidQName(attrName)) {
        return fail(
          attrNameStart,
          'XML_INVALID_NAME',
          `"${attrName || '?'}" is not a valid attribute name.`,
        );
      }
      if (seenAttrNames.has(attrName)) {
        return fail(
          attrNameStart,
          'XML_DUPLICATE_ATTRIBUTE',
          `<${tagName}> has the attribute "${attrName}" twice.`,
        );
      }
      seenAttrNames.add(attrName);
      if (attributes.length >= maxAttributes) {
        return fail(
          attrNameStart,
          'INPUT_TOO_COMPLEX',
          `<${tagName}> has more than ${maxAttributes.toLocaleString('en-US')} attributes.`,
        );
      }

      skipWs();
      if (i >= len || src[i] !== '=') {
        return fail(
          i,
          'XML_INVALID_ATTRIBUTE',
          `The attribute "${attrName}" has no value. XML needs one, as in ${attrName}="...".`,
        );
      }
      i++;
      skipWs();
      const q = src[i];
      if (q !== '"' && q !== "'") {
        return fail(
          i,
          'XML_INVALID_ATTRIBUTE',
          `The value of "${attrName}" needs quotes around it.`,
        );
      }
      i++;
      const valStart = i;
      let valEnd = -1;
      for (let scan = valStart; scan < len; scan++) {
        const ch = src[scan];
        if (ch === q) {
          valEnd = scan;
          break;
        }
        if (ch === '<') {
          return fail(
            scan,
            'XML_INVALID_ATTRIBUTE',
            `The value of "${attrName}" contains a <. Write &lt; instead.`,
          );
        }
      }
      if (valEnd === -1) {
        return fail(
          valStart - 1,
          'XML_INVALID_ATTRIBUTE',
          `The value of "${attrName}" has no closing quote.`,
        );
      }
      const rawVal = src.slice(valStart, valEnd);
      const valRes = validateXmlCharsAndResolveEntities(rawVal, src, valStart, {
        decodeEntities: true,
      });
      if (!valRes.ok) return { ok: false, diagnostics: [valRes.diagnostic] };
      i = valEnd + 1;

      if (attrName === 'xmlns') {
        if (valRes.value === XML_URI || valRes.value === XMLNS_URI) {
          return fail(
            valStart,
            'XML_UNBOUND_NAMESPACE',
            `This namespace is reserved for XML itself and cannot be the default one.`,
          );
        }
        inheritedNs.set('', valRes.value);
      } else if (attrName.startsWith('xmlns:')) {
        const prefix = attrName.slice(6);
        if (prefix === 'xmlns') {
          return fail(
            attrNameStart,
            'XML_UNBOUND_NAMESPACE',
            'The prefix "xmlns" is reserved and cannot be declared.',
          );
        }
        if (valRes.value.length === 0) {
          return fail(
            valStart,
            'XML_UNBOUND_NAMESPACE',
            `"xmlns:${prefix}" is empty. A prefix needs a namespace.`,
          );
        }
        if (prefix === 'xml' && valRes.value !== XML_URI) {
          return fail(
            valStart,
            'XML_UNBOUND_NAMESPACE',
            'The prefix "xml" always means http://www.w3.org/XML/1998/namespace.',
          );
        }
        if (prefix !== 'xml' && (valRes.value === XML_URI || valRes.value === XMLNS_URI)) {
          return fail(
            valStart,
            'XML_UNBOUND_NAMESPACE',
            `The prefix "${prefix}" cannot stand for a namespace that is reserved for XML itself.`,
          );
        }
        inheritedNs.set(prefix, valRes.value);
      } else if (attrName === 'xml:space') {
        if (valRes.value === 'preserve') preserveSpace = true;
        else if (valRes.value === 'default') preserveSpace = false;
      }

      attributes.push({
        name: attrName,
        quote: q,
        rawValue: rawVal,
        value: valRes.value,
        start: attrNameStart,
        end: i,
      });
      attributeCount++;
    }

    // Namespace prefix resolution & duplicate expanded-name attribute check
    const elColon = tagName.indexOf(':');
    if (elColon !== -1) {
      const prefix = tagName.slice(0, elColon);
      if (prefix !== 'xml' && !inheritedNs.has(prefix)) {
        return fail(
          nameStart,
          'XML_UNBOUND_NAMESPACE',
          `The prefix "${prefix}" of <${tagName}> is not declared. Add xmlns:${prefix}="..." to it or to an element around it.`,
        );
      }
    }
    const expandedAttrs = new Set<string>();
    for (const a of attributes) {
      if (a.name === 'xmlns' || a.name.startsWith('xmlns:')) continue;
      const c = a.name.indexOf(':');
      if (c === -1) continue;
      const prefix = a.name.slice(0, c);
      const local = a.name.slice(c + 1);
      const uri = prefix === 'xml' ? XML_URI : inheritedNs.get(prefix);
      if (!uri) {
        return fail(
          tagStart,
          'XML_UNBOUND_NAMESPACE',
          `The prefix "${prefix}" of the attribute "${a.name}" is not declared. Add xmlns:${prefix}="...".`,
        );
      }
      const key = `${uri}\u0000${local}`;
      if (expandedAttrs.has(key)) {
        return fail(
          tagStart,
          'XML_DUPLICATE_ATTRIBUTE',
          `Two attributes named ${local} are in the same namespace, so they count as one attribute given twice.`,
        );
      }
      expandedAttrs.add(key);
    }

    const nodeErr = bumpNodes(tagStart);
    if (nodeErr) return nodeErr;
    elementCount++;

    const element: XmlElement = {
      kind: 'element',
      name: tagName,
      namespaceUri: tagName.startsWith('xml:')
        ? XML_URI
        : (inheritedNs.get(tagName.slice(0, Math.max(elColon, 0))) ?? ''),
      attributes,
      selfClosing,
      preserveSpace,
      children: [],
      start: tagStart,
      end: i, // moved past the closing tag when there is one
    };

    if (parentFrame) {
      parentFrame.element.children.push(element);
    } else {
      root = element;
    }

    if (!selfClosing) {
      if (stack.length + 1 > maxDepth) {
        return fail(
          tagStart,
          'INPUT_TOO_DEEP',
          `Elements are nested more than ${maxDepth.toLocaleString('en-US')} levels deep.`,
        );
      }
      stack.push({ element, namespaces: inheritedNs, preserveSpace });
      if (stack.length > maxDepthSeen) maxDepthSeen = stack.length;
    } else if (stack.length + 1 > maxDepthSeen) {
      maxDepthSeen = stack.length + 1;
    }
  }

  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    return fail(
      len,
      'XML_UNCLOSED_TAG',
      `The document ends while <${unclosed?.element.name ?? ''}> is still open.`,
    );
  }
  if (!root) {
    return fail(0, 'XML_MISSING_ROOT', 'There is no element here.');
  }

  return {
    ok: true,
    document: {
      declaration,
      prolog,
      root,
      epilog,
      maxDepthSeen,
      nodeCount,
      elementCount,
      attributeCount,
      hadBom,
    },
    diagnostics,
  };
}
