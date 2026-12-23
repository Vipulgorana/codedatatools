/** Which SQL tokens get a space between them, and which clause words stay on the current line. */
import { SQL_CLAUSE_KEYWORDS, type SqlDialect, type SqlToken } from './tokenizer';
import { tsqlSpaceBeforeParen } from './tsql';

/** The operator applies to what follows it, like the minus in `-1`. */
const UNARY = 1;
/** A value ends here, so an operator after it joins two values. */
const ENDS_VALUE = 2;
/** Written against the operator before it, like the second `@` in `@@`. */
const JOINED = 4;

const UNARY_OPERATORS = new Set(['-', '+', '~', '!', '@', '|', '||', '#']);
const ARROWS = new Set(['->', '->>', '#>', '#>>']);

/** Words that are followed by a value, so a minus after them is a sign. */
const BEFORE_VALUE = new Set(
  `SELECT WHERE AND OR NOT BETWEEN SYMMETRIC THEN ELSE WHEN CASE LIKE ILIKE IN BY ON HAVING LIMIT
  RETURN RETURNING DISTINCT ALL ANY SOME AS IS SET VALUES USING FROM DEFAULT PRINT TOP ESCAPE INTERVAL
  UNION EXCEPT INTERSECT IF ELSIF ELSEIF WHILE UNTIL`.split(/\s+/),
);
const MYSQL_BEFORE_VALUE = new Set(['DIV', 'MOD', 'XOR', 'REGEXP', 'RLIKE']);

/** Clause words that are functions when a parenthesis follows. MySQL rejects `CAST (`. */
const FUNCTION_WORDS = new Set(['CAST', 'INSERT', 'LEFT', 'REPLACE', 'RIGHT', 'TRUNCATE']);

const isWordLike = (t: SqlToken): boolean =>
  t.kind === 'word' || t.kind === 'number' || t.kind === 'placeholder';

const isOp = (t: SqlToken | undefined, raw: string): boolean =>
  t?.kind === 'operator' && t.raw === raw;

/** The word in upper case, the raw text of other tokens, or '' outside the script. */
export function sqlTextAt(tokens: readonly SqlToken[], i: number): string {
  const t = tokens[i];
  if (!t) return '';
  return t.kind === 'word' ? t.raw.toUpperCase() : t.raw;
}

function touches(prev: SqlToken, next: SqlToken): boolean {
  return prev.offset + prev.raw.length === next.offset;
}

/**
 * True when two operators written together must stay together. PostgreSQL has many operators that the
 * tokenizer reads in parts (`@@`, `<->`, `-|-`). A sign is separate, as in `a=-1`, except in PostgreSQL
 * after one of the characters that make `-` part of the operator name:
 * https://www.postgresql.org/docs/current/sql-syntax-lexical.html#SQL-SYNTAX-OPERATORS
 */
function staysJoined(group: string, next: string, dialect: SqlDialect): boolean {
  if (next === '-' || next === '+') return dialect === 'postgresql' && /[~!@#%^&|`?]/.test(group);
  if (next === '~' || next === '!') {
    return (dialect !== 'mysql' && dialect !== 'tsql') || group === next;
  }
  return true;
}

/** Reads the role of every operator once, from left to right. */
export function planSqlSpacing(tokens: readonly SqlToken[], dialect: SqlDialect): Uint8Array {
  const roles = new Uint8Array(tokens.length);
  let afterValue = false;
  let group = '';
  let last: SqlToken | undefined;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    if (tok.kind === 'comment-line' || tok.kind === 'comment-block') {
      last = tok;
      continue;
    }
    let role = 0;
    if (tok.kind === 'operator' && tok.raw !== '[' && tok.raw !== ']') {
      const joined =
        last?.kind === 'operator' &&
        last.raw !== '[' &&
        last.raw !== ']' &&
        touches(last, tok) &&
        staysJoined(group, tok.raw, dialect);
      if (joined) {
        role = JOINED | ((roles[i - 1] ?? 0) & UNARY);
        group += tok.raw;
        afterValue = false;
      } else if (tok.raw === '*' && !afterValue) {
        // `SELECT *` and `count(*)`, not a multiplication
        role = ENDS_VALUE;
        group = tok.raw;
        afterValue = true;
      } else {
        if (!afterValue && UNARY_OPERATORS.has(tok.raw)) role = UNARY;
        group = tok.raw;
        afterValue = false;
      }
    } else {
      if (tok.kind === 'word') {
        const word = tok.raw.toUpperCase();
        afterValue =
          last?.raw === '.' ||
          !(BEFORE_VALUE.has(word) || (dialect === 'mysql' && MYSQL_BEFORE_VALUE.has(word)));
      } else {
        afterValue = tok.kind === 'punct' ? tok.raw === ')' : tok.raw !== '[';
        if (tok.kind === 'batch') afterValue = false;
      }
      if (afterValue) role = ENDS_VALUE;
    }
    roles[i] = role;
    last = tok;
  }
  return roles;
}

/** `VALUES(col)` in MySQL's ON DUPLICATE KEY UPDATE, as opposed to the VALUES clause. */
function isValuesFunction(tokens: readonly SqlToken[], i: number, dialect: SqlDialect): boolean {
  const prev = tokens[i - 1];
  return (
    dialect === 'mysql' &&
    sqlTextAt(tokens, i + 1) === '(' &&
    (prev?.kind === 'operator' || prev?.raw === '(' || prev?.raw === ',')
  );
}

function spaceBeforeParen(tokens: readonly SqlToken[], i: number, dialect: SqlDialect): boolean {
  const word = sqlTextAt(tokens, i);
  if (dialect === 'tsql') return tsqlSpaceBeforeParen(word);
  if (FUNCTION_WORDS.has(word)) return false;
  if (word === 'VALUES') return !isValuesFunction(tokens, i, dialect);
  if (word === 'IF') {
    // The statement `IF (a > 1) THEN`, as opposed to the function `IF(a > 1, 'x', 'y')`
    return ['', ';', 'BEGIN', 'THEN', 'ELSE', 'END'].includes(sqlTextAt(tokens, i - 1));
  }
  return SQL_CLAUSE_KEYWORDS.has(word);
}

/**
 * True when a space goes between token `i - 1` and token `i`. `compact` (the minifier) leaves out the
 * spaces around an operator that only help the reader.
 */
export function needsSqlSpace(
  tokens: readonly SqlToken[],
  i: number,
  roles: Uint8Array,
  dialect: SqlDialect,
  compact: boolean,
): boolean {
  const prev = tokens[i - 1];
  const next = tokens[i];
  if (!prev || !next || prev.kind === 'comment-line') return false;
  if (prev.kind === 'punct' && (prev.raw === '(' || prev.raw === '.')) return false;
  if (next.kind === 'punct' && next.raw !== '(') return false;
  if (prev.kind === 'comment-block') return true;
  if (next.kind === 'comment-block' || next.kind === 'comment-line') return true;
  if (next.raw === '(' && next.kind === 'punct') {
    if (prev.kind === 'ident-quoted') return false;
    if (prev.kind === 'word') return spaceBeforeParen(tokens, i - 1, dialect);
  }
  if (prev.kind !== 'operator' && next.kind !== 'operator') return true;

  if (isOp(prev, '[') || isOp(next, ']')) return false;
  if (isOp(next, '[')) {
    // `a[1]` and `int[]`, but `SELECT [name]`
    return (
      !touches(prev, next) ||
      prev.raw === ',' ||
      (prev.kind === 'word' && SQL_CLAUSE_KEYWORDS.has(prev.raw.toUpperCase()))
    );
  }
  const prevRole = roles[i - 1] ?? 0;
  const nextRole = roles[i] ?? 0;
  if (nextRole & JOINED) return false;
  if (
    prev.kind === 'operator' &&
    next.kind === 'operator' &&
    !isOp(prev, ']') &&
    !(prevRole & ENDS_VALUE && next.raw === '::')
  ) {
    return true;
  }
  if (isOp(prev, '::') || isOp(next, '::')) return false;
  if (isOp(prev, ':') || isOp(next, ':')) return !touches(prev, next);
  if (prev.kind === 'operator' && ARROWS.has(prev.raw) && !(prevRole & JOINED)) return false;
  if (next.kind === 'operator' && ARROWS.has(next.raw)) return false;
  if (prev.kind === 'operator' && prevRole & UNARY) {
    // `@x`, `#x` and `<@x` would be read as something else
    return !/^[-+~!|/]+$/.test(prev.raw);
  }
  if (!compact) return true;
  return isWordLike(prev) || isWordLike(next) || next.kind === 'string';
}

/**
 * Marks clause words that do not start a clause: the AND of `BETWEEN 1 AND 2`, and the FROM of
 * `EXTRACT(year FROM d)` and `IS DISTINCT FROM`.
 */
export function planSqlInlineWords(tokens: readonly SqlToken[]): Uint8Array {
  const inline = new Uint8Array(tokens.length);
  interface Scope {
    kind: 'top' | 'paren' | 'case';
    between: number;
    query: boolean;
  }
  let scope: Scope = { kind: 'top', between: 0, query: true };
  const outer: Scope[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    if (tok.kind === 'punct') {
      if (tok.raw === '(') {
        outer.push(scope);
        scope = { kind: 'paren', between: 0, query: false };
      } else if (tok.raw === ')') {
        while (scope.kind === 'case') scope = outer.pop() ?? scope;
        if (scope.kind === 'paren') scope = outer.pop() ?? scope;
      } else if (tok.raw === ';') {
        scope.between = 0;
      }
      continue;
    }
    if (tok.kind !== 'word' || tokens[i - 1]?.raw === '.') continue;
    switch (tok.raw.toUpperCase()) {
      case 'CASE':
        if (sqlTextAt(tokens, i - 1) === 'END') break; // `END CASE;` in a MySQL procedure
        outer.push(scope);
        scope = { kind: 'case', between: 0, query: scope.query };
        break;
      case 'END':
        if (scope.kind === 'case') scope = outer.pop() ?? scope;
        break;
      case 'BETWEEN':
        scope.between++;
        break;
      case 'AND':
        if (scope.between > 0) {
          scope.between--;
          inline[i] = 1;
        }
        break;
      case 'SELECT':
      case 'DELETE':
      case 'UPDATE':
        scope.query = true;
        scope.between = 0;
        break;
      case 'FROM':
        if (
          !scope.query ||
          (sqlTextAt(tokens, i - 1) === 'DISTINCT' &&
            ['IS', 'NOT'].includes(sqlTextAt(tokens, i - 2)))
        ) {
          inline[i] = 1;
        }
        break;
    }
  }
  return inline;
}

/** Clause words of the dialects without their own layout rules that continue the line before them. */
export function continuesSqlLine(
  tokens: readonly SqlToken[],
  i: number,
  dialect: SqlDialect,
): boolean {
  const word = sqlTextAt(tokens, i);
  const prev = sqlTextAt(tokens, i - 1);
  const next = sqlTextAt(tokens, i + 1);
  switch (word) {
    case 'LEFT':
    case 'RIGHT':
      return next === '(' || prev === 'NATURAL';
    case 'INNER':
    case 'FULL':
      return prev === 'NATURAL';
    case 'JOIN':
      return ['LEFT', 'RIGHT', 'INNER', 'FULL', 'CROSS', 'NATURAL', 'OUTER'].includes(prev);
    case 'FROM':
      return prev === 'DELETE';
    case 'OR':
      return prev === 'CREATE';
    case 'VALUES':
      return isValuesFunction(tokens, i, dialect);
    case 'WITH':
      return next === 'TIME' || next === 'LOCAL';
    case 'SET':
      return (
        (prev === 'DELETE' || prev === 'UPDATE') &&
        sqlTextAt(tokens, i - 2) === 'ON' &&
        ['NULL', 'DEFAULT'].includes(next)
      );
    case 'INSERT':
    case 'UPDATE':
    case 'DELETE':
      return (
        (word === 'INSERT' && next === '(') ||
        (word === 'UPDATE' && prev === 'KEY') ||
        ['ON', 'DO', 'FOR', 'BEFORE', 'AFTER'].includes(prev)
      );
    default:
      return false;
  }
}
