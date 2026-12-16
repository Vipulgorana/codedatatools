import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CSV_MAX_DEPTH, engine, JSON_TO_CSV_ERROR_CODES, JSON_TO_CSV_WARNING_CODES } from './index';

const ctx = { progress: () => undefined };

/** Independent RFC 4180 parser for verifying generated CSV output. */
function parseCsvRfc4180(csv: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv.charAt(i);
    if (inQuotes) {
      if (ch === '"') {
        if (csv.charAt(i + 1) === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"' && cell.length === 0) {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && csv.charAt(i + 1) === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (inQuotes) throw new Error('Unclosed CSV quote');
  row.push(cell);
  rows.push(row);
  return rows;
}

describe('json-to-csv', () => {
  it('converts heterogeneous arrays of objects with left-to-right flattened columns and RFC 4180 quoting', () => {
    const input = JSON.stringify([
      { id: 1, user: { name: 'Ada "Lovelace"', city: 'London' }, note: 'line1\nline2, ok' },
      { id: 2, user: { name: 'Grace' }, role: 'admin', tags: ['a', 'b'] },
    ]);
    const res = engine(input, undefined, ctx);
    expect(res.ok).toBe(true);
    expect(res.diagnostics).toEqual([]);
    const table = parseCsvRfc4180(res.output ?? '', ',');
    expect(table).toEqual([
      ['id', 'user.name', 'user.city', 'note', 'role', 'tags'],
      ['1', 'Ada "Lovelace"', 'London', 'line1\nline2, ok', '', ''],
      ['2', 'Grace', '', '', 'admin', '["a","b"]'],
    ]);
  });

  it('supports single-object rows, raw big integers, -0, key order, and json nested mode', () => {
    const input =
      '{"10":"ten","2":"two","big":90071992547409931234,"neg":-0,"prec":1.00,"meta":{"k":"v"}}';
    const flat = engine(input, undefined, ctx);
    expect(flat.ok).toBe(true);
    expect(parseCsvRfc4180(flat.output ?? '')).toEqual([
      ['10', '2', 'big', 'neg', 'prec', 'meta.k'],
      ['ten', 'two', '90071992547409931234', '-0', '1.00', 'v'],
    ]);

    const jsonNested = engine(
      input,
      { nestedObjects: 'json', delimiter: ';', includeHeader: false, lineEnding: 'crlf' },
      ctx,
    );
    expect(jsonNested.output).toBe('ten;two;90071992547409931234;-0;1.00;"{""k"":""v""}"');
    expect(jsonNested.diagnostics[0]?.code).toBe('CSV_FORMULA_INJECTION');
  });

  it('preserves duplicate keys with explicit columns and handles formula-injection protection safely', () => {
    const dup = engine('[{"a":1,"a":2}]', undefined, ctx);
    expect(dup.ok).toBe(true);
    expect(parseCsvRfc4180(dup.output ?? '')).toEqual([
      ['a', 'a (2)'],
      ['1', '2'],
    ]);
    expect(dup.diagnostics.map((d) => d.code)).toContain('JSON_DUPLICATE_KEY');

    const formulaInput = '[{"cmd":"=1+1","neg":"-5","ok":"safe"}]';
    const warned = engine(formulaInput, { protectFormulas: false }, ctx);
    expect(warned.diagnostics[0]?.code).toBe('CSV_FORMULA_INJECTION');
    expect(parseCsvRfc4180(warned.output ?? '')[1]).toEqual(['=1+1', '-5', 'safe']);

    const guarded = engine(formulaInput, { protectFormulas: true }, ctx);
    expect(guarded.diagnostics[0]?.code).toBe('CSV_FORMULA_INJECTION');
    expect(parseCsvRfc4180(guarded.output ?? '')[1]).toEqual(["'=1+1", "'-5", 'safe']);
  });

  it('preserves colliding nested/dotted columns without silent overwrite and guards headers', () => {
    const colCollision = engine('[{"a":{"b":1},"a.b":2},{"a":{"b":3}}]', undefined, ctx);
    expect(colCollision.ok).toBe(true);
    expect(parseCsvRfc4180(colCollision.output ?? '')).toEqual([
      ['a.b', 'a.b (2)'],
      ['1', '2'],
      ['3', ''],
    ]);

    const headerFormula = engine('[{"=SUM(A1)":1}]', { protectFormulas: true }, ctx);
    expect(headerFormula.ok).toBe(true);
    expect(parseCsvRfc4180(headerFormula.output ?? '')[0]).toEqual(["'=SUM(A1)"]);
  });

  it('rejects unsupported JSON shapes and enforces depth caps cleanly', () => {
    expect(engine('[]', undefined, ctx).diagnostics[0]?.code).toBe('CSV_UNSUPPORTED_SHAPE');
    expect(engine('[1, 2]', undefined, ctx).diagnostics[0]?.code).toBe('CSV_UNSUPPORTED_SHAPE');
    expect(engine('"scalar"', undefined, ctx).diagnostics[0]?.code).toBe('CSV_UNSUPPORTED_SHAPE');

    const tooDeep = '{"a":'.repeat(CSV_MAX_DEPTH + 1) + '1' + '}'.repeat(CSV_MAX_DEPTH + 1);
    expect(engine(tooDeep, undefined, ctx).diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');
  });

  it('matches documented error and warning codes', () => {
    const md = readFileSync('src/content/tools/json-to-csv.md', 'utf8');
    for (const code of [...JSON_TO_CSV_ERROR_CODES, ...JSON_TO_CSV_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
