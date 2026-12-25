import { describe, expect, it } from 'vitest';
import { PDFDocument } from '@cantoo/pdf-lib';
import { engine, wrap } from './index';
import { writeTextPdf } from './write';

const ctx = { progress: () => undefined };

describe('text to pdf', () => {
  it('wraps at spaces and cuts long words', () => {
    const width = (s: string) => s.length;
    expect(wrap('one two three\n\nabcdefghij', 7, width)).toEqual([
      'one two',
      'three',
      '',
      'abcdefg',
      'hij',
    ]);
  });
  it('refuses what the fonts cannot write', () => {
    expect(engine('Grüße €5', undefined, ctx).ok).toBe(true);
    expect(engine('नमस्ते', undefined, ctx).diagnostics[0]?.code).toBe(
      'TEXTPDF_UNSUPPORTED_CHARACTER',
    );
  });
  it('writes as many pages as the text needs', async () => {
    const { bytes, pages } = await writeTextPdf('line\n'.repeat(200));
    expect(pages).toBeGreaterThan(3);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(pages);
  });
});
