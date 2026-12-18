import { describe, expect, it, vi } from 'vitest';
import { randomIntBelow } from '../random-shared';
import { engine, generatePasswords } from './index';

describe('Password Generator & rejection sampler', () => {
  it('enforces rejection sampling at the 2^32 bias boundary with zero modulo bias', () => {
    const upper = 10;
    const limit = 0x1_0000_0000 - (0x1_0000_0000 % upper); // 4294967290
    // Feed exact bias tail values (>= limit) first, then accepted boundary value (limit - 1)
    const seq = [0xffff_ffff, limit, limit + 1, limit - 1];
    let idx = 0;
    const picked = randomIntBelow(upper, () => seq[idx++] ?? 0);
    expect(idx).toBe(4);
    expect(picked).toBe((limit - 1) % upper);
  });

  it('maintains statistical uniformity across Web Crypto draws without calling Math.random', () => {
    const mathSpy = vi.spyOn(Math, 'random');
    const res = generatePasswords({
      length: 128,
      count: 80,
      uppercase: false,
      lowercase: false,
      digits: true,
      symbols: false,
      excludeAmbiguous: false,
      requireEachClass: false,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const freq = new Map<string, number>();
    for (const pw of res.items) {
      for (const ch of pw) freq.set(ch, (freq.get(ch) ?? 0) + 1);
    }
    // 10,240 uniform digits → expected 1,024 per digit
    expect(freq.size).toBe(10);
    for (const count of freq.values()) {
      expect(count).toBeGreaterThan(850);
      expect(count).toBeLessThan(1_200);
    }
    expect(mathSpy).not.toHaveBeenCalled();
    mathSpy.mockRestore();
  });

  it('enforces required character classes, excludes ambiguous chars, and computes pool entropy', () => {
    const res = generatePasswords({
      length: 20,
      count: 30,
      uppercase: true,
      lowercase: true,
      digits: true,
      symbols: true,
      excludeAmbiguous: true,
      requireEachClass: true,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.poolSize).toBe(24 + 24 + 8 + 25); // 81 (64 alphanumeric - 6 ambiguous + 26 symbols - '|' = 81)
    expect(res.entropyBits).toBeCloseTo(20 * Math.log2(81), 6);
    for (const pw of res.items) {
      expect(pw).toHaveLength(20);
      expect(/[0Oo1lI|]/.test(pw)).toBe(false);
      expect(/[A-Z]/.test(pw)).toBe(true);
      expect(/[a-z]/.test(pw)).toBe(true);
      expect(/[0-9]/.test(pw)).toBe(true);
      expect(/[^A-Za-z0-9]/.test(pw)).toBe(true);
    }
  });

  it('rejects empty charset and invalid length bounds cleanly', () => {
    const noClass = generatePasswords({
      uppercase: false,
      lowercase: false,
      digits: false,
      symbols: false,
    });
    expect(noClass.ok).toBe(false);
    if (!noClass.ok) expect(noClass.code).toBe('EMPTY_CHARSET');

    expect(generatePasswords({ length: 7 }).ok).toBe(false);
    expect(generatePasswords({ length: 129 }).ok).toBe(false);

    const docRes = engine('length=16 count=2', undefined, { progress: () => undefined });
    expect(docRes.ok).toBe(true);
    if (docRes.ok) expect((docRes.output ?? '').split('\n')).toHaveLength(2);
  });
});
