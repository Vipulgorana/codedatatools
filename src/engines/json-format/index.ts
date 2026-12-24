import type { EngineContext, EngineResult } from '../../workspace/contracts';
import { parseJsonAst, serializeCompactJson, type JsonAstNode } from '../json-shared/ast';
import { JSON_LINES_CODE, scanDocuments } from '../json-shared/lines';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';

export type IndentChoice = '2' | '4' | 'tab';

export interface FormatOptions {
  indent?: IndentChoice | string;
  /** Puts the keys of every object in alphabetical order. */
  sortKeys?: boolean;
}

export const FORMAT_MAX_DEPTH = 2_500;
export const FORMAT_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

export const JSON_FORMATTER_ERROR_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  'INPUT_TOO_COMPLEX',
  'OUTPUT_TOO_LARGE',
] as const;
export const JSON_FORMATTER_WARNING_CODES = [...JSON_WARNING_CODES, JSON_LINES_CODE] as const;

const INDENT_UNITS: Record<IndentChoice, string> = {
  '2': '  ',
  '4': '    ',
  tab: '\t',
};

function resolveIndent(options?: FormatOptions): string {
  const choice = options?.indent;
  if (choice === '4' || choice === 'tab' || choice === '2') return INDENT_UNITS[choice];
  return INDENT_UNITS['2'];
}

/** By UTF-16 code unit, like Array.prototype.sort. Repeated keys keep their order. */
function sortMembers(root: JsonAstNode): void {
  const stack = [root];
  for (let node = stack.pop(); node; node = stack.pop()) {
    if (node.kind === 'array') for (const item of node.items) stack.push(item);
    else if (node.kind === 'object') {
      node.members.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
      for (const m of node.members) stack.push(m.value);
    }
  }
}

/** The same text with sorted keys, one document per line. */
function sortDocuments(input: string, ctx?: EngineContext): EngineResult {
  const compact = scanDocuments(input, { mode: 'minify', maxDepth: FORMAT_MAX_DEPTH });
  if (!compact.ok) return compact;
  const sorted: string[] = [];
  // Compact JSON has no line breaks, so each line is one document.
  for (const line of (compact.output ?? '').split('\n')) {
    const parsed = parseJsonAst(line, { maxDepth: FORMAT_MAX_DEPTH }, ctx);
    if (!parsed.ok) return parsed;
    sortMembers(parsed.root);
    sorted.push(serializeCompactJson(parsed.root));
  }
  return { ...compact, output: sorted.join('\n') };
}

/** Lossless RFC 8259 formatter preserving numbers, duplicate keys and string escapes, and member order unless sorting is on. */
export function engine(input: string, options?: FormatOptions, ctx?: EngineContext): EngineResult {
  const sorted = options?.sortKeys === true ? sortDocuments(input, ctx) : undefined;
  if (sorted && !sorted.ok) return sorted;
  const result = scanDocuments(
    sorted?.output ?? input,
    {
      mode: 'format',
      indentUnit: resolveIndent(options),
      maxDepth: FORMAT_MAX_DEPTH,
      maxOutputBytes: FORMAT_MAX_OUTPUT_BYTES,
    },
    ctx,
  );
  if (!sorted || !result.ok) return result;
  // Positions refer to the input, so everything except the notice comes from the first pass.
  const isNotice = (d: { code: string }) => d.code === JSON_LINES_CODE;
  return {
    ...result,
    diagnostics: [
      ...sorted.diagnostics.filter((d) => !isNotice(d)),
      ...result.diagnostics.filter(isNotice),
    ],
  };
}
