import type { EngineContext, EngineResult } from '../../workspace/contracts';
import { SQL_ERROR_CODES, type SqlDialect } from '../sql-shared/tokenizer';
import { transformSql, type SqlIndentChoice, type SqlKeywordCase } from '../sql-shared/transform';

export interface SqlFormatOptions {
  dialect?: SqlDialect;
  indent?: SqlIndentChoice;
  keywordCase?: SqlKeywordCase;
}

export const SQL_FORMATTER_ERROR_CODES = [...SQL_ERROR_CODES, 'OUTPUT_TOO_LARGE'] as const;
export const SQL_FORMATTER_WARNING_CODES = ['INPUT_BOM_STRIPPED'] as const;

const INDENT_UNITS: Record<SqlIndentChoice, string> = {
  '2': '  ',
  '4': '    ',
  tab: '\t',
};

/**
 * Formats Standard SQL, PostgreSQL, and MySQL using dialect-aware lexical tokenization
 * with strict token-sequence preservation. Syntax formatting only — never validates full SQL grammar or executes queries.
 */
export function engine(
  input: string,
  options?: SqlFormatOptions,
  ctx?: EngineContext,
): EngineResult {
  const indentChoice = options?.indent;
  const indentUnit =
    indentChoice === '4' || indentChoice === 'tab' || indentChoice === '2'
      ? INDENT_UNITS[indentChoice]
      : INDENT_UNITS['2'];
  const dialect: SqlDialect =
    options?.dialect === 'postgresql' || options?.dialect === 'mysql'
      ? options.dialect
      : 'standard';
  const keywordCase: SqlKeywordCase =
    options?.keywordCase === 'lower' || options?.keywordCase === 'preserve'
      ? options.keywordCase
      : 'upper';

  return transformSql(input, { mode: 'format', dialect, indentUnit, keywordCase }, ctx);
}
