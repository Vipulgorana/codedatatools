import type { Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { type JsonAstNode } from '../json-shared/ast';
import { JSON_LINES_CODE, parseDocuments } from '../json-shared/lines';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { utf8ByteLength } from '../../workspace/utf8';

export type YamlIndent = '2' | '4';

export interface JsonToYamlOptions {
  indent?: YamlIndent;
  quoteAllStrings?: boolean;
}

export const YAML_MAX_DEPTH = 2_500;
export const YAML_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

export const JSON_TO_YAML_ERROR_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  'OUTPUT_TOO_LARGE',
] as const;

export const JSON_TO_YAML_WARNING_CODES = [...JSON_WARNING_CODES, JSON_LINES_CODE] as const;

const YAML_KEYWORD_RE = /^(?:true|false|null|~|y|n|yes|no|on|off|nan|inf|\.nan|[+-]?\.inf)$/i;
const YAML_NUMBER_RE =
  /^[+-]?(?:0x[0-9a-f_]+|0o[0-7_]+|0b[01_]+|[0-9][0-9_]*(?:\.[0-9_]*)?(?:e[+-]?[0-9]+)?|\.[0-9_]+)$/i;
const YAML_SEXAGESIMAL_RE = /^[+-]?[0-9]+(?::[0-5]?[0-9])+$/;
/** YAML 1.1 resolves these to dates, a merge key and a default-value key. */
const YAML_11_SPECIAL_RE = /^(?:\d{4}-\d{1,2}-\d{1,2}(?:[Tt\s].*)?|<<|=)$/;
const YAML_LEADING_INDICATOR_RE = /^[-?:,[\]{}#&*!|>'"%@`]/;

function hasYamlControlChars(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 || c === 0x7f || (c >= 0x80 && c <= 0x9f) || c === 0x2028 || c === 0x2029) {
      return true;
    }
  }
  return false;
}

function escapeYamlDoubleQuoted(s: string): string {
  const out: string[] = ['"'];
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 0x22) out.push('\\"');
    else if (c === 0x5c) out.push('\\\\');
    else if (c === 0x07) out.push('\\a');
    else if (c === 0x08) out.push('\\b');
    else if (c === 0x09) out.push('\\t');
    else if (c === 0x0a) out.push('\\n');
    else if (c === 0x0b) out.push('\\v');
    else if (c === 0x0c) out.push('\\f');
    else if (c === 0x0d) out.push('\\r');
    else if (c === 0x1b) out.push('\\e');
    else if (c === 0x00) out.push('\\0');
    else if (c < 0x20 || (c >= 0x7f && c <= 0x9f)) {
      out.push('\\x' + c.toString(16).padStart(2, '0'));
    } else if (c === 0x2028) out.push('\\u2028');
    else if (c === 0x2029) out.push('\\u2029');
    else out.push(s.charAt(i));
  }
  out.push('"');
  return out.join('');
}

function needsYamlQuoting(s: string, quoteAll: boolean): boolean {
  if (quoteAll || s.length === 0) return true;
  if (/^\s|\s$/.test(s)) return true;
  if (YAML_KEYWORD_RE.test(s) || YAML_NUMBER_RE.test(s) || YAML_SEXAGESIMAL_RE.test(s)) return true;
  if (YAML_11_SPECIAL_RE.test(s) || YAML_LEADING_INDICATOR_RE.test(s)) return true;
  if (
    s.includes(': ') ||
    s.includes(' #') ||
    s.endsWith(':') ||
    s.includes('---') ||
    s.includes('...')
  ) {
    return true;
  }
  return hasYamlControlChars(s);
}

function formatYamlStringScalar(
  s: string,
  blockIndent: number,
  quoteAll: boolean,
  isKey: boolean,
): string {
  if (!isKey && !quoteAll && s.includes('\n')) {
    const withoutNewlines = s.replaceAll('\n', '');
    if (
      !hasYamlControlChars(withoutNewlines) &&
      !s.endsWith('\n\n') &&
      s.length > 0 &&
      !s.startsWith(' ') &&
      !/\n /.test(s)
    ) {
      const chomp = s.endsWith('\n') ? '' : '-';
      const body = s.endsWith('\n') ? s.slice(0, -1) : s;
      const pad = ' '.repeat(blockIndent);
      const indentedLines = body
        .split('\n')
        .map((line) => (line.length === 0 ? '' : pad + line))
        .join('\n');
      return `|${chomp}\n${indentedLines}`;
    }
    return escapeYamlDoubleQuoted(s);
  }
  return needsYamlQuoting(s, quoteAll) ? escapeYamlDoubleQuoted(s) : s;
}

/**
 * Emits safe YAML 1.2 block syntax from a lossless JSON AST.
 * Zero custom tags (`!!`), preserves raw JSON numeric spelling and key order, quotes YAML 1.1/1.2
 * ambiguous strings (`yes`, `no`, `true`, `null`, numbers), and reports duplicate keys explicitly.
 */
export const engine: Engine<JsonToYamlOptions | undefined> = (input, options, ctx) => {
  const indentWidth = options?.indent === '4' ? 4 : 2;
  const quoteAllStrings = options?.quoteAllStrings === true;

  const parsed = parseDocuments(input, { maxDepth: YAML_MAX_DEPTH }, ctx);
  if (!parsed.ok) return parsed;

  const chunks: string[] = [];
  let bytes = 0;
  const emit = (text: string): boolean => {
    const len = utf8ByteLength(text);
    if (bytes + len > YAML_MAX_OUTPUT_BYTES) return false;
    bytes += len;
    chunks.push(text);
    return true;
  };

  type Task =
    | { kind: 'text'; text: string; offset: number }
    | { kind: 'value'; node: JsonAstNode; colIndent: number; inArrayDash: boolean }
    | {
        kind: 'member';
        key: string;
        value: JsonAstNode;
        colIndent: number;
        dashPrefixAt: number | undefined;
      };

  const stack: Task[] = [{ kind: 'value', node: parsed.root, colIndent: 0, inArrayDash: false }];

  const failSize = (offset: number): EngineResult => ({
    ok: false,
    diagnostics: [
      {
        severity: 'error',
        code: 'OUTPUT_TOO_LARGE',
        message: `YAML output would exceed the ${formatBytes(YAML_MAX_OUTPUT_BYTES)} limit.`,
        ...textLocation(input, offset),
      },
    ],
  });

  while (stack.length > 0) {
    const task = stack.pop();
    if (!task) break;

    if (task.kind === 'text') {
      if (!emit(task.text)) return failSize(task.offset);
      continue;
    }

    if (task.kind === 'member') {
      const pad =
        task.dashPrefixAt !== undefined
          ? ' '.repeat(task.dashPrefixAt) + '- '
          : ' '.repeat(task.colIndent);
      const keyIndent = task.dashPrefixAt !== undefined ? task.dashPrefixAt + 2 : task.colIndent;
      const keyText = formatYamlStringScalar(task.key, 0, quoteAllStrings, true);
      const val = task.value;

      if (val.kind === 'object' && val.members.length === 0) {
        if (!emit(`${pad}${keyText}: {}`)) return failSize(val.offset);
      } else if (val.kind === 'array' && val.items.length === 0) {
        if (!emit(`${pad}${keyText}: []`)) return failSize(val.offset);
      } else if (val.kind === 'object' || val.kind === 'array') {
        if (!emit(`${pad}${keyText}:\n`)) return failSize(val.offset);
        stack.push({
          kind: 'value',
          node: val,
          colIndent: keyIndent + indentWidth,
          inArrayDash: false,
        });
      } else {
        const scalar =
          val.kind === 'string'
            ? formatYamlStringScalar(val.value, keyIndent + indentWidth, quoteAllStrings, false)
            : val.raw;
        if (!emit(`${pad}${keyText}: ${scalar}`)) return failSize(val.offset);
      }
      continue;
    }

    const { node, colIndent, inArrayDash } = task;
    if (node.kind === 'null' || node.kind === 'boolean' || node.kind === 'number') {
      if (!emit(node.raw)) return failSize(node.offset);
      continue;
    }
    if (node.kind === 'string') {
      const scalar = formatYamlStringScalar(
        node.value,
        colIndent + indentWidth,
        quoteAllStrings,
        false,
      );
      if (!emit(scalar)) return failSize(node.offset);
      continue;
    }

    if (node.kind === 'object') {
      if (node.members.length === 0) {
        if (!emit('{}')) return failSize(node.offset);
        continue;
      }
      const memberIndent = inArrayDash ? colIndent + 2 : colIndent;
      for (let i = node.members.length - 1; i >= 0; i--) {
        const m = node.members[i];
        if (!m) continue;
        if (i < node.members.length - 1) {
          stack.push({ kind: 'text', text: '\n', offset: m.offset });
        }
        stack.push({
          kind: 'member',
          key: m.key,
          value: m.value,
          colIndent: memberIndent,
          dashPrefixAt: inArrayDash && i === 0 ? colIndent : undefined,
        });
      }
      continue;
    }

    // array
    if (node.items.length === 0) {
      if (!emit('[]')) return failSize(node.offset);
      continue;
    }
    const pad = ' '.repeat(colIndent);
    for (let i = node.items.length - 1; i >= 0; i--) {
      const item = node.items[i];
      if (!item) continue;
      if (i < node.items.length - 1) {
        stack.push({ kind: 'text', text: '\n', offset: item.offset });
      }
      if (item.kind === 'object' && item.members.length > 0) {
        stack.push({ kind: 'value', node: item, colIndent, inArrayDash: true });
      } else if (item.kind === 'array' && item.items.length > 0) {
        stack.push({
          kind: 'value',
          node: item,
          colIndent: colIndent + indentWidth,
          inArrayDash: false,
        });
        stack.push({ kind: 'text', text: `${pad}-\n`, offset: item.offset });
      } else {
        stack.push({ kind: 'value', node: item, colIndent: colIndent + 2, inArrayDash: false });
        stack.push({ kind: 'text', text: `${pad}- `, offset: item.offset });
      }
    }
  }

  return { ok: true, output: chunks.join(''), diagnostics: parsed.diagnostics };
};
