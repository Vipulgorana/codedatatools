import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { parseJsonAst, type JsonAstNode } from '../json-shared/ast';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { utf8ByteLength } from '../../workspace/utf8';

export type XmlIndent = '2' | '4' | 'compact';

export interface JsonToXmlOptions {
  indent?: XmlIndent;
  /** Name of the outer element. Empty means `root`. */
  rootName?: string;
  /** Name of the elements of a list. Empty means `item`. */
  itemName?: string;
  includeDeclaration?: boolean;
  useAttributePrefix?: boolean;
}

export const XML_MAX_DEPTH = 2_500;
export const XML_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

export const JSON_TO_XML_ERROR_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  'XML_UNSUPPORTED_CHARACTER',
  'OUTPUT_TOO_LARGE',
] as const;

export const JSON_TO_XML_WARNING_CODES = [
  ...JSON_WARNING_CODES,
  'XML_KEY_SANITIZED',
  'XML_NAME_CHANGED',
] as const;

const XML_NAME_START_RE =
  /^[A-Za-z_\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]$/;
const XML_NAME_CHAR_RE =
  /^[A-Za-z0-9._\-\u00B7\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u037D\u037F-\u1FFF\u200C-\u200D\u203F-\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]$/;

function findInvalidXml10Offset(s: string): number {
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdfff) {
      const low = s.charCodeAt(i + 1);
      if (code <= 0xdbff && low >= 0xdc00 && low <= 0xdfff) {
        i++;
        continue;
      }
      return i;
    }
    if (
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code <= 0xd7ff) ||
      (code >= 0xe000 && code <= 0xfffd)
    ) {
      continue;
    }
    return i;
  }
  return -1;
}

function escapeXmlText(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function sanitizeXmlName(rawKey: string): { name: string; changed: boolean } {
  if (rawKey.length === 0) return { name: 'item', changed: true };
  let out = '';
  let changed = false;
  for (let i = 0; i < rawKey.length; i++) {
    const ch = rawKey.charAt(i);
    if (i === 0) {
      if (XML_NAME_START_RE.test(ch)) {
        out += ch;
      } else if (XML_NAME_CHAR_RE.test(ch)) {
        out += '_' + ch;
        changed = true;
      } else {
        out += '_';
        changed = true;
      }
    } else if (XML_NAME_CHAR_RE.test(ch)) {
      out += ch;
    } else {
      out += '_';
      changed = true;
    }
  }
  if (/^xml/i.test(out)) {
    out = '_' + out;
    changed = true;
  }
  return { name: out, changed };
}

/**
 * Serializes a lossless JSON AST to well-formed XML 1.0 using documented conventions:
 * one wrapper element (`<root>` by default), one element per array item (`<item>` by default), raw numeric text,
 * explicit `<tag />` for `null` / `""`, optional `@attr` attribute mapping, duplicate keys preserved as
 * sibling elements, invalid XML names deterministically sanitized with a warning, and strict
 * rejection of XML 1.0 forbidden control/non-character/unpaired-surrogate code points.
 */
export const engine: Engine<JsonToXmlOptions | undefined> = (input, options, ctx) => {
  const opts = options ?? {};
  const indentMode: XmlIndent = opts.indent ?? '2';
  const indentUnit = indentMode === '4' ? '    ' : indentMode === '2' ? '  ' : '';
  const pretty = indentMode !== 'compact';
  const changedNames: string[] = [];
  const elementName = (wanted: string | undefined, fallback: string): string => {
    const trimmed = wanted?.trim() || fallback;
    const { name, changed } = sanitizeXmlName(trimmed);
    if (changed) changedNames.push(`"${trimmed}" is written as <${name}>`);
    return name;
  };
  const rootName = elementName(opts.rootName, 'root');
  const itemName = elementName(opts.itemName, 'item');
  const includeDeclaration = opts.includeDeclaration !== false;
  const useAttributePrefix = opts.useAttributePrefix === true;

  const parsed = parseJsonAst(input, { maxDepth: XML_MAX_DEPTH }, ctx);
  if (!parsed.ok) return parsed;

  const chunks: string[] = [];
  let bytes = 0;
  let sanitizedOffset = -1;

  const emit = (text: string): boolean => {
    const len = utf8ByteLength(text);
    if (bytes + len > XML_MAX_OUTPUT_BYTES) return false;
    bytes += len;
    chunks.push(text);
    return true;
  };

  const fail = (code: string, message: string, offset: number): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, ...textLocation(input, offset) }],
  });

  if (
    includeDeclaration &&
    !emit('<?xml version="1.0" encoding="UTF-8"?>' + (pretty ? '\n' : ''))
  ) {
    return fail(
      'OUTPUT_TOO_LARGE',
      `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
      0,
    );
  }

  type Task =
    | { kind: 'open'; tag: string; node: JsonAstNode; depth: number; keyOffset: number }
    | { kind: 'close'; tag: string; depth: number };

  const stack: Task[] = [
    { kind: 'open', tag: rootName, node: parsed.root, depth: 0, keyOffset: 0 },
  ];

  const checkXmlString = (s: string, offset: number): EngineResult | null => {
    const badAt = findInvalidXml10Offset(s);
    if (badAt < 0) return null;
    const code = s.charCodeAt(badAt);
    return fail(
      'XML_UNSUPPORTED_CHARACTER',
      `XML does not allow the character U+${code.toString(16).toUpperCase().padStart(4, '0')}, not even as an escape.`,
      offset,
    );
  };

  while (stack.length > 0) {
    const task = stack.pop();
    if (!task) break;

    if (task.kind === 'close') {
      const pad = pretty ? '\n' + indentUnit.repeat(task.depth) : '';
      if (!emit(`${pad}</${task.tag}>`)) {
        return fail(
          'OUTPUT_TOO_LARGE',
          `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
          0,
        );
      }
      continue;
    }

    const { tag, node, depth } = task;
    const pad = pretty && depth > 0 ? '\n' + indentUnit.repeat(depth) : '';

    if (node.kind === 'null') {
      if (!emit(`${pad}<${tag} />`)) {
        return fail(
          'OUTPUT_TOO_LARGE',
          `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
          node.offset,
        );
      }
      continue;
    }

    if (node.kind === 'string') {
      const err = checkXmlString(node.value, node.offset);
      if (err) return err;
      const line =
        node.value.length === 0
          ? `${pad}<${tag} />`
          : `${pad}<${tag}>${escapeXmlText(node.value)}</${tag}>`;
      if (!emit(line)) {
        return fail(
          'OUTPUT_TOO_LARGE',
          `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
          node.offset,
        );
      }
      continue;
    }

    if (node.kind === 'number' || node.kind === 'boolean') {
      if (!emit(`${pad}<${tag}>${node.raw}</${tag}>`)) {
        return fail(
          'OUTPUT_TOO_LARGE',
          `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
          node.offset,
        );
      }
      continue;
    }

    if (node.kind === 'array') {
      if (node.items.length === 0) {
        if (!emit(`${pad}<${tag} />`)) {
          return fail(
            'OUTPUT_TOO_LARGE',
            `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
            node.offset,
          );
        }
        continue;
      }
      if (!emit(`${pad}<${tag}>`)) {
        return fail(
          'OUTPUT_TOO_LARGE',
          `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
          node.offset,
        );
      }
      stack.push({ kind: 'close', tag, depth });
      for (let i = node.items.length - 1; i >= 0; i--) {
        const item = node.items[i];
        if (!item) continue;
        stack.push({
          kind: 'open',
          tag: itemName,
          node: item,
          depth: depth + 1,
          keyOffset: item.offset,
        });
      }
      continue;
    }

    // object
    const attrs: string[] = [];
    const seenAttrNames = new Set<string>();
    const children: { tag: string; value: JsonAstNode; offset: number }[] = [];
    let textNode: JsonAstNode | undefined;

    for (const m of node.members) {
      const keyErr = checkXmlString(m.key, m.offset);
      if (keyErr) return keyErr;

      if (
        useAttributePrefix &&
        m.key.startsWith('@') &&
        m.key.length > 1 &&
        (m.value.kind === 'string' ||
          m.value.kind === 'number' ||
          m.value.kind === 'boolean' ||
          m.value.kind === 'null')
      ) {
        const sanitized = sanitizeXmlName(m.key.slice(1));
        if (!seenAttrNames.has(sanitized.name)) {
          seenAttrNames.add(sanitized.name);
          if (sanitized.changed && sanitizedOffset < 0) sanitizedOffset = m.offset;
          const attrRaw =
            m.value.kind === 'string' ? m.value.value : m.value.kind === 'null' ? '' : m.value.raw;
          const attrErr = checkXmlString(attrRaw, m.value.offset);
          if (attrErr) return attrErr;
          attrs.push(` ${sanitized.name}="${escapeXmlText(attrRaw)}"`);
          continue;
        }
      }

      if (
        useAttributePrefix &&
        m.key === '#text' &&
        textNode === undefined &&
        (m.value.kind === 'string' || m.value.kind === 'number' || m.value.kind === 'boolean')
      ) {
        textNode = m.value;
        continue;
      }

      const sanitized = sanitizeXmlName(m.key);
      if (sanitized.changed && sanitizedOffset < 0) sanitizedOffset = m.offset;
      children.push({ tag: sanitized.name, value: m.value, offset: m.offset });
    }

    const attrStr = attrs.join('');
    if (children.length === 0 && textNode === undefined) {
      if (!emit(`${pad}<${tag}${attrStr} />`)) {
        return fail(
          'OUTPUT_TOO_LARGE',
          `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
          node.offset,
        );
      }
      continue;
    }

    if (children.length === 0 && textNode !== undefined) {
      let bodyText = '';
      if (textNode.kind === 'string') {
        const err = checkXmlString(textNode.value, textNode.offset);
        if (err) return err;
        bodyText = escapeXmlText(textNode.value);
      } else if (textNode.kind === 'number' || textNode.kind === 'boolean') {
        bodyText = textNode.raw;
      }
      if (!emit(`${pad}<${tag}${attrStr}>${bodyText}</${tag}>`)) {
        return fail(
          'OUTPUT_TOO_LARGE',
          `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
          node.offset,
        );
      }
      continue;
    }

    if (!emit(`${pad}<${tag}${attrStr}>`)) {
      return fail(
        'OUTPUT_TOO_LARGE',
        `The XML would be larger than ${formatBytes(XML_MAX_OUTPUT_BYTES)}.`,
        node.offset,
      );
    }
    stack.push({ kind: 'close', tag, depth });
    if (textNode !== undefined) {
      children.unshift({ tag: 'text', value: textNode, offset: textNode.offset });
    }
    for (let i = children.length - 1; i >= 0; i--) {
      const child = children[i];
      if (!child) continue;
      stack.push({
        kind: 'open',
        tag: child.tag,
        node: child.value,
        depth: depth + 1,
        keyOffset: child.offset,
      });
    }
  }

  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  if (sanitizedOffset >= 0) {
    diagnostics.push({
      severity: 'info',
      code: 'XML_KEY_SANITIZED',
      message:
        'Some keys have characters that an XML name cannot have. Each was replaced with an underscore.',
      ...textLocation(input, sanitizedOffset),
    });
  }

  if (changedNames.length > 0) {
    diagnostics.push({
      severity: 'info',
      code: 'XML_NAME_CHANGED',
      message: `A name you chose is not a valid XML name: ${changedNames.join(', and ')}.`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  return { ok: true, output: chunks.join(''), diagnostics };
};
