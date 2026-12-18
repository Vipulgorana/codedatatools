import type { EngineContext, EngineResult } from '../../workspace/contracts';
import { SQL_ERROR_CODES, type SqlDialect } from '../sql-shared/tokenizer';
import { transformSql } from '../sql-shared/transform';

export interface SqlMinifyOptions {
  dialect?: SqlDialect;
  removeComments?: boolean;
}

export const SQL_MINIFIER_ERROR_CODES = [...SQL_ERROR_CODES, 'OUTPUT_TOO_LARGE'] as const;
export const SQL_MINIFIER_WARNING_CODES = ['INPUT_BOM_STRIPPED'] as const;

/**
 * Minifies Standard SQL, PostgreSQL, and MySQL while preserving quoted literals, dollar-quoting,
 * identifiers, optimizer hints (`/*+ ... *\/`), MySQL executable comments (`/*!... *\/`), and statement boundaries.
 */
export function engine(
  input: string,
  options?: SqlMinifyOptions,
  ctx?: EngineContext,
): EngineResult {
  const dialect: SqlDialect =
    options?.dialect === 'postgresql' || options?.dialect === 'mysql'
      ? options.dialect
      : 'standard';

  return transformSql(
    input,
    {
      mode: 'minify',
      dialect,
      removeComments: options?.removeComments ?? true,
    },
    ctx,
  );
}
