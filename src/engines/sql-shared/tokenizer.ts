import type { Diagnostic, EngineContext } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';

export type SqlDialect = 'standard' | 'postgresql' | 'mysql' | 'tsql';

export function toSqlDialect(value: unknown): SqlDialect {
  return value === 'postgresql' || value === 'mysql' || value === 'tsql' ? value : 'standard';
}

export const SQL_HARD_BYTES = 10 * 1024 * 1024;
export const SQL_SOFT_BYTES = 512 * 1024;
export const SQL_WORKER_THRESHOLD_BYTES = 128 * 1024;
export const SQL_TIMEOUT_MS = 30_000;
export const SQL_MAX_TOKENS = 1_500_000;
export const SQL_MAX_PAREN_DEPTH = 2_500;
export const SQL_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

export const SQL_ERROR_CODES = [
  'SQL_EMPTY_INPUT',
  'SQL_UNTERMINATED_STRING',
  'SQL_UNTERMINATED_DOLLAR_QUOTE',
  'SQL_UNTERMINATED_IDENTIFIER',
  'SQL_UNTERMINATED_COMMENT',
  'SQL_UNBALANCED_PARENS',
  'SQL_TOKEN_MISMATCH_INTERNAL',
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_DEEP',
  'INPUT_TOO_COMPLEX',
] as const;

export type SqlTokenKind =
  | 'word'
  | 'number'
  | 'string'
  | 'ident-quoted'
  | 'placeholder'
  | 'operator'
  | 'punct'
  | 'comment-line'
  | 'comment-block'
  /** SQL Server batch separator: `GO` or `GO 5` alone on its line. */
  | 'batch';

export interface SqlToken {
  kind: SqlTokenKind;
  raw: string;
  offset: number;
  isHint?: boolean | undefined;
  isExecutable?: boolean | undefined;
}

export type TokenizeSqlResult =
  | { ok: true; tokens: SqlToken[]; diagnostics: Diagnostic[]; hadBom: boolean }
  | { ok: false; diagnostics: Diagnostic[] };

export const SQL_CLAUSE_KEYWORDS = new Set([
  'ADD',
  'ALL',
  'ALTER',
  'AND',
  'AS',
  'ASC',
  'BEGIN',
  'BETWEEN',
  'BY',
  'CASE',
  'CAST',
  'CHECK',
  'COLLATE',
  'COLUMN',
  'COMMIT',
  'CONFLICT',
  'CONSTRAINT',
  'CREATE',
  'CROSS',
  'DEFAULT',
  'DELETE',
  'DESC',
  'DISTINCT',
  'DO',
  'DROP',
  'ELSE',
  'END',
  'EXCEPT',
  'EXISTS',
  'EXPLAIN',
  'FALSE',
  'FETCH',
  'FOR',
  'FOREIGN',
  'FROM',
  'FULL',
  'FUNCTION',
  'GROUP',
  'HAVING',
  'IF',
  'ILIKE',
  'IN',
  'INDEX',
  'INNER',
  'INSERT',
  'INTERSECT',
  'INTO',
  'IS',
  'JOIN',
  'KEY',
  'LEFT',
  'LIKE',
  'LIMIT',
  'NATURAL',
  'NOT',
  'NULL',
  'OFFSET',
  'ON',
  'OR',
  'ORDER',
  'OUTER',
  'OVER',
  'PARTITION',
  'PRIMARY',
  'RECURSIVE',
  'REFERENCES',
  'REPLACE',
  'RETURNING',
  'RIGHT',
  'ROLLBACK',
  'SELECT',
  'SET',
  'SHOW',
  'START',
  'TABLE',
  'THEN',
  'TRANSACTION',
  'TRUE',
  'TRUNCATE',
  'UNION',
  'UNIQUE',
  'UNKNOWN',
  'UPDATE',
  'USING',
  'VALUES',
  'VIEW',
  'WHEN',
  'WHERE',
  'WINDOW',
  'WITH',
]);

function isWs(c: number): boolean {
  return c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0d;
}

function isIdentStart(c: number): boolean {
  return (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || c === 0x5f || c >= 0x80;
}

function isIdentPart(c: number): boolean {
  return isIdentStart(c) || (c >= 0x30 && c <= 0x39) || c === 0x24;
}

function isDigit(c: number): boolean {
  return c >= 0x30 && c <= 0x39;
}

const MULTI_OPS = [
  '<<=',
  '>>=',
  '<=>',
  '->>',
  '#>>',
  '<>',
  '!=',
  '<=',
  '>=',
  '||',
  '::',
  '->',
  '#>',
  '@>',
  '<@',
  '~*',
  '!~*',
  '!~',
  '&&',
  ':=',
  '+=',
  '-=',
  '<<',
  '>>',
];

/** SQL Server only. `a<@b` is a comparison with a variable there, so PostgreSQL operators are left out. */
const TSQL_MULTI_OPS = [
  '||=',
  '<>',
  '!=',
  '<=',
  '>=',
  '!<',
  '!>',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
  '||',
  '::',
  '<<',
  '>>',
];

/** In SQL Server names may also contain `#` and `@`, as in `#temp`. */
function isTsqlNamePart(c: number): boolean {
  return isIdentPart(c) || c === 0x23 || c === 0x40;
}

// `GO;` is an error in SQL Server. It is still kept on its own line: joined to a query it would
// silently become a column alias.
const GO_LINE = /GO(?:[ \t]+\d+)?(?:[ \t]*;)?(?=[ \t]*(?:[\r\n]|$|--|\/\*))/iy;

/** True when only spaces and block comments stand between the last line break and `at`. */
function isFirstOnLine(src: string, tokens: readonly SqlToken[], at: number): boolean {
  let end = at;
  for (let k = tokens.length - 1; k >= 0; k--) {
    const tok = tokens[k];
    if (!tok) return false;
    if (/[\r\n]/.test(src.slice(tok.offset + tok.raw.length, end))) return true;
    if (tok.kind !== 'comment-block') return false;
    end = tok.offset;
  }
  return true;
}

function validateUnicodeSlice(src: string, start: number, end: number): Diagnostic | null {
  for (let i = start; i < end; i++) {
    const code = src.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdfff) {
      const next = src.charCodeAt(i + 1);
      if (code <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) {
        i++;
        continue;
      }
      return {
        severity: 'error',
        code: 'INPUT_INVALID_UNICODE',
        message: 'Unpaired UTF-16 surrogate in SQL input.',
        ...textLocation(src, i),
      };
    }
  }
  return null;
}

/**
 * Dialect-aware single-pass SQL state-machine lexer for Standard SQL, PostgreSQL, MySQL, and SQL Server.
 * Preserves verbatim string literals, dollar-quoted bodies, identifiers, placeholders, comments,
 * optimizer hints (`/*+ ... *\/`), and MySQL executable comments (`/*!... *\/`).
 */
export function tokenizeSql(
  rawInput: string,
  dialect: SqlDialect = 'standard',
  ctx?: EngineContext,
): TokenizeSqlResult {
  const diagnostics: Diagnostic[] = [];
  let hadBom = false;
  let src = rawInput;
  if (src.startsWith('\uFEFF')) {
    hadBom = true;
    src = src.slice(1);
    diagnostics.push({
      severity: 'info',
      code: 'INPUT_BOM_STRIPPED',
      message: 'Leading UTF-8 BOM stripped before SQL tokenization.',
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  const bytes = utf8ByteLength(src);
  if (bytes > SQL_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Input (${formatBytes(bytes)}) exceeds the ${formatBytes(SQL_HARD_BYTES)} SQL limit.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  if (src.trim().length === 0) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'SQL_EMPTY_INPUT',
          message: 'Input is empty. Provide SQL text to process.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const unicodeErr = validateUnicodeSlice(src, 0, src.length);
  if (unicodeErr) return { ok: false, diagnostics: [unicodeErr] };

  const fail = (offset: number, code: string, message: string): TokenizeSqlResult => ({
    ok: false,
    diagnostics: [
      ...diagnostics.filter((d) => d.severity !== 'error'),
      { severity: 'error', code, message, ...textLocation(src, offset) },
    ],
  });

  const tokens: SqlToken[] = [];
  const parenStack: number[] = [];
  const len = src.length;
  let i = 0;
  let nextProgress = 131_072;

  const pushToken = (tok: SqlToken): TokenizeSqlResult | null => {
    if (tokens.length >= SQL_MAX_TOKENS) {
      return fail(
        tok.offset,
        'INPUT_TOO_COMPLEX',
        `Token count exceeds the ${SQL_MAX_TOKENS.toLocaleString('en-US')}-token safety limit.`,
      );
    }
    tokens.push(tok);
    return null;
  };

  while (i < len) {
    if (ctx && i >= nextProgress) {
      ctx.progress(i, len);
      nextProgress = i + 131_072;
    }

    const code = src.charCodeAt(i);
    if (isWs(code)) {
      i++;
      continue;
    }

    // Line comments: `--` (in MySQL requires whitespace/control char or EOL after `--`) and `#` (MySQL)
    const isDashComment =
      code === 0x2d &&
      src.charCodeAt(i + 1) === 0x2d &&
      (dialect !== 'mysql' ||
        i + 2 >= len ||
        isWs(src.charCodeAt(i + 2)) ||
        src.charCodeAt(i + 2) < 0x20);
    if (isDashComment || (dialect === 'mysql' && code === 0x23) /* # */) {
      const start = i;
      while (i < len && src.charCodeAt(i) !== 0x0a && src.charCodeAt(i) !== 0x0d) i++;
      const err = pushToken({ kind: 'comment-line', raw: src.slice(start, i), offset: start });
      if (err) return err;
      continue;
    }

    // Block comments /* ... */, optimizer hints /*+ ... */, MySQL executable comments /*! ... */
    if (code === 0x2f /* / */ && src.charCodeAt(i + 1) === 0x2a /* * */) {
      const start = i;
      const third = src.charCodeAt(i + 2);
      const isHint = third === 0x2b; // '+'
      const isExecutable = dialect === 'mysql' && third === 0x21; // '!'
      i += 2;
      let depth = 1;
      while (i < len && depth > 0) {
        if (
          (dialect === 'postgresql' || dialect === 'tsql') &&
          src.charCodeAt(i) === 0x2f &&
          src.charCodeAt(i + 1) === 0x2a
        ) {
          depth++;
          i += 2;
        } else if (src.charCodeAt(i) === 0x2a && src.charCodeAt(i + 1) === 0x2f) {
          depth--;
          i += 2;
        } else {
          i++;
        }
      }
      if (depth > 0) {
        return fail(start, 'SQL_UNTERMINATED_COMMENT', 'Unterminated block comment missing "*/".');
      }
      const err = pushToken({
        kind: 'comment-block',
        raw: src.slice(start, i),
        offset: start,
        isHint,
        isExecutable,
      });
      if (err) return err;
      continue;
    }

    if (dialect === 'tsql') {
      const start = i;
      let kind: SqlToken['kind'] | null = null;
      const next = src.charCodeAt(i + 1);
      if (code === 0x47 || code === 0x67 /* G */) {
        GO_LINE.lastIndex = i;
        const go = GO_LINE.exec(src);
        if (go && isFirstOnLine(src, tokens, i)) {
          kind = 'batch';
          i += go[0].length;
        }
      } else if (code === 0x5b /* [ */) {
        i++;
        let closed = false;
        while (i < len && !closed) {
          if (src.charCodeAt(i) !== 0x5d /* ] */) i++;
          else if (src.charCodeAt(i + 1) === 0x5d) i += 2;
          else {
            i++;
            closed = true;
          }
        }
        if (!closed) {
          return fail(
            start,
            'SQL_UNTERMINATED_IDENTIFIER',
            'Unterminated quoted identifier missing closing ].',
          );
        }
        kind = 'ident-quoted';
      } else if (code === 0x24 /* $ */ && (isDigit(next) || next === 0x2e)) {
        // Money literal such as $12.50
        const money = /^\$\d*\.?\d*/.exec(src.slice(i, Math.min(len, i + 64)));
        i += money?.[0].length ?? 1;
        kind = 'number';
      } else if (
        (code === 0x23 || code === 0x40 || code === 0x24) /* # @ $ */ &&
        isTsqlNamePart(next)
      ) {
        // #temp, ##global, @variable, @@ROWCOUNT, $action
        i++;
        while (i < len && isTsqlNamePart(src.charCodeAt(i))) i++;
        kind = code === 0x40 ? 'placeholder' : 'word';
      }
      if (kind) {
        const err = pushToken({ kind, raw: src.slice(start, i), offset: start });
        if (err) return err;
        continue;
      }
    }

    // PostgreSQL dollar-quoted strings: $$...$$ or $tag$...$tag$
    if (dialect === 'postgresql' && code === 0x24 /* $ */) {
      const m = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(src.slice(i, Math.min(len, i + 128)));
      if (m) {
        const tag = m[0] ?? '$$';
        const start = i;
        const closeIdx = src.indexOf(tag, i + tag.length);
        if (closeIdx === -1) {
          return fail(
            start,
            'SQL_UNTERMINATED_DOLLAR_QUOTE',
            `Unterminated PostgreSQL dollar-quoted string starting with ${tag}.`,
          );
        }
        i = closeIdx + tag.length;
        const err = pushToken({ kind: 'string', raw: src.slice(start, i), offset: start });
        if (err) return err;
        continue;
      }
    }

    // Quoted string prefixes in dialects: E'...' (Postgres), N'...' / X'...' / B'...'
    if (
      (code === 0x45 ||
        code === 0x65 ||
        code === 0x4e ||
        code === 0x6e ||
        code === 0x58 ||
        code === 0x78 ||
        code === 0x42 ||
        code === 0x62) &&
      src.charCodeAt(i + 1) === 0x27
    ) {
      const start = i;
      const prefix = src[i];
      const allowBackslash =
        dialect === 'mysql' || (dialect === 'postgresql' && (prefix === 'E' || prefix === 'e'));
      i += 2;
      let closed = false;
      while (i < len) {
        const ch = src.charCodeAt(i);
        if (allowBackslash && ch === 0x5c /* \ */) {
          if (i + 1 >= len) break;
          i += 2;
          continue;
        }
        if (ch === 0x27 /* ' */) {
          if (src.charCodeAt(i + 1) === 0x27) {
            i += 2;
            continue;
          }
          i++;
          closed = true;
          break;
        }
        i++;
      }
      if (!closed) {
        return fail(start, 'SQL_UNTERMINATED_STRING', 'Unterminated quoted string literal.');
      }
      const err = pushToken({ kind: 'string', raw: src.slice(start, i), offset: start });
      if (err) return err;
      continue;
    }

    // Single-quoted string '...'
    if (code === 0x27 /* ' */) {
      const start = i;
      const allowBackslash = dialect === 'mysql';
      i++;
      let closed = false;
      while (i < len) {
        const ch = src.charCodeAt(i);
        if (allowBackslash && ch === 0x5c) {
          if (i + 1 >= len) break;
          i += 2;
          continue;
        }
        if (ch === 0x27) {
          if (src.charCodeAt(i + 1) === 0x27) {
            i += 2;
            continue;
          }
          i++;
          closed = true;
          break;
        }
        i++;
      }
      if (!closed) {
        return fail(start, 'SQL_UNTERMINATED_STRING', 'Unterminated single-quoted string literal.');
      }
      const err = pushToken({ kind: 'string', raw: src.slice(start, i), offset: start });
      if (err) return err;
      continue;
    }

    // Quoted identifiers "..." or MySQL `...`
    if (code === 0x22 /* " */ || (dialect === 'mysql' && code === 0x60) /* ` */) {
      const start = i;
      const q = code;
      i++;
      let closed = false;
      while (i < len) {
        const ch = src.charCodeAt(i);
        if (dialect === 'mysql' && q === 0x22 && ch === 0x5c) {
          if (i + 1 >= len) break;
          i += 2;
          continue;
        }
        if (ch === q) {
          if (src.charCodeAt(i + 1) === q) {
            i += 2;
            continue;
          }
          i++;
          closed = true;
          break;
        }
        i++;
      }
      if (!closed) {
        return fail(
          start,
          'SQL_UNTERMINATED_IDENTIFIER',
          `Unterminated quoted identifier missing closing ${String.fromCharCode(q)}.`,
        );
      }
      const err = pushToken({ kind: 'ident-quoted', raw: src.slice(start, i), offset: start });
      if (err) return err;
      continue;
    }

    // Parameter placeholders: ?, $1, :name, @var, @@sysvar
    if (code === 0x3f /* ? */) {
      const err = pushToken({ kind: 'placeholder', raw: '?', offset: i });
      if (err) return err;
      i++;
      continue;
    }
    if (code === 0x24 /* $ */ && isDigit(src.charCodeAt(i + 1))) {
      const start = i;
      i++;
      while (i < len && isDigit(src.charCodeAt(i))) i++;
      const err = pushToken({ kind: 'placeholder', raw: src.slice(start, i), offset: start });
      if (err) return err;
      continue;
    }
    if (
      (code === 0x3a /* : */ && isIdentStart(src.charCodeAt(i + 1))) ||
      (code === 0x40 /* @ */ &&
        (isIdentStart(src.charCodeAt(i + 1)) ||
          (src.charCodeAt(i + 1) === 0x40 && isIdentStart(src.charCodeAt(i + 2)))))
    ) {
      const start = i;
      i += src.charCodeAt(i + 1) === 0x40 ? 2 : 1;
      while (i < len && isIdentPart(src.charCodeAt(i))) i++;
      const err = pushToken({ kind: 'placeholder', raw: src.slice(start, i), offset: start });
      if (err) return err;
      continue;
    }

    // Punctuation & paren balance tracking
    if (code === 0x28 /* ( */) {
      if (parenStack.length >= SQL_MAX_PAREN_DEPTH) {
        return fail(
          i,
          'INPUT_TOO_DEEP',
          `Parenthesis nesting exceeds ${SQL_MAX_PAREN_DEPTH.toLocaleString('en-US')} levels.`,
        );
      }
      parenStack.push(i);
      const err = pushToken({ kind: 'punct', raw: '(', offset: i });
      if (err) return err;
      i++;
      continue;
    }
    if (code === 0x29 /* ) */) {
      if (parenStack.length === 0) {
        return fail(
          i,
          'SQL_UNBALANCED_PARENS',
          'Unexpected closing parenthesis ")" without matching "(".',
        );
      }
      parenStack.pop();
      const err = pushToken({ kind: 'punct', raw: ')', offset: i });
      if (err) return err;
      i++;
      continue;
    }
    if (code === 0x2c || code === 0x3b || code === 0x2e) {
      const err = pushToken({ kind: 'punct', raw: src[i] ?? '', offset: i });
      if (err) return err;
      i++;
      continue;
    }

    // Numeric literals (decimal, scientific, hex 0x...)
    if (isDigit(code) || (code === 0x2e && isDigit(src.charCodeAt(i + 1)))) {
      const start = i;
      if (code === 0x30 && (src.charCodeAt(i + 1) === 0x78 || src.charCodeAt(i + 1) === 0x58)) {
        i += 2;
        while (i < len && /[0-9a-fA-F]/.test(src[i] ?? '')) i++;
      } else {
        while (i < len && isDigit(src.charCodeAt(i))) i++;
        if (src.charCodeAt(i) === 0x2e) {
          i++;
          while (i < len && isDigit(src.charCodeAt(i))) i++;
        }
        if (src.charCodeAt(i) === 0x65 || src.charCodeAt(i) === 0x45) {
          const next = src.charCodeAt(i + 1);
          if (
            isDigit(next) ||
            ((next === 0x2b || next === 0x2d) && isDigit(src.charCodeAt(i + 2)))
          ) {
            i += next === 0x2b || next === 0x2d ? 2 : 1;
            while (i < len && isDigit(src.charCodeAt(i))) i++;
          }
        }
      }
      const err = pushToken({ kind: 'number', raw: src.slice(start, i), offset: start });
      if (err) return err;
      continue;
    }

    // Unquoted words (keywords / identifiers)
    if (isIdentStart(code)) {
      const start = i;
      i++;
      const isPart = dialect === 'tsql' ? isTsqlNamePart : isIdentPart;
      while (i < len && isPart(src.charCodeAt(i))) i++;
      const err = pushToken({ kind: 'word', raw: src.slice(start, i), offset: start });
      if (err) return err;
      continue;
    }

    // Multi-character and single-character operators
    let matchedOp: string | null = null;
    for (const op of dialect === 'tsql' ? TSQL_MULTI_OPS : MULTI_OPS) {
      if (src.startsWith(op, i)) {
        matchedOp = op;
        break;
      }
    }
    if (matchedOp) {
      const err = pushToken({ kind: 'operator', raw: matchedOp, offset: i });
      if (err) return err;
      i += matchedOp.length;
      continue;
    }

    const ch = src[i] ?? '';
    const err = pushToken({ kind: 'operator', raw: ch, offset: i });
    if (err) return err;
    i++;
  }

  if (parenStack.length > 0) {
    const openAt = parenStack[parenStack.length - 1] ?? 0;
    return fail(
      openAt,
      'SQL_UNBALANCED_PARENS',
      'Unclosed opening parenthesis "(" before end of SQL.',
    );
  }

  return { ok: true, tokens, diagnostics, hadBom };
}
