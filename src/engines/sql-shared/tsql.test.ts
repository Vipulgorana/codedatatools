/**
 * SQL Server dialect. Expected values follow the Transact-SQL reference on learn.microsoft.com:
 * database identifiers, reserved keywords, nested block comments and the GO command.
 */
import { describe, expect, it } from 'vitest';
import { engine as format, type SqlFormatOptions } from '../sql-format';
import { engine as minify } from '../sql-minify';
import { tokenizeSql } from './tokenizer';

const ctx = { progress: () => undefined };
const fmt = (sql: string, options: SqlFormatOptions = {}) => {
  const res = format(sql, { dialect: 'tsql', ...options }, ctx);
  expect(res.diagnostics).toEqual([]);
  const again = format(res.output ?? '', { dialect: 'tsql', ...options }, ctx);
  expect(again.output, 'formatting twice changes nothing').toBe(res.output);
  return res.output ?? '';
};
const min = (sql: string, removeComments = true) =>
  minify(sql, { dialect: 'tsql', removeComments }, ctx).output;
const raws = (sql: string) => {
  const res = tokenizeSql(sql, 'tsql');
  if (!res.ok) throw new Error(res.diagnostics[0]?.code);
  return res.tokens.map((t) => t.raw);
};

describe('SQL Server names, values and operators', () => {
  it.each([
    ['[Order  Details]', ['[Order  Details]']],
    ["[it's ]] -- x]", ["[it's ]] -- x]"]],
    ['#temp ##shared', ['#temp', '##shared']],
    ['@days @@ROWCOUNT @1', ['@days', '@@ROWCOUNT', '@1']],
    ['$action $12.50 $.5', ['$action', '$12.50', '$.5']],
    ["N'O''Brien' 'C:\\'", ["N'O''Brien'", "'C:\\'"]],
    ['a<@b', ['a', '<', '@b']],
    ['a!<b !> c ^= 1', ['a', '!<', 'b', '!>', 'c', '^=', '1']],
    ['/* a /* b */ c */ 1', ['/* a /* b */ c */', '1']],
  ])('reads %s', (sql, expected) => {
    expect(raws(sql)).toEqual(expected);
  });

  it('keeps names, variables and money values in one piece', () => {
    const sql = 'select [a  b],#t.id,@@rowcount,$action,$12.50 from ##g where x<@max';
    expect(fmt(sql)).toBe(
      'SELECT [a  b], #t.id, @@rowcount, $action, $12.50\nFROM ##g\nWHERE x < @max',
    );
    expect(min(sql)).toBe(
      'select [a  b], #t.id, @@rowcount, $action, $12.50 from ##g where x < @max',
    );
  });

  it('reports an open bracket and an open nested comment', () => {
    expect(format('select [id', { dialect: 'tsql' }, ctx).diagnostics[0]).toMatchObject({
      code: 'SQL_UNTERMINATED_IDENTIFIER',
      column: 8,
    });
    expect(format('/* a /* b */ select 1', { dialect: 'tsql' }, ctx).diagnostics[0]?.code).toBe(
      'SQL_UNTERMINATED_COMMENT',
    );
  });

  it('leaves the other dialects as they were', () => {
    const res = tokenizeSql('[a] #t\nGO', 'standard');
    expect(res.ok && res.tokens.map((t) => t.raw)).toEqual(['[', 'a', ']', '#', 't', 'GO']);
  });
});

describe('GO', () => {
  const script = 'use db\ngo\nselect 1 -- one\n  GO 5 -- five times\nselect 2;\nGO';

  it('stays alone on its line when formatting', () => {
    expect(fmt(script)).toBe('USE db\nGO\n\nSELECT 1 -- one\nGO 5\n\n-- five times\nSELECT 2;\nGO');
    expect(fmt(script, { keywordCase: 'preserve' })).toContain('\ngo\n');
  });

  it('stays alone on its line when minifying', () => {
    expect(min(script)).toBe('use db\ngo\nselect 1\nGO 5\nselect 2;\nGO');
    expect(min(script, false)).toBe(
      'use db\ngo\nselect 1 -- one\nGO 5\n-- five times\nselect 2;\nGO',
    );
  });

  it('is a separator after a block comment, and keeps a wrong semicolon', () => {
    expect(fmt('select 1\n/* end */ go;\nselect 2')).toBe('SELECT 1 /* end */\nGO;\n\nSELECT 2');
  });

  it('is an ordinary word elsewhere', () => {
    expect(fmt("select 1 go\nselect '\nGO\n', go.id\nfrom go")).toBe(
      "SELECT 1 go\nSELECT '\nGO\n', go.id\nFROM go",
    );
    expect(raws('/*\nGO\n*/ select 1')).toEqual(['/*\nGO\n*/', 'select', '1']);
  });
});

describe('SQL Server layout', () => {
  it('starts a line for statements without semicolons and indents blocks', () => {
    expect(
      fmt(
        "create or alter proc dbo.p @n int as begin set nocount on declare @x int = 1 if @n=1 begin exec q @x output end else print N'no' begin try begin tran delete from t commit end try begin catch if @@trancount>0 rollback; throw; end catch end",
      ),
    ).toBe(`CREATE OR ALTER PROC dbo.p @n int AS
BEGIN
  SET nocount ON
  DECLARE @x int = 1
  IF @n = 1
  BEGIN
    EXEC q @x output
  END
  ELSE
  PRINT N'no'
  BEGIN TRY
    BEGIN TRAN
    DELETE FROM t
    COMMIT
  END TRY
  BEGIN CATCH
    IF @@trancount > 0
    ROLLBACK;
    THROW;
  END CATCH
END`);
  });

  it('lays out TOP, hints, APPLY, CASE and paging', () => {
    expect(
      fmt(
        'select top (5) left(c.name,3) n, case when a=1 then 2 else 3 end k from c with (nolock) outer apply dbo.f(c.id) f order by 1 offset 0 rows fetch next 5 rows only option (recompile)',
      ),
    ).toBe(`SELECT TOP (5) LEFT(c.name, 3) n, CASE WHEN a = 1 THEN 2 ELSE 3 END k
FROM c WITH (nolock)
OUTER APPLY dbo.f(c.id) f
ORDER BY 1
OFFSET 0 ROWS
FETCH NEXT 5 ROWS ONLY
OPTION (recompile)`);
  });

  it('lays out MERGE with OUTPUT', () => {
    expect(
      fmt(
        'merge into t using s on t.id=s.id when matched then update set t.a+=1 when not matched then insert (id) values (s.id) output $action, inserted.id;',
      ),
    ).toBe(`MERGE INTO t
USING s
ON t.id = s.id
WHEN MATCHED THEN
UPDATE
SET t.a += 1
WHEN NOT MATCHED THEN
INSERT (id)
VALUES (s.id)
OUTPUT $action, inserted.id;`);
  });

  it('changes the case of reserved words only, because names can be case-sensitive', () => {
    expect(fmt('select offset, limit, start, output, rows, [from], t.[key], t.next from t')).toBe(
      'SELECT offset, limit, start, output, rows, [from], t.[key], t.next\nFROM t',
    );
    expect(fmt('SELECT Offset FROM T', { keywordCase: 'lower' })).toBe('select Offset\nfrom T');
  });

  it('keeps DROP ... IF EXISTS together and separates IF EXISTS (...)', () => {
    expect(fmt('drop table if exists #a if exists (select 1) print 1')).toBe(
      'DROP TABLE IF EXISTS #a\nIF EXISTS (\n  SELECT 1)\nPRINT 1',
    );
  });
});

it('never changes tokens or batches for random scripts', () => {
  const parts =
    "SELECT|FROM|BEGIN|END|CASE|ELSE|IF|TRY|CATCH|TRAN|;|,|.|(|)|GO|GO 2|GO;|[a b]|#t|@x|@@y|$1.5|$action|N'z'|-|+|=|<|!|*|/|--c|/*c*/|/*a/*b*/*/|\n|\n|\n|x|1|SET|ON|OUTPUT|inserted|MERGE|USING|WITH|AS".split(
      '|',
    );
  let seed = 7;
  const rand = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  let compared = 0;
  for (let run = 0; run < 4000; run++) {
    const sql = Array.from({ length: 3 + rand(25) }, () => parts[rand(parts.length)]).join(' ');
    const before = tokenizeSql(sql, 'tsql');
    if (!before.ok) continue;
    const res = format(sql, { dialect: 'tsql', keywordCase: 'preserve' }, ctx);
    if (!res.ok) continue; // refused by the engine's own check instead of returning changed SQL
    compared++;
    const after = tokenizeSql(res.output ?? '', 'tsql');
    expect(after.ok && after.tokens.map((t) => [t.kind, t.raw]), sql).toEqual(
      before.tokens.map((t) => [t.kind, t.raw]),
    );
  }
  expect(compared).toBeGreaterThan(500);
});
