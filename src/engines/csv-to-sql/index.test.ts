import { describe, expect, it } from 'vitest';
import { engine, type CsvToSqlOptions } from './index';

const ctx = { progress: () => undefined };

const sql = (input: string, options?: CsvToSqlOptions) => engine(input, options, ctx);

describe('CSV to SQL', () => {
  it('chooses types and keeps leading zeros', () => {
    const out = sql('id,zip,price,day\n1,02139,2.50,2025-11-03\n2,10001,,2025-02-30').output;
    expect(out).toContain('"id" integer NOT NULL');
    expect(out).toContain('"zip" text NOT NULL');
    expect(out).toContain('"price" numeric,');
    expect(out).toContain('"day" text NOT NULL');
    expect(out).toContain("(2, '10001', NULL, '2025-02-30')");
  });
  it('quotes for each database', () => {
    const input = "na`me]\nO'Neil \\ x";
    expect(sql(input, { dialect: 'mysql' }).output).toContain("('O''Neil \\\\ x')");
    expect(sql(input, { dialect: 'mysql' }).output).toContain('`na``me]`');
    expect(sql(input, { dialect: 'sqlserver' }).output).toContain("(N'O''Neil \\ x')");
    expect(sql(input, { dialect: 'sqlserver' }).output).toContain('[na`me]]]');
    expect(sql('a\ntrue', { dialect: 'sqlite' }).output).toContain('(1)');
  });
  it('splits long inserts', () => {
    const out = sql(`n\n${'1\n'.repeat(1001)}`, { createTable: false }).output ?? '';
    expect(out.match(/INSERT INTO/g)).toHaveLength(3);
  });
  it('names uneven rows, double names and broken quotes', () => {
    expect(sql('a,b\n1').diagnostics[0]?.code).toBe('SQL_UNEVEN_ROW');
    expect(sql('a,A\n1,2').diagnostics[0]?.code).toBe('SQL_COLUMN_RENAMED');
    expect(sql('a\n"x').diagnostics[0]?.code).toBe('CSV_UNTERMINATED_QUOTE');
    expect(sql('\n\n').diagnostics[0]?.code).toBe('CSV_NO_RECORDS');
  });
});
