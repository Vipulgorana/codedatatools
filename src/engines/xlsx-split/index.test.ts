import { describe, expect, it } from 'vitest';
import { engine } from './index';
import { engine as write } from '../csv-to-xlsx';

const ctx = { progress: () => undefined };

const book = (write('n\n1\n2\n3\n', {}, ctx).data as { bytes: Uint8Array }).bytes;

describe('xlsx-split', () => {
  it('splits rows into workbooks and lists them', () => {
    const r = engine('', { binaryBytes: book, mode: 'rows', rows: '2' }, ctx);
    expect(r.output).toBe('ZIP file with 2 Excel files\npart-1.xlsx: 2 rows\npart-2.xlsx: 1 row');
  });
  it('says that a one-sheet workbook cannot be split by sheet', () => {
    const r = engine('', { binaryBytes: book, mode: 'sheets' }, ctx);
    expect(r.diagnostics[0]?.code).toBe('SPLIT_ONE_SHEET');
  });
  it('takes pasted cells by rows but not by sheet', () => {
    expect(engine('n\n1', {}, ctx).ok).toBe(true);
    expect(engine('n\n1', { mode: 'sheets' }, ctx).diagnostics[0]?.code).toBe('SPLIT_NEEDS_FILE');
  });
});
