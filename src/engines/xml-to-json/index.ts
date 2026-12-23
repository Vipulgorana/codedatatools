import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import {
  isWhitespaceOnlyXmlText,
  parseXmlDocument,
  XML_ERROR_CODES,
  XML_MAX_OUTPUT_BYTES,
  type XmlElement,
} from '../xml-shared/parser';

export type XmlAttrPrefix = '@' | '_' | '';
export type XmlTextKey = '#text' | '$text' | 'text';
export type XmlArrayMode = 'repeated' | 'always';
export type XmlToJsonIndent = '2' | '4' | 'compact';

export interface XmlToJsonOptions {
  attributePrefix?: XmlAttrPrefix;
  textKey?: XmlTextKey;
  arrayMode?: XmlArrayMode;
  indent?: XmlToJsonIndent;
}

export const XML_TO_JSON_ERROR_CODES = [...XML_ERROR_CODES, 'OUTPUT_TOO_LARGE'] as const;
export const XML_TO_JSON_WARNING_CODES = [
  'INPUT_BOM_STRIPPED',
  'XML_JSON_LOSSY_CONVERSION',
  'XML_JSON_KEY_RENAMED',
] as const;

type JsonValue =
  | null
  | string
  | { kind: 'object'; entries: [string, JsonValue][] }
  | { kind: 'array'; items: JsonValue[] };

function serializeJsonValue(
  value: JsonValue,
  indentUnit: string,
  maxBytes: number,
): { ok: true; output: string } | { ok: false; diagnostic: Diagnostic } {
  const chunks: string[] = [];
  let bytes = 0;

  const push = (s: string): boolean => {
    if (s.length === 0) return true;
    bytes += utf8ByteLength(s);
    if (bytes > maxBytes) return false;
    chunks.push(s);
    return true;
  };

  type Frame = { type: 'val'; value: JsonValue; depth: number } | { type: 'str'; text: string };

  const stack: Frame[] = [{ type: 'val', value, depth: 0 }];

  while (stack.length > 0) {
    const f = stack.pop();
    if (!f) break;
    if (f.type === 'str') {
      if (!push(f.text)) {
        return {
          ok: false,
          diagnostic: {
            severity: 'error',
            code: 'OUTPUT_TOO_LARGE',
            message: `Converted JSON exceeds the ${formatBytes(maxBytes)} output limit.`,
            line: 1,
            column: 1,
            offset: 0,
          },
        };
      }
      continue;
    }

    const val = f.value;
    if (val === null) {
      if (!push('null')) {
        return {
          ok: false,
          diagnostic: {
            severity: 'error',
            code: 'OUTPUT_TOO_LARGE',
            message: `Converted JSON exceeds the ${formatBytes(maxBytes)} output limit.`,
            line: 1,
            column: 1,
            offset: 0,
          },
        };
      }
      continue;
    }
    if (typeof val === 'string') {
      if (!push(JSON.stringify(val))) {
        return {
          ok: false,
          diagnostic: {
            severity: 'error',
            code: 'OUTPUT_TOO_LARGE',
            message: `Converted JSON exceeds the ${formatBytes(maxBytes)} output limit.`,
            line: 1,
            column: 1,
            offset: 0,
          },
        };
      }
      continue;
    }
    if (val.kind === 'array') {
      if (val.items.length === 0) {
        if (!push('[]')) {
          return {
            ok: false,
            diagnostic: {
              severity: 'error',
              code: 'OUTPUT_TOO_LARGE',
              message: `Converted JSON exceeds the ${formatBytes(maxBytes)} output limit.`,
              line: 1,
              column: 1,
              offset: 0,
            },
          };
        }
        continue;
      }
      const nextDepth = f.depth + 1;
      const sep = indentUnit ? `,\n${indentUnit.repeat(nextDepth)}` : ',';
      const open = indentUnit ? `[\n${indentUnit.repeat(nextDepth)}` : '[';
      const close = indentUnit ? `\n${indentUnit.repeat(f.depth)}]` : ']';
      stack.push({ type: 'str', text: close });
      for (let i = val.items.length - 1; i >= 0; i--) {
        const item = val.items[i];
        if (item === undefined) continue;
        stack.push({ type: 'val', value: item, depth: nextDepth });
        if (i > 0) stack.push({ type: 'str', text: sep });
      }
      stack.push({ type: 'str', text: open });
      continue;
    }

    // Object (preserves exact entries, never uses __proto__ on a JS object)
    if (val.entries.length === 0) {
      if (!push('{}')) {
        return {
          ok: false,
          diagnostic: {
            severity: 'error',
            code: 'OUTPUT_TOO_LARGE',
            message: `Converted JSON exceeds the ${formatBytes(maxBytes)} output limit.`,
            line: 1,
            column: 1,
            offset: 0,
          },
        };
      }
      continue;
    }
    const nextDepth = f.depth + 1;
    const sep = indentUnit ? `,\n${indentUnit.repeat(nextDepth)}` : ',';
    const open = indentUnit ? `{\n${indentUnit.repeat(nextDepth)}` : '{';
    const close = indentUnit ? `\n${indentUnit.repeat(f.depth)}}` : '}';
    const colon = indentUnit ? ': ' : ':';
    stack.push({ type: 'str', text: close });
    for (let i = val.entries.length - 1; i >= 0; i--) {
      const entry = val.entries[i];
      if (!entry) continue;
      stack.push({ type: 'val', value: entry[1], depth: nextDepth });
      stack.push({ type: 'str', text: `${JSON.stringify(entry[0])}${colon}` });
      if (i > 0) stack.push({ type: 'str', text: sep });
    }
    stack.push({ type: 'str', text: open });
  }

  return { ok: true, output: chunks.join('') };
}

/**
 * Deterministic XML-to-JSON converter preserving text content verbatim without coercing numbers
 * or booleans, using Map-backed entries to guarantee prototype safety (`__proto__` keys stay inert).
 */
export function engine(
  input: string,
  options?: XmlToJsonOptions,
  ctx?: EngineContext,
): EngineResult {
  const parsed = parseXmlDocument(input, undefined, ctx);
  if (!parsed.ok) return parsed;

  const attrPrefix: XmlAttrPrefix =
    options?.attributePrefix === '_' || options?.attributePrefix === ''
      ? options.attributePrefix
      : '@';
  const textKey: XmlTextKey =
    options?.textKey === '$text' || options?.textKey === 'text' ? options.textKey : '#text';
  const arrayMode: XmlArrayMode = options?.arrayMode === 'always' ? 'always' : 'repeated';
  const indentUnit = options?.indent === '4' ? '    ' : options?.indent === 'compact' ? '' : '  ';

  const lossReasons = new Set<string>();
  const renamedKeys = new Set<string>();
  const doc = parsed.document;
  if (doc.prolog.length > 0 || doc.epilog.length > 0) {
    lossReasons.add('prolog/epilog comments or processing instructions');
  }

  // Iterative post-order tree conversion so nesting up to 2,500 never overflows the JS stack.
  const converted = new Map<XmlElement, JsonValue>();
  interface WorkItem {
    el: XmlElement;
    visited: boolean;
  }
  const workStack: WorkItem[] = [{ el: doc.root, visited: false }];

  while (workStack.length > 0) {
    const item = workStack.pop();
    if (!item) break;
    const { el, visited } = item;
    if (!visited) {
      workStack.push({ el, visited: true });
      for (let i = el.children.length - 1; i >= 0; i--) {
        const ch = el.children[i];
        if (ch?.kind === 'element') {
          workStack.push({ el: ch, visited: false });
        }
      }
      continue;
    }

    const childElements: XmlElement[] = [];
    const textParts: string[] = [];
    for (const ch of el.children) {
      if (ch.kind === 'element') {
        childElements.push(ch);
      } else if (ch.kind === 'cdata') {
        lossReasons.add('CDATA delimiters flattened to plain string');
        textParts.push(ch.raw.slice(9, -3));
      } else if (ch.kind === 'text') {
        textParts.push(ch.value);
      } else {
        lossReasons.add('XML comments or processing instructions');
      }
    }

    const rawCombinedText = textParts.join('');
    const hasSignificantText = el.preserveSpace
      ? rawCombinedText.length > 0
      : !isWhitespaceOnlyXmlText(rawCombinedText);

    if (el.attributes.length === 0 && childElements.length === 0) {
      if (textParts.length === 0) {
        converted.set(el, el.selfClosing ? null : '');
      } else {
        converted.set(el, rawCombinedText);
      }
      continue;
    }

    const grouped = new Map<string, JsonValue[]>();
    let lastTag = '';
    const seenFinishedTags = new Set<string>();
    for (const childEl of childElements) {
      if (childEl.name !== lastTag && lastTag !== '') {
        seenFinishedTags.add(lastTag);
      }
      if (seenFinishedTags.has(childEl.name)) {
        lossReasons.add('interleaved sibling element order');
      }
      lastTag = childEl.name;
      const childVal = converted.get(childEl) ?? null;
      converted.delete(childEl);
      const list = grouped.get(childEl.name);
      if (list) list.push(childVal);
      else grouped.set(childEl.name, [childVal]);
    }

    // Without the @ and # marks an attribute or the text can get the key of a child element. The
    // element keeps the key; no XML name starts with @ or #, so the marked key is always free.
    const entries: [string, JsonValue][] = [];
    const freeKey = (key: string, fallback: string): string => {
      if (!grouped.has(key)) return key;
      renamedKeys.add(`"${key}" to "${fallback}"`);
      return fallback;
    };
    const usedKeys = new Set<string>();
    for (const attr of el.attributes) {
      const key = freeKey(`${attrPrefix}${attr.name}`, `@${attr.name}`);
      usedKeys.add(key);
      entries.push([key, attr.value]);
    }
    if (hasSignificantText) {
      if (childElements.length > 0) lossReasons.add('mixed-content text ordering');
      let key = freeKey(textKey, '#text');
      if (usedKeys.has(key)) {
        renamedKeys.add(`"${key}" to "#text"`);
        key = '#text';
      }
      entries.push([key, rawCombinedText]);
    }

    for (const [tag, list] of grouped.entries()) {
      if (arrayMode === 'always' || list.length > 1) {
        entries.push([tag, { kind: 'array', items: list }]);
      } else {
        entries.push([tag, list[0] ?? null]);
      }
    }

    converted.set(el, { kind: 'object', entries });
  }

  const rootJson: JsonValue = {
    kind: 'object',
    entries: [[doc.root.name, converted.get(doc.root) ?? null]],
  };

  const serialized = serializeJsonValue(rootJson, indentUnit, XML_MAX_OUTPUT_BYTES);
  if (!serialized.ok) return { ok: false, diagnostics: [serialized.diagnostic] };

  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  if (lossReasons.size > 0) {
    diagnostics.push({
      severity: 'warning',
      code: 'XML_JSON_LOSSY_CONVERSION',
      message: `XML-to-JSON conversion simplified non-JSON XML semantics (${[...lossReasons].join(', ')}).`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  if (renamedKeys.size > 0) {
    const shown = [...renamedKeys].slice(0, 5).join(', ');
    const more = renamedKeys.size > 5 ? ` and ${renamedKeys.size - 5} more` : '';
    diagnostics.push({
      severity: 'warning',
      code: 'XML_JSON_KEY_RENAMED',
      message: `Two values would have had the same JSON key, so one was renamed: ${shown}${more}.`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  return { ok: true, output: serialized.output, diagnostics };
}
