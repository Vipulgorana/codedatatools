import { describe, expect, it } from 'vitest';
import { engine, type Base64PdfData } from './index';

const ctx = { progress: () => undefined };
const run = (input: string) => engine(input, undefined, ctx);

describe('base64 to pdf', () => {
  it('decodes a PDF with or without a data prefix', () => {
    const base64 = btoa('%PDF-1.7\n%%EOF');
    for (const input of [base64, `data:application/pdf;base64,${base64}`]) {
      const data = run(input).data as Base64PdfData;
      expect(data.version).toBe('1.7');
      expect(data.bytes).toHaveLength(14);
    }
  });
  it('says what else it got', () => {
    expect(run(btoa('hello')).diagnostics[0]?.code).toBe('B64PDF_NOT_PDF');
    expect(run('***').diagnostics[0]?.code).toBe('B64PDF_INVALID');
  });
});
