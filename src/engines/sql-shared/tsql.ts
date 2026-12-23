/** SQL Server (T-SQL) rules: reserved words, and where the formatter starts lines and indents. */
import type { SqlToken } from './tokenizer';

/**
 * The reserved keywords of SQL Server. A database can have a case-sensitive collation, so only these
 * may change case: none of them can be a table or column name without brackets or quotes.
 * https://learn.microsoft.com/en-us/sql/t-sql/language-elements/reserved-keywords-transact-sql
 */
const RESERVED = new Set(
  `ADD ALL ALTER AND ANY AS ASC AUTHORIZATION BACKUP BEGIN BETWEEN BREAK BROWSE BULK BY CASCADE CASE
  CHECK CHECKPOINT CLOSE CLUSTERED COALESCE COLLATE COLUMN COMMIT COMPUTE CONSTRAINT CONTAINS
  CONTAINSTABLE CONTINUE CONVERT CREATE CROSS CURRENT CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP
  CURRENT_USER CURSOR DATABASE DBCC DEALLOCATE DECLARE DEFAULT DELETE DENY DESC DISK DISTINCT
  DISTRIBUTED DOUBLE DROP DUMP ELSE END ERRLVL ESCAPE EXCEPT EXEC EXECUTE EXISTS EXIT EXTERNAL FETCH
  FILE FILLFACTOR FOR FOREIGN FREETEXT FREETEXTTABLE FROM FULL FUNCTION GOTO GRANT GROUP HAVING
  HOLDLOCK IDENTITY IDENTITY_INSERT IDENTITYCOL IF IN INDEX INNER INSERT INTERSECT INTO IS JOIN KEY
  KILL LEFT LIKE LINENO LOAD MERGE NATIONAL NOCHECK NONCLUSTERED NOT NULL NULLIF OF OFF OFFSETS ON
  OPEN OPENDATASOURCE OPENQUERY OPENROWSET OPENXML OPTION OR ORDER OUTER OVER PERCENT PIVOT PLAN
  PRECISION PRIMARY PRINT PROC PROCEDURE PUBLIC RAISERROR READ READTEXT RECONFIGURE REFERENCES
  REPLICATION RESTORE RESTRICT RETURN REVERT REVOKE RIGHT ROLLBACK ROWCOUNT ROWGUIDCOL RULE SAVE
  SCHEMA SECURITYAUDIT SELECT SEMANTICKEYPHRASETABLE SEMANTICSIMILARITYDETAILSTABLE
  SEMANTICSIMILARITYTABLE SESSION_USER SET SETUSER SHUTDOWN SOME STATISTICS SYSTEM_USER TABLE
  TABLESAMPLE TEXTSIZE THEN TO TOP TRAN TRANSACTION TRIGGER TRUNCATE TRY_CONVERT TSEQUAL UNION UNIQUE
  UNPIVOT UPDATE UPDATETEXT USE USER VALUES VARYING VIEW WAITFOR WHEN WHERE WHILE WITH WITHIN
  WRITETEXT`.split(/\s+/),
);

/** Reserved words that are called like functions, so no space goes before the parenthesis. */
const FUNCTION_WORDS = new Set([
  'COALESCE',
  'CONTAINS',
  'CONTAINSTABLE',
  'CONVERT',
  'FREETEXT',
  'FREETEXTTABLE',
  'IDENTITY',
  'LEFT',
  'NULLIF',
  'OPENDATASOURCE',
  'OPENQUERY',
  'OPENROWSET',
  'OPENXML',
  'RAISERROR',
  'RIGHT',
  'TRY_CONVERT',
  'UPDATE',
]);

const LINE_START = new Set(
  `SELECT FROM WHERE HAVING VALUES SET FETCH WITH INSERT UPDATE DELETE CREATE ALTER DROP UNION
  INTERSECT EXCEPT GROUP ORDER JOIN LEFT RIGHT INNER FULL CROSS ON AND OR DECLARE EXEC EXECUTE IF ELSE
  BEGIN END WHILE PRINT RETURN USE MERGE OPTION TRUNCATE BREAK CONTINUE COMMIT ROLLBACK SAVE OPEN
  CLOSE DEALLOCATE RAISERROR WAITFOR GOTO GRANT REVOKE DENY WHEN`.split(/\s+/),
);

const JOIN_PREFIXES = new Set(['LEFT', 'RIGHT', 'FULL', 'INNER', 'CROSS', 'OUTER']);
const PERMISSION_WORDS = new Set(['GRANT', 'REVOKE', 'DENY']);
const TRANSACTION_WORDS = new Set(['TRAN', 'TRANSACTION', 'DISTRIBUTED', 'DIALOG', 'CONVERSATION']);

/** The word in upper case, the raw text of other tokens, or '' outside the script. */
function textAt(tokens: readonly SqlToken[], i: number): string {
  const t = tokens[i];
  if (!t) return '';
  return t.kind === 'word' ? t.raw.toUpperCase() : t.raw;
}

/** True for `OUTPUT inserted.id`, false for the parameter in `EXEC p @x OUTPUT`. */
function isOutputClause(tokens: readonly SqlToken[], i: number): boolean {
  return (
    textAt(tokens, i) === 'OUTPUT' &&
    (['INSERTED', 'DELETED'].includes(textAt(tokens, i + 1)) ||
      textAt(tokens, i + 1) === '$ACTION') &&
    [';', '.', ','].every((p) => textAt(tokens, i - 1) !== p)
  );
}

/** The statement `THROW;` or `THROW 50001, ...`. */
function isThrow(tokens: readonly SqlToken[], i: number): boolean {
  return (
    [';', 'CATCH'].includes(textAt(tokens, i - 1)) ||
    (tokens[i + 1]?.kind === 'number' && textAt(tokens, i - 1) !== '.')
  );
}

/** USING in `MERGE INTO target WITH (HOLDLOCK) AS t USING source`. */
function isMergeUsing(tokens: readonly SqlToken[], i: number): boolean {
  if (['MERGE', 'INTO', 'AS', '.'].includes(textAt(tokens, i - 1))) return false;
  for (let k = i - 1; k >= 0 && k >= i - 24; k--) {
    const word = textAt(tokens, k);
    if (word === 'MERGE') return true;
    if (word === ';' || word === 'ON' || word === 'SELECT') return false;
  }
  return false;
}

/** True when a word is certainly a keyword here, not a name. */
export function isTsqlKeyword(tokens: readonly SqlToken[], i: number): boolean {
  const word = textAt(tokens, i);
  if (RESERVED.has(word)) return true;
  const prev = textAt(tokens, i - 1);
  const next = textAt(tokens, i + 1);
  switch (word) {
    case 'APPLY':
      return prev === 'CROSS' || prev === 'OUTER';
    case 'USING':
      return isMergeUsing(tokens, i);
    case 'THROW':
      return isThrow(tokens, i);
    case 'TRY':
    case 'CATCH':
      return prev === 'BEGIN' || prev === 'END';
    case 'NEXT':
      return prev === 'FETCH';
    case 'MATCHED':
      return prev === 'WHEN' || (prev === 'NOT' && textAt(tokens, i - 2) === 'WHEN');
    case 'PARTITION':
      return next === 'BY';
    case 'OUTPUT':
      return isOutputClause(tokens, i);
    case 'OFFSET':
      return tokens[i + 1]?.kind === 'number' || tokens[i + 1]?.kind === 'placeholder';
    case 'ROW':
    case 'ROWS':
      return next === 'ONLY' || next === 'FETCH';
    case 'ONLY':
      return prev === 'ROW' || prev === 'ROWS';
    default:
      return false;
  }
}

export function tsqlSpaceBeforeParen(word: string): boolean {
  const upper = word.toUpperCase();
  return (RESERVED.has(upper) && !FUNCTION_WORDS.has(upper)) || upper === 'APPLY';
}

function startsLine(
  tokens: readonly SqlToken[],
  i: number,
  lastStart: string,
  inCase: boolean,
): boolean {
  const word = textAt(tokens, i);
  const prev = textAt(tokens, i - 1);
  const next = textAt(tokens, i + 1);
  if (isOutputClause(tokens, i)) return true;
  if (word === 'OUTER') return next === 'APPLY';
  if (word === 'OFFSET') return isTsqlKeyword(tokens, i);
  if (word === 'THROW') return isThrow(tokens, i);
  if (word === 'USING') return isMergeUsing(tokens, i);
  if (!LINE_START.has(word)) return false;
  if (PERMISSION_WORDS.has(prev)) return false;

  switch (word) {
    case 'JOIN':
      return !JOIN_PREFIXES.has(prev);
    case 'LEFT':
    case 'RIGHT':
      return next !== '(';
    case 'FROM':
      return prev !== 'DELETE' && !(prev === 'NEXT' && textAt(tokens, i - 2) === 'FETCH');
    case 'WITH':
      // `WITH (` holds table hints or options. A common table expression has a name first.
      return next !== '(';
    case 'ON':
      // `SET NOCOUNT ON` and `SET QUERY_STORE = ON` are switches, not join conditions.
      return lastStart !== 'SET' && prev !== '=';
    case 'OR':
      return prev !== 'CREATE';
    case 'ALTER':
      return !(prev === 'OR' && textAt(tokens, i - 2) === 'CREATE');
    case 'AND':
      return prev !== 'BETWEEN';
    case 'SET':
      return !(
        (prev === 'DELETE' || prev === 'UPDATE') &&
        textAt(tokens, i - 2) === 'ON' &&
        ['NULL', 'DEFAULT'].includes(next)
      );
    case 'INSERT':
    case 'UPDATE':
    case 'DELETE':
      return (
        !(word === 'UPDATE' && next === '(') && ![',', 'AFTER', 'FOR', 'OF', 'ON'].includes(prev)
      );
    case 'EXEC':
    case 'EXECUTE':
      return next !== 'AS' || prev !== 'WITH';
    case 'IF':
      // `ELSE IF`, and `DROP TABLE IF EXISTS name` as opposed to `IF EXISTS (SELECT ...)`.
      return prev !== 'ELSE' && !(next === 'EXISTS' && textAt(tokens, i + 2) !== '(');
    case 'USE':
      return prev !== '(' && prev !== ',';
    case 'OPTION':
      return prev !== 'CHECK';
    case 'WHEN':
    case 'ELSE':
    case 'END':
      return !inCase;
    default:
      return true;
  }
}

export interface TsqlLayout {
  /** 1 where a token starts a new line. */
  newline: Uint8Array;
  /** How many BEGIN blocks surround each token. */
  block: Uint32Array;
}

export function planTsqlLayout(tokens: readonly SqlToken[]): TsqlLayout {
  const newline = new Uint8Array(tokens.length + 2);
  const block = new Uint32Array(tokens.length + 2);
  const open: ('case' | 'begin')[] = [];
  let depth = 0;
  let lastStart = '';

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    block[i] = depth;
    if (tok.kind === 'batch') {
      open.length = 0;
      depth = 0;
      block[i] = 0;
      lastStart = '';
      continue;
    }
    if (tok.raw === ';') lastStart = '';
    if (tok.kind !== 'word' || tokens[i - 1]?.raw === '.') continue;

    const word = tok.raw.toUpperCase();
    const inCase = open.at(-1) === 'case';
    if (startsLine(tokens, i, lastStart, inCase)) {
      newline[i] = 1;
      lastStart = word;
    }
    const next = textAt(tokens, i + 1);
    if (word === 'CASE') {
      open.push('case');
    } else if (word === 'BEGIN' && !TRANSACTION_WORDS.has(next)) {
      open.push('begin');
      depth++;
      const first = next === 'TRY' || next === 'CATCH' ? i + 2 : i + 1;
      if (tokens[first]?.raw !== ';') newline[first] = 1;
    } else if (word === 'END' && next !== 'CONVERSATION') {
      if (open.pop() === 'begin') {
        depth--;
        block[i] = depth;
      }
    }
  }
  return { newline, block };
}
