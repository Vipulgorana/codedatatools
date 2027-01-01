import { describe, expect, it } from 'vitest';
import { engine as toCsv } from '../xlsx-to-csv';
import { inflateRaw } from '../xlsx-shared/deflate';
import { engine, type CsvToXlsxData, type CsvToXlsxOptions } from './index';

const ctx = { progress: () => undefined };
const convert = (csv: string, options?: CsvToXlsxOptions) => {
  const result = engine(csv, options, ctx);
  if (!result.ok) throw new Error(result.diagnostics[0]?.message);
  return result.data as CsvToXlsxData;
};
const failure = (csv: string, options?: CsvToXlsxOptions) =>
  engine(csv, options, ctx).diagnostics.find((d) => d.severity === 'error')?.code;

/** Reads one file out of the archive through its local header. */
function part(bytes: Uint8Array, name: string): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  for (let at = 0; view.getUint32(at, true) === 0x04034b50;) {
    const size = view.getUint32(at + 18, true);
    const nameLength = view.getUint16(at + 26, true);
    const start = at + 30 + nameLength + view.getUint16(at + 28, true);
    const packed = bytes.subarray(start, start + size);
    if (new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + nameLength)) === name)
      return new TextDecoder().decode(inflateRaw(packed, 1e8));
    at = start + size;
  }
  throw new Error(`no ${name}`);
}
const sheet = (csv: string, options?: CsvToXlsxOptions) =>
  part(convert(csv, options).bytes, 'xl/worksheets/sheet1.xml');

describe('types', () => {
  it('writes numbers and dates only when nothing is lost', () => {
    const xml = sheet(
      'n,d,t,zip,id,exp\n1250.50,2025-11-03,2025-11-03 14:30,02139,90071992547409931,1E5',
    );
    expect(xml).toContain('<c r="A2"><v>1250.50</v></c>');
    expect(xml).toMatch(/<c r="B2" s="2"><v>45964<\/v>/);
    expect(xml).toMatch(/<c r="C2" s="3"><v>45964\.604166/);
    for (const [ref, text] of [
      ['D2', '02139'],
      ['E2', '90071992547409931'],
      ['F2', '1E5'],
    ])
      expect(xml).toContain(`<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${text}<`);
  });
  it('keeps barcodes and tracking numbers as text, which Excel would show like 8.9E+12', () => {
    const csv =
      'barcode,upc,tracking,units,rate\n8901234567894,036000291452,784512369854,12345678901,1234567890.125';
    const types = convert(csv).preview[1]?.map((cell) => cell.type);
    expect(types).toEqual(['text', 'text', 'text', 'number', 'number']);
  });
  it('leaves dates that do not exist, and dates before March 1900, as text', () => {
    const { preview } = convert('d\n2025-02-30\n1900-02-28\n1900-03-01\n03/11/2025');
    expect(preview.slice(1).map((r) => r[0]?.type)).toEqual(['text', 'text', 'date', 'text']);
  });
  it('reads a decimal comma only between semicolons', () => {
    expect(sheet('a;b\n39,90;1.234,5')).toContain('<v>39.90</v>');
    expect(convert('a;b\n39,90;1.234,5').preview[1]?.[1]?.type).toBe('text');
    expect(convert('a,b\n"39,90",1').preview[1]?.[0]?.type).toBe('text');
  });
  it('writes a formula as text', () => {
    const xml = sheet('a\n=1+1');
    expect(xml).toContain('=1+1</t>');
    expect(xml).not.toContain('<f');
  });
  it('keeps every cell as text when asked', () => {
    expect(sheet('a\n12', { detectTypes: false })).not.toContain('<v>');
  });
});

describe('the sheet', () => {
  it('freezes and filters the header', () => {
    expect(sheet('a,b\n1,2')).toMatch(/<pane ySplit="1".*<autoFilter ref="A1:B2"\/>/s);
    const plain = sheet('a,b\n1,2', { hasHeader: false });
    expect(plain).not.toContain('pane');
    expect(plain).not.toContain('autoFilter');
  });
  it('cleans the name of the sheet', () => {
    expect(convert('a').sheetName).toBe('Sheet1');
    expect(convert('a', { sheetName: 'Q1/Q2 & "more"' }).sheetName).toBe('Q1 Q2 & "more"');
    expect(convert('a', { sheetName: 'History' }).sheetName).toBe('Sheet1');
    expect(convert('a', { sheetName: 'x'.repeat(40) }).sheetName).toHaveLength(31);
    expect(part(convert('a', { sheetName: 'A & B' }).bytes, 'xl/workbook.xml')).toContain(
      'name="A &amp; B"',
    );
  });
  it('comes back unchanged through Excel to CSV', () => {
    const csv =
      'name,note,zip,when\nAda,"a, ""b""\nc",02139,2025-11-03\nÉva 😀, x ,1.50,2025-11-03 14:30:00\n';
    const back = toCsv('', { binaryBytes: convert(csv).bytes }, ctx).output;
    // A space at an edge gets quotes, and 1.50 is the number 1.5.
    expect(back).toBe(csv.replace(', x ,1.50', ',” x “,1.5').replace(/[“”]/g, '"'));
  });
});

it('explains what is wrong', () => {
  expect(failure('\n\n')).toBe('CSV_NO_RECORDS');
  expect(failure('"a')).toBe('CSV_UNTERMINATED_QUOTE');
  expect(failure('"a"b')).toBe('CSV_TEXT_AFTER_QUOTE');
  expect(failure('\ud800')).toBe('INPUT_INVALID_UNICODE');
  expect(failure(','.repeat(16_384))).toBe('XLSX_TOO_MANY_COLUMNS');
  expect(failure('x'.repeat(32_768))).toBe('XLSX_CELL_TOO_LONG');
  expect(failure('1\n'.repeat(1_048_577))).toBe('XLSX_TOO_MANY_ROWS');
});
