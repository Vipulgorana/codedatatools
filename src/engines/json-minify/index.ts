import type { EngineContext, EngineResult } from '../../workspace/contracts';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES, scanJson } from '../json-shared/scan';

export const JSON_MINIFIER_ERROR_CODES = JSON_SYNTAX_ERROR_CODES;
export const JSON_MINIFIER_WARNING_CODES = JSON_WARNING_CODES;

/** Scan original lexemes. Only object names are decoded for duplicate detection. */
export function engine(input: string, _options?: unknown, ctx?: EngineContext): EngineResult {
  return scanJson(input, { mode: 'minify', maxDepth: 100_000 }, ctx);
}
