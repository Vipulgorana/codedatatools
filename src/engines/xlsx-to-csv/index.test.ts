import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { engine, type XlsxToCsvOptions } from './index';

const ctx = { progress: () => undefined };
/** The same table, written by openpyxl 3 and by LibreOffice. */
const read = (name: string) =>
  new Uint8Array(readFileSync(`tests/fixtures/workbooks/${name}.xlsx`));
const run = (options: XlsxToCsvOptions = {}) =>
  engine('', { binaryBytes: read('libreoffice'), ...options }, ctx);

describe('workbooks from other programs', () => {
  it.each([
    ['openpyxl', ''], // It writes formulas without a result.
    ['libreoffice', 'Item'],
  ])('%s', (name, formula) => {
    expect(engine('', { binaryBytes: read(name) }, ctx).output).toBe(
      [
        'Item,Added,Checked,Open at,Share,Active,Note',
        'Café table,2025-11-03,2025-11-03 14:30:00,07:45:00,0.12,TRUE,"a, ""b""',
        'c"',
        `,,,,12.3456,FALSE,${formula}`,
        ',,,,,,',
        '02139,,,,,,',
        '',
      ].join('\n'),
    );
  });

  it('finds sheets by name or number and lists the names', () => {
    expect(run({ sheet: 'prices' }).output).toBe(',\n,9\n');
    expect(run({ sheet: '2' }).output).toBe(',\n,9\n');
    expect(run({ sheet: 'Hidden' }).diagnostics.at(-1)?.code).toBe('XLSX_NO_CELLS');
    expect(run({ sheet: 'Nope' }).diagnostics[0]?.message).toBe(
      'There is no sheet "Nope". The workbook has "Stock", "Prices", "Hidden".',
    );
    expect(run().diagnostics[0]?.code).toBe('XLSX_OTHER_SHEETS');
  });

  it('writes other separators, a mark for Excel, and no empty rows when asked', () => {
    expect(run({ delimiter: ';' }).output).toContain('Café table;2025-11-03;');
    expect(run({ delimiter: 'tab' }).output).toContain('Café table\t2025-11-03\t');
    expect(run({ bom: true }).output?.charCodeAt(0)).toBe(0xfeff);
    expect(run({ skipEmptyRows: true }).output).not.toContain('\n,,,,,,\n');
  });

  it('never throws on a damaged file', () => {
    const whole = read('openpyxl');
    for (let cut = 0; cut < whole.length; cut += 97) {
      const result = engine('', { binaryBytes: whole.slice(0, cut) }, ctx);
      expect(result.ok).toBe(false);
      const broken = whole.slice();
      broken[cut] = (broken[cut] ?? 0) ^ 0xff;
      expect(() => engine('', { binaryBytes: broken }, ctx)).not.toThrow();
    }
  });
});

describe('pasted cells', () => {
  it('puts quotes around what needs them', () => {
    expect(engine('a\tb, c\n"x\ny"\t', undefined, ctx).output).toBe('a,"b, c"\n"x\ny",\n');
  });
  it('explains what is wrong', () => {
    expect(engine('"a', undefined, ctx).diagnostics[0]?.code).toBe('CSV_UNTERMINATED_QUOTE');
    expect(engine('\t\t', undefined, ctx).diagnostics[0]?.code).toBe('XLSX_NO_CELLS');
  });
});
