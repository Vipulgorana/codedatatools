import type { EngineContext, EngineResult } from '../../workspace/contracts';
import { JSON_LINES_CODE, scanDocuments } from '../json-shared/lines';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';

export type IndentChoice = '2' | '4' | 'tab';

export interface FormatOptions {
  indent?: IndentChoice | string;
}

export const FORMAT_MAX_DEPTH = 2_500;
export const FORMAT_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

export const JSON_FORMATTER_ERROR_CODES = [...JSON_SYNTAX_ERROR_CODES, 'OUTPUT_TOO_LARGE'] as const;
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

/** Lossless RFC 8259 formatter preserving numbers, duplicate keys, member order and string escapes. */
export function engine(input: string, options?: FormatOptions, ctx?: EngineContext): EngineResult {
  return scanDocuments(
    input,
    {
      mode: 'format',
      indentUnit: resolveIndent(options),
      maxDepth: FORMAT_MAX_DEPTH,
      maxOutputBytes: FORMAT_MAX_OUTPUT_BYTES,
    },
    ctx,
  );
}
