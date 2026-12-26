import { describe, expect, it } from 'vitest';
import { engine } from './index';
import { openWorkbook } from '../xlsx-shared/read';

const ctx = { progress: () => undefined };

describe('xml-to-xlsx', () => {
  it('writes a sheet that reads back with zeros and dates intact', () => {
    const r = engine(
      '<s><i><sku>00172</sku><d>2026-03-01</d></i><i><sku>5</sku><d/></i></s>',
      {},
      ctx,
    );
    const book = openWorkbook((r.data as { bytes: Uint8Array }).bytes);
    expect(book.sheets[0]?.name).toBe('i');
    expect(book.readSheet(0, () => undefined).slice(0, 2)).toEqual([
      ['sku', 'd'],
      ['00172', '2026-03-01'],
    ]);
  });
});
