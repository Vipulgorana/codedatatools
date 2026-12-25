import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

describe('fancy text', () => {
  const out = engine('Bach 1', undefined, ctx).output ?? '';
  it('uses the Unicode letters, also those outside the block', () => {
    expect(out).toContain('Bold: 𝐁𝐚𝐜𝐡 𝟏');
    expect(out).toContain('Fraktur: 𝔅𝔞𝔠𝔥 1');
    expect(out).toContain('Script: ℬ𝒶𝒸𝒽 1');
    expect(out).toContain('Upside down: Ɩ ɥɔɐᗺ');
  });
  it('refuses empty text', () => {
    expect(engine(' ', undefined, ctx).diagnostics[0]?.code).toBe('FANCY_EMPTY_INPUT');
  });
});
