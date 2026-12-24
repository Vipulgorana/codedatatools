import { describe, expect, it } from 'vitest';
import { engine as jsonToCsv } from '../json-to-csv';
import { CSV_JSON_MAX_COLUMNS, engine, type CsvToJsonOptions } from './index';

const ctx = { progress: () => undefined };
const run = (input: string, options?: CsvToJsonOptions) => engine(input, options, ctx);
const parse = (input: string, options?: CsvToJsonOptions): unknown => {
  const res = run(input, options);
  if (!res.ok || res.output === undefined) throw new Error(JSON.stringify(res.diagnostics));
  return JSON.parse(res.output);
};
const codes = (input: string, options?: CsvToJsonOptions) =>
  run(input, options).diagnostics.map((d) => d.code);

describe('csv-to-json: RFC 4180 parsing', () => {
  it('follows the RFC 4180 §2 rules', () => {
    const rows = (csv: string) => parse(csv, { shape: 'arrays' });
    expect(rows('aaa,bbb,ccc\r\nzzz,yyy,xxx\r\n')).toEqual([
      ['aaa', 'bbb', 'ccc'],
      ['zzz', 'yyy', 'xxx'],
    ]);
    expect(rows('"aaa","b\r\nbb","ccc"\r\nzzz,yyy,xxx')).toEqual([
      ['aaa', 'b\r\nbb', 'ccc'],
      ['zzz', 'yyy', 'xxx'],
    ]);
    expect(rows('"aaa","b""bb","ccc"')).toEqual([['aaa', 'b"bb', 'ccc']]);
    expect(rows('a, b ,"",')).toEqual([['a', ' b ', '', '']]);
  });

  it('accepts LF, CRLF and CR line endings and skips blank lines', () => {
    const expected = [{ a: 1 }, { a: 2 }];
    for (const csv of ['a\n1\n2', 'a\r\n1\r\n2\r\n', 'a\r1\r2\r', '\n\na\n\n1\n\n2\n\n'])
      expect(parse(csv)).toEqual(expected);
  });

  it('reports syntax errors at their exact position', () => {
    const open = run('a,b\n1,"x\ny');
    expect(open.ok).toBe(false);
    expect(open.diagnostics[0]).toMatchObject({
      code: 'CSV_UNTERMINATED_QUOTE',
      line: 2,
      column: 3,
      offset: 6,
    });
    expect(run('a\n"é"x').diagnostics[0]).toMatchObject({
      code: 'CSV_TEXT_AFTER_QUOTE',
      line: 2,
      column: 4,
    });
  });

  it('keeps a quote inside an unquoted field and warns', () => {
    expect(parse('size\n5" pipe')).toEqual([{ size: '5" pipe' }]);
    expect(codes('size\n5" pipe')).toEqual(['CSV_QUOTE_IN_UNQUOTED_FIELD']);
  });
});

describe('csv-to-json: delimiters', () => {
  it.each([
    ['semicolon', 'a;b\n"1,5";2'],
    ['tab', 'a\tb\n1,5\t2'],
    ['pipe', 'a|b\n1,5|2'],
  ])('detects %s and says so', (name, csv) => {
    expect(parse(csv)).toEqual([{ a: '1,5', b: 2 }]);
    expect(run(csv).diagnostics[0]?.message).toContain(name);
  });

  it('ignores delimiters inside quotes when detecting', () => {
    expect(parse('"a;b;c",d\n1,2')).toEqual([{ 'a;b;c': 1, d: 2 }]);
  });

  it('uses the chosen delimiter without detection', () => {
    expect(parse('a;b\n1;2', { delimiter: ',' })).toEqual([{ 'a;b': '1;2' }]);
    expect(codes('a;b\n1;2', { delimiter: ';' })).toEqual([]);
    expect(parse('a\tb\n1\t2', { delimiter: 'tab' })).toEqual([{ a: 1, b: 2 }]);
  });
});

describe('csv-to-json: types', () => {
  it('converts only values that survive as numbers or booleans', () => {
    const cells = ['0', '-1', '1.50', '-0', 'true', 'FALSE', '123456789012345'];
    const out = run(cells.join(','), { shape: 'arrays', indent: 'compact' }).output;
    expect(out).toBe('[[0,-1,1.50,-0,true,false,123456789012345]]');
  });

  it('keeps identifiers, exponents, big numbers and words as strings', () => {
    const cells = ['007', '+1', '1e5', '.5', '1.', '1234567890123456', '0x1F', 'null', 'NaN', ' 1'];
    expect(parse(cells.join(','), { shape: 'arrays' })).toEqual([cells]);
  });

  it('can leave every value as a string and write empty cells as null', () => {
    expect(parse('a,b,c\n1,true,', { detectTypes: false })).toEqual([{ a: '1', b: 'true', c: '' }]);
    expect(parse('a,b\n1,""', { emptyAsNull: true })).toEqual([{ a: 1, b: null }]);
  });
});

describe('csv-to-json: shape', () => {
  it('names columns by position without a header', () => {
    expect(parse('x,1\ny,2', { hasHeader: false })).toEqual([
      { column_1: 'x', column_2: 1 },
      { column_1: 'y', column_2: 2 },
    ]);
  });

  it('never overwrites duplicate, empty or generated headers', () => {
    const csv = 'id,id,,id (2),column_3\n1,2,3,4,5';
    expect(run(csv, { indent: 'compact' }).output).toBe(
      '[{"id":1,"id (2)":2,"column_3_":3,"id (2) (2)":4,"column_3":5}]',
    );
    expect(codes(csv)).toEqual(['CSV_DUPLICATE_HEADER', 'CSV_EMPTY_HEADER']);
  });

  it('keeps extra cells, fills missing ones and reports uneven rows once', () => {
    const csv = 'a,b\n1\n1,2,3\n4,5';
    expect(parse(csv)).toEqual([
      { a: 1, b: '' },
      { a: 1, b: 2, column_3: 3 },
      { a: 4, b: 5 },
    ]);
    const warnings = run(csv).diagnostics;
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ code: 'CSV_ROW_LENGTH_MISMATCH', line: 2 });
    expect(warnings[0]?.message).toContain('2 rows');
  });

  it('indents with 2 or 4 spaces, or not at all', () => {
    const data = [{ a: 1 }, { a: 'x' }];
    expect(run('a\n1\nx').output).toBe(JSON.stringify(data, null, 2));
    expect(run('a\n1\nx', { indent: '4' }).output).toBe(JSON.stringify(data, null, 4));
    expect(run('a\n1\nx', { indent: 'compact' }).output).toBe(JSON.stringify(data));
  });

  it('keeps "__proto__" as an ordinary key', () => {
    expect(run('__proto__\n1', { indent: 'compact' }).output).toBe('[{"__proto__":1}]');
  });

  it('handles a byte order mark, a header alone and input without rows', () => {
    expect(parse('\ufeffa\n1')).toEqual([{ a: 1 }]);
    expect(codes('\ufeffa\n1')).toEqual(['INPUT_BOM_STRIPPED']);
    expect(run('a,b\n').output).toBe('[]');
    expect(codes('a,b\n')).toEqual(['CSV_NO_DATA_ROWS']);
    expect(codes('\n\n')).toEqual(['CSV_NO_RECORDS']);
  });
});

describe('csv-to-json: limits and round trip', () => {
  it('stops at the column, output, input and Unicode limits', () => {
    expect(codes(','.repeat(CSV_JSON_MAX_COLUMNS))).toEqual(['CSV_TOO_MANY_COLUMNS']);
    expect(codes('a\n\ud800')).toEqual(['INPUT_INVALID_UNICODE']);
    expect(codes('x'.repeat(10 * 1024 * 1024 + 1))).toEqual(['INPUT_TOO_LARGE']);
    // A long header is repeated in every row, so a small input can grow past 20 MiB.
    expect(codes(`${'h'.repeat(50_000)}\n${'1\n'.repeat(500)}`)).toEqual(['OUTPUT_TOO_LARGE']);
  });

  it('restores flat rows written by JSON to CSV', () => {
    const rows = [
      { id: 1, name: 'Ada, "Creator"', note: 'line 1\nline 2', ok: true },
      { id: 2, name: 'Zoë 🚀', note: '', ok: false },
    ];
    for (const delimiter of [',', ';', 'tab'] as const) {
      const csv = jsonToCsv(JSON.stringify(rows), { delimiter }, ctx).output ?? '';
      expect(parse(csv)).toEqual(rows);
    }
  });
});

describe('csv-to-json: nested names', () => {
  const nested = (input: string, options?: CsvToJsonOptions) =>
    parse(input, { nested: true, ...options });

  it('groups dotted columns, also when others stand between them', () => {
    const csv = 'id,user.name,active,user.address.city\n1,Ada,true,London\n2,Bo,false,\n';
    expect(nested(csv)).toEqual([
      { id: 1, user: { name: 'Ada', address: { city: 'London' } }, active: true },
      { id: 2, user: { name: 'Bo', address: { city: '' } }, active: false },
    ]);
    expect(nested(csv, { indent: 'compact' })).toEqual(nested(csv));
    expect(parse(csv)).toHaveProperty([0, 'user.name'], 'Ada');
  });

  it('indents like JSON.stringify', () => {
    const csv = 'a.b.c,a.d,e\n1,2,3\n';
    const out = run(csv, { nested: true, indent: '4' }).output ?? '';
    expect(out).toBe(JSON.stringify(JSON.parse(out), null, 4));
  });

  it('keeps names that cannot be nested as one key and warns', () => {
    expect(nested('a,a.b\n1,2\n')).toEqual([{ a: 1, 'a.b': 2 }]);
    expect(nested('a.b,a\n1,2\n')).toEqual([{ 'a.b': 1, a: 2 }]);
    expect(nested('x..y,.z\n1,2\n')).toEqual([{ 'x..y': 1, '.z': 2 }]);
    expect(codes('a,a.b\n1,2\n', { nested: true })).toEqual(['CSV_NESTED_CONFLICT']);
  });

  it('handles uneven rows, repeated and dangerous names', () => {
    expect(nested('a.b\n1,2,3\n4\n5,6\n')).toEqual([
      { a: { b: 1 }, column_2: 2, column_3: 3 },
      { a: { b: 4 } },
      { a: { b: 5 }, column_2: 6 },
    ]);
    expect(nested('a.b,a.b\n1,2\n')).toEqual([{ a: { b: 1, 'b (2)': 2 } }]);
    const out = run('__proto__.x\n1\n', { nested: true, indent: 'compact' }).output;
    expect(out).toBe('[{"__proto__":{"x":1}}]');
  });

  it('restores nested rows written by JSON to CSV', () => {
    const rows = [{ id: 1, user: { name: 'Ada', address: { city: 'London' } } }];
    const csv = jsonToCsv(JSON.stringify(rows), {}, ctx).output ?? '';
    expect(nested(csv)).toEqual(rows);
  });
});
