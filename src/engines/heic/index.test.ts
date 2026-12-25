import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { engine, isHeicBytes } from './index';

const ctx = { progress: () => undefined };

describe('heic', () => {
  it('knows a HEIC file by its first bytes', () => {
    expect(isHeicBytes(readFileSync('tests/fixtures/sample.heic'))).toBe(true);
    expect(isHeicBytes(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(false);
  });
  it('names the JPG', () => {
    expect(engine('IMG_1.HEIC', undefined, ctx).output).toBe('IMG_1.jpg');
    expect(engine('a.png', undefined, ctx).diagnostics[0]?.code).toBe('HEIC_NOT_HEIC');
  });
});
