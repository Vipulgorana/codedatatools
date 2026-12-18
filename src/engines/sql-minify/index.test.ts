import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tokenizeSql } from '../sql-shared/tokenizer';
import { engine, SQL_MINIFIER_ERROR_CODES, SQL_MINIFIER_WARNING_CODES } from './index';

const ctx = { progress: () => undefined };

describe('sql-minify', () => {
  it('removes whitespace and ordinary comments while keeping optimizer hints and MySQL executable comments', () => {
    const mysql = `
      -- regular comment removed
      # hash comment removed
      /* block comment removed */
      SELECT /*+ INDEX(o idx_cust) */ /*!40001 SQL_NO_CACHE */ o.id, '  keep  spaces  '
      FROM \`orders\` o
      WHERE o.amount > 10 AND o.tenant = ?;
      SELECT 1 -- keep trailing comment test
    `;
    const res = engine(mysql, { dialect: 'mysql', removeComments: true }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok || !res.output) return;
    expect(res.output).not.toContain('regular comment removed');
    expect(res.output).not.toContain('hash comment removed');
    expect(res.output).not.toContain('block comment removed');
    expect(res.output).toContain('/*+ INDEX(o idx_cust) */');
    expect(res.output).toContain('/*!40001 SQL_NO_CACHE */');
    expect(res.output).toContain("'  keep  spaces  '");

    // When removeComments is false, line comments preserve a newline boundary so subsequent SQL is never swallowed!
    const kept = engine(
      'SELECT 1 -- inline note\nFROM tbl;',
      { dialect: 'standard', removeComments: false },
      ctx,
    );
    expect(kept.ok).toBe(true);
    expect(kept.output).toBe('SELECT 1 -- inline note\nFROM tbl;');
    const reParsed = tokenizeSql(kept.output ?? '', 'standard');
    expect(reParsed.ok && reParsed.tokens.map((t) => t.raw)).toEqual([
      'SELECT',
      '1',
      '-- inline note',
      'FROM',
      'tbl',
      ';',
    ]);
  });

  it('prevents operator pasting and preserves PostgreSQL dollar quotes verbatim', () => {
    const pg =
      'SELECT 1 - - 2, payload::jsonb, $body$line 1\n  line 2$body$ FROM tbl WHERE a != b;';
    const res = engine(pg, { dialect: 'postgresql', removeComments: true }, ctx);
    expect(res.ok).toBe(true);
    expect(res.output).toContain('1 - - 2');
    expect(res.output).toContain('$body$line 1\n  line 2$body$');
    const parsed = tokenizeSql(res.output ?? '', 'postgresql');
    const orig = tokenizeSql(pg, 'postgresql');
    expect(parsed.ok && orig.ok).toBe(true);
    if (parsed.ok && orig.ok) {
      expect(parsed.tokens.map((t) => t.raw)).toEqual(orig.tokens.map((t) => t.raw));
    }

    const md = readFileSync('src/content/tools/sql-minifier.md', 'utf8');
    for (const code of [...SQL_MINIFIER_ERROR_CODES, ...SQL_MINIFIER_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
