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

  // The rules below were found by running the SQL on PostgreSQL, MySQL, MariaDB and SQL Server.
  it('keeps fractions of a second and writes seconds', () => {
    const out = sql('t\n2025-01-01T10:00\n2025-01-01 10:00:00.25', { dialect: 'mysql' }).output;
    expect(out).toContain('DATETIME(2)');
    expect(out).toContain("('2025-01-01 10:00:00')");
    expect(sql('t\n2025-01-01 10:00', { dialect: 'sqlserver' }).output).toContain(
      "('2025-01-01T10:00:00')",
    );
  });
  it('cuts names that a database would refuse or cut itself', () => {
    const long = 'n'.repeat(80);
    const result = sql(`${long}1,${long}2\n1,2`);
    expect(result.output).toContain(`"${'n'.repeat(63)}" integer`);
    expect(result.output).toContain(`"${'n'.repeat(61)}_2" integer`);
    expect(result.diagnostics[0]?.code).toBe('SQL_COLUMN_RENAMED');
    expect(sql('a🚀\n1', { dialect: 'mysql' }).output).toContain('`a_`');
  });
  it('uses TEXT in MySQL when the columns do not fit into one row', () => {
    const row = Array.from({ length: 30 }, () => 'w'.repeat(1000)).join(',');
    const head = Array.from({ length: 30 }, (_, i) => `c${i}`).join(',');
    expect(sql(`${head}\n${row}`, { dialect: 'mysql' }).output).toContain('`c0` TEXT');
  });
  it('warns about tables that are too wide', () => {
    const head = Array.from({ length: 400 }, (_, i) => `c${i}`).join(',');
    const row = Array.from({ length: 400 }, () => 'q'.repeat(300)).join(',');
    for (const dialect of ['mysql', 'sqlserver'] as const)
      expect(sql(`${head}\n${row}`, { dialect }).diagnostics.map((d) => d.code)).toContain(
        'SQL_TABLE_TOO_WIDE',
      );
  });
  it('removes zero characters and protects a backslash before a line break', () => {
    const result = sql('a\nx\u0000y');
    expect(result.output).toContain("('xy')");
    expect(result.diagnostics[0]?.code).toBe('SQL_NUL_REMOVED');
    expect(sql('a\n"b\\\nc"', { dialect: 'sqlserver' }).output).toContain("(N'b\\\\\n\nc')");
  });
  it('keeps long decimals exact in SQLite', () => {
    expect(sql('d\n1234567890.1234567', { dialect: 'sqlite' }).output).toContain(
      "('1234567890.1234567')",
    );
  });
});
