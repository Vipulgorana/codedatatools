import type { EngineContext, EngineResult } from '../../workspace/contracts';
import { JSON_LINES_CODE, scanDocuments } from '../json-shared/lines';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';

export const JSON_MINIFIER_ERROR_CODES = JSON_SYNTAX_ERROR_CODES;
export const JSON_MINIFIER_WARNING_CODES = [...JSON_WARNING_CODES, JSON_LINES_CODE] as const;

/** Scan original lexemes. Only object names are decoded for duplicate detection. */
export function engine(input: string, _options?: unknown, ctx?: EngineContext): EngineResult {
  return scanDocuments(input, { mode: 'minify', maxDepth: 100_000 }, ctx);
}
