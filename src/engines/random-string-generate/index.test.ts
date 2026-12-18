import { describe, expect, it, vi } from 'vitest';
import { engine, generateRandomStrings } from './index';

describe('Random String Generator', () => {
  it('supports presets, computes entropy, and uses Web Crypto rather than Math.random', () => {
    const mathSpy = vi.spyOn(Math, 'random');
    const hex = generateRandomStrings({ preset: 'hex', length: 32, count: 10 });
    expect(hex.ok).toBe(true);
    if (!hex.ok) return;
    expect(hex.poolSize).toBe(16);
    expect(hex.entropyBits).toBe(128);
    expect(hex.lowEntropyWarning).toBe(false);
    for (const s of hex.items) {
      expect(s).toMatch(/^[0-9a-f]{32}$/);
    }
    expect(mathSpy).not.toHaveBeenCalled();
    mathSpy.mockRestore();
  });

  it('deduplicates custom alphabets to avoid duplicate-weight bias and flags <128-bit outputs', () => {
    const res = generateRandomStrings({
      preset: 'custom',
      customCharset: 'aaaaaaab',
      length: 64,
      count: 20,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.poolSize).toBe(2);
    expect(res.entropyBits).toBe(64);
    expect(res.lowEntropyWarning).toBe(true);
    const totalA = res.items
      .join('')
      .split('')
      .filter((c) => c === 'a').length;
    // 1,280 fair coin flips -> ~640 'a' (impossible if 'aaaaaaa' weighed 7x 'b')
    expect(totalA).toBeGreaterThan(500);
    expect(totalA).toBeLessThan(780);
  });

  it('rejects empty custom charsets and supports documentation inputs', () => {
    const empty = generateRandomStrings({ preset: 'custom', customCharset: '' });
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.code).toBe('EMPTY_CHARSET');

    const doc = engine('preset=base64url length=24 count=3', undefined, {
      progress: () => undefined,
    });
    expect(doc.ok).toBe(true);
    if (doc.ok) expect((doc.output ?? '').split('\n')).toHaveLength(3);
  });
});
