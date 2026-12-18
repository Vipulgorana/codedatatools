import { describe, expect, it } from 'vitest';
import { engine } from './index';
import { decodeBase64Strict } from '../base64-shared';

const noopCtx = { progress: () => undefined };

describe('base64-encode', () => {
  it('passes RFC 4648 §10 test vectors', () => {
    const vectors: [string, string][] = [
      ['', ''],
      ['f', 'Zg=='],
      ['fo', 'Zm8='],
      ['foo', 'Zm9v'],
      ['foob', 'Zm9vYg=='],
      ['fooba', 'Zm9vYmE='],
      ['foobar', 'Zm9vYmFy'],
    ];
    for (const [input, expected] of vectors) {
      const res = engine(input, undefined, noopCtx);
      expect(res.ok).toBe(true);
      expect(res.output).toBe(expected);
    }
  });

  it('encodes non-Latin1, CJK, and emoji sequences via UTF-8 bytes rather than btoa()', () => {
    const sample = 'café 日本語 🚀 👨‍👩‍👧‍👦';
    const res = engine(sample, undefined, noopCtx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe(Buffer.from(sample, 'utf8').toString('base64'));
  });

  it('supports URL-safe alphabet, padding toggle, and 76-character MIME line wrap', () => {
    const rawBytes = new Uint8Array([0xfb, 0xff, 0xbf, 0x3e, 0x01]);
    const urlPadded = engine('', { alphabet: 'url-safe', binaryBytes: rawBytes }, noopCtx);
    expect(urlPadded.output).toBe('-_-_PgE=');

    const urlUnpadded = engine(
      '',
      { alphabet: 'url-safe', padding: false, binaryBytes: rawBytes },
      noopCtx,
    );
    expect(urlUnpadded.output).toBe('-_-_PgE');

    const longInput = 'A'.repeat(120);
    const wrapped = engine(longInput, { lineWrap: true }, noopCtx);
    expect(wrapped.ok).toBe(true);
    const lines = (wrapped.output ?? '').split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toHaveLength(76);
    expect(lines[1]).toHaveLength(76);
    expect(lines[2]).toHaveLength(8);
  });

  it('rejects unpaired UTF-16 surrogates with exact offset', () => {
    const res = engine('ok-\uD800-bad', undefined, noopCtx);
    expect(res.ok).toBe(false);
    expect(res.diagnostics[0]).toMatchObject({
      code: 'INPUT_INVALID_UNICODE',
      offset: 3,
      line: 1,
      column: 4,
    });
  });

  it('preserves raw binary bytes identically and enforces 10 MiB hard limit', () => {
    const bin = new Uint8Array([0xef, 0xbb, 0xbf, 0x00, 0xff, 0x0d, 0x0a, 0x80]);
    const encoded = engine('', { binaryBytes: bin }, noopCtx);
    expect(encoded.ok).toBe(true);
    expect(encoded.output).toBe(Buffer.from(bin).toString('base64'));

    const oversized = new Uint8Array(10 * 1024 * 1024 + 1);
    const rejected = engine('', { binaryBytes: oversized }, noopCtx);
    expect(rejected.ok).toBe(false);
    expect(rejected.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });

  it('round-trips arbitrary valid Unicode strings via Base64 Decoder', () => {
    let seed = 0x51a9c3d1;
    const rand = (n: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % n;
    };
    const pool = ['a', 'é', '日', '😀', ' ', '\n', '\r\n', '+', '/', '-', '_', '=', '0', ''];
    for (let i = 0; i < 200; i++) {
      const len = 1 + rand(32);
      let text = '';
      for (let k = 0; k < len; k++) text += pool[rand(pool.length)];
      if (text.length === 0) continue;
      const alphabet = rand(2) === 0 ? 'standard' : 'url-safe';
      // Standard RFC 4648 requires '=' padding when '+' or '/' appears; Base64URL allows unpadded tokens.
      const padding = alphabet === 'standard' ? true : rand(2) === 0;
      const enc = engine(text, { alphabet, padding }, noopCtx);
      expect(enc.ok).toBe(true);
      const dec = decodeBase64Strict(enc.output ?? '', { autoDetectUrlSafe: true }, noopCtx);
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(text);
    }

    const bin = new Uint8Array(64);
    for (let i = 0; i < 100; i++) {
      for (let k = 0; k < bin.length; k++) bin[k] = rand(256);
      const enc = engine('', { binaryBytes: bin, lineWrap: rand(2) === 0 }, noopCtx);
      expect(enc.ok).toBe(true);
      const dec = decodeBase64Strict(enc.output ?? '', { ignoreWhitespace: true }, noopCtx);
      expect(dec.ok).toBe(true);
      expect(Array.from((dec.data as { bytes: Uint8Array }).bytes)).toEqual(Array.from(bin));
    }
  });
});
