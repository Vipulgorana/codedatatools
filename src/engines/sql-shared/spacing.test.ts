/** Spaces around operators, signs and function calls, and clause words that do not start a line. */
import { describe, expect, it } from 'vitest';
import { engine as format } from '../sql-format';
import { engine as minify } from '../sql-minify';
import type { SqlDialect } from './tokenizer';

const ctx = { progress: () => undefined };
const fmt = (sql: string, dialect: SqlDialect = 'standard') => {
  const res = format(sql, { dialect, keywordCase: 'preserve' }, ctx);
  expect(res.diagnostics).toEqual([]);
  const again = format(res.output ?? '', { dialect, keywordCase: 'preserve' }, ctx);
  expect(again.output, 'formatting twice changes nothing').toBe(res.output);
  return res.output;
};
const min = (sql: string, dialect: SqlDialect = 'standard') => minify(sql, { dialect }, ctx).output;

describe('SQL spacing', () => {
  it.each<[string, string, SqlDialect?]>([
    // Operators between two values
    ['select count(*)>2, (a+b)*2, (a)-1', 'select count(*) > 2, (a + b) * 2, (a) - 1'],
    ["select 'a'||'b'||f(x)||(c)", "select 'a' || 'b' || f(x) || (c)"],
    ['select "a"-1, "a">1', 'select "a" - 1, "a" > 1'],
    ['select `a`-1, (a)<=>null', 'select `a` - 1, (a) <=> null', 'mysql'],
    ["select 'a'+[b]+'c', [n]-1", "select 'a' + [b] + 'c', [n] - 1", 'tsql'],
    // A sign belongs to its value
    ['select dateadd(day,-30,x), - 5, a*-1', 'select dateadd(day, -30, x), -5, a * -1'],
    ['select case when a=-1 then -2 else +3 end', 'select case when a = -1 then -2 else +3 end'],
    ['select a-1, a - -1, 3-(-2)', 'select a - 1, a - -1, 3 - (-2)'],
    ['select a div -2, !a, ~a, @x:=-1', 'select a div -2, !a, ~a, @x := -1', 'mysql'],
    ['select a--1', 'select a - -1', 'mysql'],
    ['select @x-1, -@x, 5&~1', 'select @x - 1, -@x, 5 & ~1', 'tsql'],
    // A star that is not a multiplication
    ['select *, t.*, count(*), 2*3', 'select *, t.*, count(*), 2 * 3'],
    // PostgreSQL operators, casts and arrays stay in one piece
    ['select a@@ b, a<->b, a-|-b', 'select a @@ b, a <-> b, a -|- b', 'postgresql'],
    ['select a!~~b, |/25, @ -5', 'select a !~~ b, |/25, @ -5', 'postgresql'],
    ['select 1::int, (a)::text, a::int[]', 'select 1::int, (a)::text, a::int[]', 'postgresql'],
    [
      "select a[1], a[-1], a[1:2], array[1,2], a->'b'->>'c'",
      "select a[1], a[-1], a[1:2], array[1, 2], a->'b'->>'c'",
      'postgresql',
    ],
    // Functions named like a clause word. MySQL rejects a space in `CAST (`.
    ['select cast(a as int), left(a,3)', 'select cast(a as int), left(a, 3)'],
    [
      "select right(a,1), replace(a,'b','c'), insert(a,1,2,'x')",
      "select right(a, 1), replace(a, 'b', 'c'), insert(a, 1, 2, 'x')",
      'mysql',
    ],
    ['select if(a>1,-1,2)', 'select if(a > 1, -1, 2)', 'mysql'],
    ['if (a>1) then', 'if (a > 1) then', 'mysql'],
  ])('formats %s', (sql, expected, dialect) => {
    expect(fmt(sql, dialect)).toBe(expected);
  });

  it.each<[string, string, SqlDialect?]>([
    [
      'select a from t where b between 1 and 2 and c between -1 and 5 or d',
      'select a\nfrom t\nwhere b between 1 and 2\nand c between -1 and 5\nor d',
    ],
    [
      'select a from t where b between (case when c and d then 1 end) and 2 and e',
      'select a\nfrom t\nwhere b between (case when c\n  and d then 1 end) and 2\nand e',
    ],
    [
      'select a from t where b between 1 and 2 and c = 3',
      'select a\nfrom t\nwhere b between 1 and 2\nand c = 3',
      'tsql',
    ],
    [
      'select extract(year from d) from t where a is distinct from b',
      'select extract(year from d)\nfrom t\nwhere a is distinct from b',
    ],
    [
      'select a from t right outer join u on true natural left join v',
      'select a\nfrom t\nright outer join u\non true\nnatural left join v',
    ],
    [
      'insert into t values (1) on duplicate key update a=values(a)+1',
      'insert into t\nvalues (1)\non duplicate key update a = values(a) + 1',
      'mysql',
    ],
  ])('starts lines at clauses only: %s', (sql, expected, dialect) => {
    expect(fmt(sql, dialect)).toBe(expected);
  });

  it('keeps comments apart from operators', () => {
    expect(fmt('select a -- c\n-1, b*/* x */2')).toBe('select a -- c\n- 1, b * /* x */ 2');
  });

  it('minifies without adding spaces that only help the reader', () => {
    expect(min('select count(*)>2, (a)*-1, cast(a as int) from t where b=-1')).toBe(
      'select count(*)> 2, (a)* -1, cast(a as int) from t where b = -1',
    );
  });
});
