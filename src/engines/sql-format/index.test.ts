import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SQL_MAX_PAREN_DEPTH, tokenizeSql } from '../sql-shared/tokenizer';
import { engine, SQL_FORMATTER_ERROR_CODES, SQL_FORMATTER_WARNING_CODES } from './index';

const ctx = { progress: () => undefined };

describe('sql-format', () => {
  it('formats standard SQL clauses and preserves verbatim tokens, literals, and placeholders', () => {
    const raw =
      "select u.id, 'select from where''s' as note, :tenant_id, ? from \"Order\" u join items i on u.id = i.order_id where u.status <> 'closed' order by u.id desc;";
    const res = engine(raw, { dialect: 'standard', indent: '2', keywordCase: 'upper' }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok || !res.output) return;
    expect(res.output).toContain("'select from where''s'");
    expect(res.output).toContain(':tenant_id');
    expect(res.output).toContain('"Order"');
    expect(res.output).toContain('<>');
    // Idempotence
    expect(
      engine(res.output, { dialect: 'standard', indent: '2', keywordCase: 'upper' }, ctx).output,
    ).toBe(res.output);

    const t1 = tokenizeSql(raw, 'standard');
    const t2 = tokenizeSql(res.output, 'standard');
    expect(t1.ok && t2.ok).toBe(true);
    if (t1.ok && t2.ok) {
      expect(t2.tokens.map((t) => [t.kind, t.raw.toLowerCase()])).toEqual(
        t1.tokens.map((t) => [t.kind, t.raw.toLowerCase()]),
      );
    }
  });

  it('handles PostgreSQL dollar-quoting, nested block comments, JSONB operators, and casts safely', () => {
    const pg =
      "/* outer /* nested */ comment */ CREATE FUNCTION fn(p $1) RETURNS text AS $fn$BEGIN RETURN 'SELECT 1'; END;$fn$ LANGUAGE plpgsql; SELECT payload->>'k', $2::int FROM events WHERE meta @> '{\"a\":1}';";
    const res = engine(pg, { dialect: 'postgresql', keywordCase: 'preserve' }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok || !res.output) return;
    expect(res.output).toContain("$fn$BEGIN RETURN 'SELECT 1'; END;$fn$");
    expect(res.output).toContain('/* outer /* nested */ comment */');
    expect(res.output).toContain("->>'k'");
    expect(res.output).toContain('$2::int');
    expect(res.output).toContain('@>');
  });

  it('handles MySQL backticks, backslash escapes, hash comments, and executable comments safely', () => {
    const mysql =
      "/*!50001 SELECT /*+ INDEX(u idx_email) */ `user``name`, 'it\\'s ok' FROM `users` # hash\nWHERE active = 1 <=> @flag; */";
    const res = engine(mysql, { dialect: 'mysql', indent: '4' }, ctx);
    expect(res.ok).toBe(true);
    expect(res.output).toContain('/*!50001');
  });

  it('preserves MySQL statements cleanly outside executable block wrapper', () => {
    const mysql =
      "SELECT /*+ NO_RANGE_OPTIMIZATION(u) */ `id`, 'it\\'s ok' FROM `users` WHERE id = @uid # user filter\nAND active <=> 1;";
    const res = engine(mysql, { dialect: 'mysql', indent: '4' }, ctx);
    expect(res.ok).toBe(true);
    expect(res.output).toContain('/*+ NO_RANGE_OPTIMIZATION(u) */');
    expect(res.output).toContain('`id`');
    expect(res.output).toContain("'it\\'s ok'");
    expect(res.output).toContain('# user filter');
    expect(res.output).toContain('<=>');
  });

  it('rejects unterminated quotes/comments, unbalanced parens, and excessive paren depth cleanly', () => {
    expect(engine("SELECT 'unclosed", undefined, ctx).diagnostics[0]?.code).toBe(
      'SQL_UNTERMINATED_STRING',
    );
    expect(engine('SELECT $$open', { dialect: 'postgresql' }, ctx).diagnostics[0]?.code).toBe(
      'SQL_UNTERMINATED_DOLLAR_QUOTE',
    );
    expect(engine('SELECT /* open', undefined, ctx).diagnostics[0]?.code).toBe(
      'SQL_UNTERMINATED_COMMENT',
    );
    expect(engine('SELECT )', undefined, ctx).diagnostics[0]?.code).toBe('SQL_UNBALANCED_PARENS');
    expect(engine('SELECT (1', undefined, ctx).diagnostics[0]?.code).toBe('SQL_UNBALANCED_PARENS');

    const deep = '('.repeat(SQL_MAX_PAREN_DEPTH + 1) + '1' + ')'.repeat(SQL_MAX_PAREN_DEPTH + 1);
    expect(engine(deep, undefined, ctx).diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');

    const md = readFileSync('src/content/tools/sql-formatter.md', 'utf8');
    for (const code of [...SQL_FORMATTER_ERROR_CODES, ...SQL_FORMATTER_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
