import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import {
  SQL_CLAUSE_KEYWORDS,
  SQL_MAX_OUTPUT_BYTES,
  SQL_MAX_PAREN_DEPTH,
  tokenizeSql,
  toSqlDialect,
  type SqlDialect,
  type SqlToken,
} from './tokenizer';
import { isTsqlKeyword, planTsqlLayout, tsqlSpaceBeforeParen } from './tsql';

export type SqlKeywordCase = 'upper' | 'lower' | 'preserve';
export type SqlIndentChoice = '2' | '4' | 'tab';

export interface SqlTransformOptions {
  mode: 'format' | 'minify';
  dialect?: SqlDialect;
  indentUnit?: string;
  keywordCase?: SqlKeywordCase;
  removeComments?: boolean;
}

const LINE_START_CLAUSES = new Set([
  'SELECT',
  'FROM',
  'WHERE',
  'HAVING',
  'VALUES',
  'SET',
  'RETURNING',
  'LIMIT',
  'OFFSET',
  'FETCH',
  'WITH',
  'INSERT',
  'UPDATE',
  'DELETE',
  'CREATE',
  'ALTER',
  'DROP',
  'UNION',
  'INTERSECT',
  'EXCEPT',
  'GROUP',
  'ORDER',
  'JOIN',
  'LEFT',
  'RIGHT',
  'INNER',
  'FULL',
  'CROSS',
  'NATURAL',
  'ON',
  'AND',
  'OR',
]);

function isWordLike(t: SqlToken): boolean {
  return t.kind === 'word' || t.kind === 'number' || t.kind === 'placeholder';
}

function needsSpaceBetween(prev: SqlToken, next: SqlToken, dialect: SqlDialect): boolean {
  if (prev.kind === 'comment-line') return false;
  if (prev.kind === 'punct' && (prev.raw === '(' || prev.raw === '.')) return false;
  if (
    next.kind === 'punct' &&
    (next.raw === ')' || next.raw === ',' || next.raw === ';' || next.raw === '.')
  ) {
    return false;
  }
  if (prev.kind === 'ident-quoted' && next.kind === 'punct' && next.raw === '(') return false;
  if (prev.kind === 'word' && next.kind === 'punct' && next.raw === '(') {
    return dialect === 'tsql'
      ? tsqlSpaceBeforeParen(prev.raw)
      : SQL_CLAUSE_KEYWORDS.has(prev.raw.toUpperCase());
  }
  if (prev.kind === 'operator' && prev.raw === '::' && next.kind === 'word') return false;
  if (
    (prev.kind === 'word' ||
      prev.kind === 'placeholder' ||
      prev.kind === 'ident-quoted' ||
      (prev.kind === 'punct' && prev.raw === ')')) &&
    next.kind === 'operator' &&
    next.raw === '::'
  ) {
    return false;
  }
  if (
    (prev.kind === 'operator' &&
      (prev.raw === '->' || prev.raw === '->>' || prev.raw === '#>' || prev.raw === '#>>')) ||
    (next.kind === 'operator' &&
      (next.raw === '->' || next.raw === '->>' || next.raw === '#>' || next.raw === '#>>'))
  ) {
    return false;
  }

  if (isWordLike(prev) && isWordLike(next)) return true;
  if (
    (isWordLike(prev) && next.kind === 'ident-quoted') ||
    (prev.kind === 'ident-quoted' && isWordLike(next)) ||
    (prev.kind === 'ident-quoted' && next.kind === 'ident-quoted')
  ) {
    return true;
  }
  // Guard operator/comment-starter pasting (e.g., `-` + `-` -> `--`, `/` + `*` -> `/*`, `!` + `=` -> `!=`)
  if (prev.kind === 'operator' || next.kind === 'operator') {
    if (
      (prev.raw === '-' && next.raw === '-') ||
      (prev.raw === '/' && next.raw === '*') ||
      (prev.raw === '!' && next.raw === '=') ||
      (prev.raw === '<' && (next.raw === '=' || next.raw === '>')) ||
      (prev.raw === '>' && next.raw === '=') ||
      (prev.raw === ':' && (next.raw === ':' || next.raw === '='))
    ) {
      return true;
    }
    if (prev.kind === 'comment-block' || next.kind === 'comment-block') return true;
    return isWordLike(prev) || isWordLike(next) || next.kind === 'string';
  }
  if (prev.kind === 'comment-block' || next.kind === 'comment-block') return true;
  if (prev.kind === 'string' && isWordLike(next)) return true;
  if (isWordLike(prev) && next.kind === 'string') return true;
  if (prev.kind === 'punct' && prev.raw === ',') return true;
  return true;
}

function tokenText(
  tokens: readonly SqlToken[],
  i: number,
  keywordCase: SqlKeywordCase,
  dialect: SqlDialect,
): string {
  const tok = tokens[i];
  if (!tok) return '';
  if (keywordCase === 'preserve' || (tok.kind !== 'word' && tok.kind !== 'batch')) return tok.raw;
  const upper = tok.raw.toUpperCase();
  if (tok.kind === 'word') {
    const prev = tokens[i - 1];
    if (prev && prev.kind === 'punct' && prev.raw === '.') return tok.raw;
    const isKeyword =
      dialect === 'tsql' ? isTsqlKeyword(tokens, i) : SQL_CLAUSE_KEYWORDS.has(upper);
    if (!isKeyword) return tok.raw;
  }
  return keywordCase === 'upper' ? upper : tok.raw.toLowerCase();
}

function shouldKeepTokenWhenMinifying(tok: SqlToken, removeComments: boolean): boolean {
  if (tok.kind === 'comment-block') {
    if (tok.isHint || tok.isExecutable) return true;
    return !removeComments;
  }
  if (tok.kind === 'comment-line') {
    return !removeComments;
  }
  return true;
}

function verifyTokenInvariant(
  inputTokens: readonly SqlToken[],
  output: string,
  dialect: SqlDialect,
  opts: { keywordCase: SqlKeywordCase; keepRemovedComments: boolean },
): boolean {
  const reParsed = tokenizeSql(output, dialect);
  if (!reParsed.ok) return false;
  const expected = opts.keepRemovedComments
    ? inputTokens
    : inputTokens.filter((t) => shouldKeepTokenWhenMinifying(t, true));
  const actual = reParsed.tokens;
  if (expected.length !== actual.length) return false;
  for (let i = 0; i < expected.length; i++) {
    const a = expected[i];
    const b = actual[i];
    if (!a || !b || a.kind !== b.kind) return false;
    if ((a.kind === 'word' || a.kind === 'batch') && opts.keywordCase !== 'preserve') {
      if (a.raw.toLowerCase() !== b.raw.toLowerCase()) return false;
    } else if (a.raw !== b.raw) {
      return false;
    }
  }
  return true;
}

/**
 * Lossless SQL Formatter & Minifier powered by the dialect-aware token stream.
 * Refuses output with a diagnostic rather than dropping or corrupting any SQL token.
 */
export function transformSql(
  input: string,
  options: SqlTransformOptions,
  ctx?: EngineContext,
): EngineResult {
  const dialect = toSqlDialect(options.dialect);
  const parsed = tokenizeSql(input, dialect, ctx);
  if (!parsed.ok) return parsed;

  const indentUnit = options.indentUnit ?? '  ';
  const keywordCase: SqlKeywordCase =
    options.mode === 'format' ? (options.keywordCase ?? 'upper') : 'preserve';
  const removeComments = options.mode === 'minify' && (options.removeComments ?? true);

  const chunks: string[] = [];
  let outBytes = 0;
  const push = (s: string): Diagnostic | null => {
    if (s.length === 0) return null;
    outBytes += utf8ByteLength(s);
    if (outBytes > SQL_MAX_OUTPUT_BYTES) {
      return {
        severity: 'error',
        code: 'OUTPUT_TOO_LARGE',
        message: `Processed SQL exceeds the ${formatBytes(SQL_MAX_OUTPUT_BYTES)} output limit.`,
        line: 1,
        column: 1,
        offset: 0,
      };
    }
    chunks.push(s);
    return null;
  };

  const keptTokens =
    options.mode === 'minify'
      ? parsed.tokens.filter((t) => shouldKeepTokenWhenMinifying(t, removeComments))
      : parsed.tokens;

  if (options.mode === 'minify') {
    for (let i = 0; i < keptTokens.length; i++) {
      const tok = keptTokens[i];
      if (!tok) continue;
      const prev = i > 0 ? keptTokens[i - 1] : undefined;
      if (prev) {
        if (prev.kind === 'comment-line' || prev.kind === 'batch' || tok.kind === 'batch') {
          const err = push('\n');
          if (err) return { ok: false, diagnostics: [err] };
        } else if (needsSpaceBetween(prev, tok, dialect)) {
          const err = push(' ');
          if (err) return { ok: false, diagnostics: [err] };
        }
      }
      const err = push(tok.raw);
      if (err) return { ok: false, diagnostics: [err] };
    }
  } else {
    let parenDepth = 0;
    let atLineStart = true;
    const tsql = dialect === 'tsql' ? planTsqlLayout(keptTokens) : null;

    /** Starts the line on which token `at` will stand. */
    const emitNewline = (at: number): Diagnostic | null => {
      atLineStart = true;
      const depth = Math.min(parenDepth + (tsql?.block[at] ?? 0), SQL_MAX_PAREN_DEPTH);
      return push('\n' + indentUnit.repeat(depth));
    };

    for (let i = 0; i < keptTokens.length; i++) {
      const tok = keptTokens[i];
      if (!tok) continue;
      const prev = i > 0 ? keptTokens[i - 1] : undefined;
      const next = i + 1 < keptTokens.length ? keptTokens[i + 1] : undefined;
      const upper = tok.kind === 'word' ? tok.raw.toUpperCase() : '';
      const prevUpper = prev?.kind === 'word' ? prev.raw.toUpperCase() : '';

      if (tok.kind === 'punct' && tok.raw === ')') {
        parenDepth = Math.max(0, parenDepth - 1);
      }

      const isCompoundSecond =
        (upper === 'BY' &&
          (prevUpper === 'GROUP' || prevUpper === 'ORDER' || prevUpper === 'PARTITION')) ||
        (upper === 'JOIN' &&
          (prevUpper === 'LEFT' ||
            prevUpper === 'RIGHT' ||
            prevUpper === 'INNER' ||
            prevUpper === 'FULL' ||
            prevUpper === 'CROSS' ||
            prevUpper === 'NATURAL')) ||
        (upper === 'OUTER' &&
          (prevUpper === 'LEFT' || prevUpper === 'RIGHT' || prevUpper === 'FULL')) ||
        (upper === 'INTO' && prevUpper === 'INSERT') ||
        (upper === 'FROM' && prevUpper === 'DELETE') ||
        (upper === 'TABLE' &&
          (prevUpper === 'CREATE' || prevUpper === 'ALTER' || prevUpper === 'DROP')) ||
        (upper === 'ALL' && prevUpper === 'UNION');

      const notAfterDot = !(prev?.kind === 'punct' && prev.raw === '.');
      const startsLine = tsql
        ? tsql.newline[i] === 1 || tok.kind === 'batch'
        : tok.kind === 'word' &&
          notAfterDot &&
          LINE_START_CLAUSES.has(upper) &&
          !isCompoundSecond &&
          !(upper === 'AND' && prevUpper === 'BETWEEN');
      if (prev && !atLineStart && startsLine) {
        // Keep `BETWEEN ... AND ...` inline when paired cleanly? Simple clause newline check:
        const nlErr = emitNewline(i);
        if (nlErr) return { ok: false, diagnostics: [nlErr] };
      }

      if (prev && prev.kind === 'comment-line' && !atLineStart) {
        const nlErr = emitNewline(i);
        if (nlErr) return { ok: false, diagnostics: [nlErr] };
      }

      if (prev && !atLineStart && needsSpaceBetween(prev, tok, dialect)) {
        const spErr = push(' ');
        if (spErr) return { ok: false, diagnostics: [spErr] };
      }

      const tokErr = push(tokenText(keptTokens, i, keywordCase, dialect));
      if (tokErr) return { ok: false, diagnostics: [tokErr] };
      atLineStart = false;

      if (tok.kind === 'punct' && tok.raw === '(') {
        parenDepth++;
        if (next && next.kind === 'word' && next.raw.toUpperCase() === 'SELECT') {
          const nlErr = emitNewline(i + 1);
          if (nlErr) return { ok: false, diagnostics: [nlErr] };
        }
      } else if ((tok.kind === 'punct' && tok.raw === ';') || tok.kind === 'batch') {
        if (next) {
          // Inside a BEGIN block, and before GO, statements stay together without a blank line.
          const together = next.kind === 'batch' || (tsql?.block[i] ?? 0) > 0;
          const nlErr = together ? emitNewline(i + 1) : push('\n\n');
          if (nlErr) return { ok: false, diagnostics: [nlErr] };
          atLineStart = true;
        }
      } else if (tok.kind === 'comment-line' && next) {
        const nlErr = emitNewline(i + 1);
        if (nlErr) return { ok: false, diagnostics: [nlErr] };
      }
    }
  }

  const output = chunks.join('');
  if (
    !verifyTokenInvariant(parsed.tokens, output, dialect, {
      keywordCase,
      keepRemovedComments: !removeComments,
    })
  ) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'SQL_TOKEN_MISMATCH_INTERNAL',
          message:
            'Output verification detected a token mismatch; original SQL preserved without corruption.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  return { ok: true, output, diagnostics: parsed.diagnostics };
}
