import { describe, expect, it } from 'vitest';
import { checkFileSize, decodeUtf8, firstInvalidUtf8Offset } from '../../src/workspace/files';
import { formatBytes, formatDuration, formatPercent } from '../../src/workspace/format';
import { utf8ByteLength } from '../../src/workspace/utf8';

/** Seeded PRNG (mulberry32) — deterministic "property" tests without a dependency. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('utf8ByteLength', () => {
  it('matches TextEncoder for ASCII, multi-byte, astral and malformed surrogates', () => {
    const cases = [
      '',
      'a',
      'é',
      '€',
      '😀',
      'a😀b',
      '\ud800',
      '\udc00',
      '\ud800a',
      'a\udc00\ud800',
      '😀\ud83d',
      '\u0000\u007f\u0080߿ࠀ￿',
    ];
    for (const s of cases)
      expect(utf8ByteLength(s), JSON.stringify(s)).toBe(new TextEncoder().encode(s).length);
  });

  it('matches TextEncoder on 2,000 seeded random strings', () => {
    const rand = rng(42);
    const pieces = () => Math.floor(rand() * 0x10000);
    for (let i = 0; i < 2000; i++) {
      let s = '';
      for (let j = Math.floor(rand() * 40); j > 0; j--) s += String.fromCharCode(pieces());
      expect(utf8ByteLength(s)).toBe(new TextEncoder().encode(s).length);
    }
  });
});

describe('UTF-8 validation (files)', () => {
  const enc = (s: string) => new TextEncoder().encode(s);

  it('accepts valid text, strips a BOM and reports it', () => {
    expect(decodeUtf8(enc('{"a":"é😀"}'))).toEqual({
      ok: true,
      text: '{"a":"é😀"}',
      bomRemoved: false,
    });
    const withBom = new Uint8Array([0xef, 0xbb, 0xbf, ...enc('hi')]);
    expect(decodeUtf8(withBom)).toEqual({ ok: true, text: 'hi', bomRemoved: true });
    expect(decodeUtf8(new Uint8Array())).toEqual({ ok: true, text: '', bomRemoved: false });
  });

  it('reports the offset of the first invalid sequence', () => {
    const cases: [number[], number][] = [
      [[0x61, 0xff], 1], // invalid lead
      [[0xc0, 0x80], 0], // overlong
      [[0x61, 0x62, 0xc3], 2], // truncated at end
      [[0xe2, 0x82], 0], // truncated 3-byte
      [[0xed, 0xa0, 0x80], 0], // UTF-16 surrogate encoded
      [[0xf4, 0x90, 0x80, 0x80], 0], // > U+10FFFF
      [[0x80], 0], // stray continuation
      [[0x61, 0xe0, 0x80, 0x80], 1], // overlong 3-byte
    ];
    for (const [bytes, offset] of cases) {
      const result = decodeUtf8(new Uint8Array(bytes));
      expect(result, bytes.join()).toMatchObject({ ok: false, code: 'INPUT_INVALID_UTF8', offset });
    }
    expect(decodeUtf8(new Uint8Array([0x61, 0xff]))).toMatchObject({
      message: expect.stringContaining('byte 1'),
    });
  });

  it('agrees with TextDecoder({fatal:true}) on 5,000 seeded random byte arrays', () => {
    const rand = rng(7);
    const fatal = new TextDecoder('utf-8', { fatal: true });
    for (let i = 0; i < 5000; i++) {
      // bias towards bytes that form UTF-8 structure so both valid and invalid cases are common
      const pool = [
        0x41, 0x7f, 0x80, 0xbf, 0xc2, 0xdf, 0xe0, 0xe1, 0xed, 0xef, 0xf0, 0xf4, 0xf5, 0xff, 0xa0,
        0x90, 0x8f, 0x9f,
      ];
      const bytes = new Uint8Array(Math.floor(rand() * 8)).map(
        () => pool[Math.floor(rand() * pool.length)] as number,
      );
      let valid = true;
      try {
        fatal.decode(bytes);
      } catch {
        valid = false;
      }
      const offset = firstInvalidUtf8Offset(bytes);
      expect(offset === -1, bytes.join()).toBe(valid);
      if (!valid) {
        expect(() => fatal.decode(bytes.slice(0, offset))).not.toThrow(); // everything before it is fine
      }
    }
  });

  it('rejects oversized files before reading', () => {
    expect(checkFileSize(100, 100)).toBeNull();
    expect(checkFileSize(101, 100)).toMatchObject({
      ok: false,
      code: 'INPUT_TOO_LARGE',
      message: 'This file is 101 B. This tool takes files up to 100 B.',
    });
    expect(checkFileSize(62_140_000, 50_000_000)?.message).toBe(
      'This file is 62.1 MB. This tool takes files up to 50 MB.',
    );
  });
});

describe('formatting', () => {
  it('formats bytes, percentages and durations', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1234)).toBe('1,234 B');
    expect(formatBytes(999_999)).toBe('999,999 B');
    expect(formatBytes(3_000_000)).toBe('3 MB');
    expect(formatBytes(3_140_000)).toBe('3.14 MB');
    expect(formatPercent(21.84)).toBe('21.8%');
    expect([
      formatDuration(0.01),
      formatDuration(0.42),
      formatDuration(42.4),
      formatDuration(2500),
    ]).toEqual(['<0.1 ms', '0.4 ms', '42 ms', '2.50 s']);
  });
});
