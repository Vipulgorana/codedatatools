import { describe, expect, it } from 'vitest';
import { checkDigit, engine, type BarcodeData, type BarcodeFormat } from './index';

const ctx = { progress: () => undefined };
const run = (input: string, format: BarcodeFormat) => engine(input, { format }, ctx);
const modules = (input: string, format: BarcodeFormat) =>
  (run(input, format).data as BarcodeData).modules;

describe('barcodes', () => {
  it('computes GS1 check digits', () => {
    expect(checkDigit('400638133393')).toBe(1);
    expect(checkDigit('03600029145')).toBe(2);
    expect(run('4006381333932', 'ean13').diagnostics[0]?.code).toBe('BARCODE_CHECK_DIGIT');
  });
  it('has the width each standard gives', () => {
    expect(modules('400638133393', 'ean13')).toHaveLength(95);
    expect(modules('9638507', 'ean8')).toHaveLength(67);
    // Start B, two letters, check, stop: 4 × 11 + 13 modules.
    expect(modules('AB', 'code128')).toHaveLength(57);
    // Two digits fit one symbol in set C.
    expect(modules('1234', 'code128')).toHaveLength(57);
    expect(modules('A', 'code39')).toHaveLength(47);
  });
  it('refuses characters the format cannot hold', () => {
    expect(run('é', 'code128').diagnostics[0]?.code).toBe('BARCODE_INVALID_CHARACTER');
    expect(run('12a', 'ean8').diagnostics[0]?.code).toBe('BARCODE_INVALID_CHARACTER');
  });
});
