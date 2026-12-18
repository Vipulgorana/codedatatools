import { describe, expect, it } from 'vitest';
import { engine, type Base64BinaryPayload } from './index';

const noopCtx = { progress: () => undefined };

describe('base64-decode', () => {
  it('passes RFC 4648 §10 test vectors', () => {
    const vectors: [string, string][] = [
      ['Zg==', 'f'],
      ['Zm8=', 'fo'],
      ['Zm9v', 'foo'],
      ['Zm9vYg==', 'foob'],
      ['Zm9vYmE=', 'fooba'],
      ['Zm9vYmFy', 'foobar'],
    ];
    for (const [encoded, expected] of vectors) {
      const res = engine(encoded, undefined, noopCtx);
      expect(res.ok).toBe(true);
      expect(res.output).toBe(expected);
    }
  });

  it('auto-detects URL-safe Base64 and optional whitespace tolerance', () => {
    const res = engine('5pel5pys6KqeIPCfmIA', undefined, noopCtx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe('日本語 😀');

    const wrapped = 'Zm9v\nYmFy';
    const strictWrapped = engine(wrapped, undefined, noopCtx);
    expect(strictWrapped.ok).toBe(false);
    expect(strictWrapped.diagnostics[0]).toMatchObject({
      code: 'BASE64_WHITESPACE_NOT_ALLOWED',
      line: 1,
      column: 5,
      offset: 4,
    });

    const tolerant = engine(wrapped, { ignoreWhitespace: true }, noopCtx);
    expect(tolerant.ok).toBe(true);
    expect(tolerant.output).toBe('foobar');
  });

  it('reports exact line/column/offset diagnostics on malformed characters and padding', () => {
    const badChar = engine('Zm9v\nYm$y', { ignoreWhitespace: true }, noopCtx);
    expect(badChar.ok).toBe(false);
    expect(badChar.diagnostics[0]).toMatchObject({
      code: 'BASE64_INVALID_CHARACTER',
      line: 2,
      column: 3,
      offset: 7,
    });

    const mixed = engine('ab+d-f==', undefined, noopCtx);
    expect(mixed.ok).toBe(false);
    expect(mixed.diagnostics[0]?.code).toBe('BASE64_MIXED_ALPHABET');

    const badLen = engine('abcde', undefined, noopCtx);
    expect(badLen.ok).toBe(false);
    expect(badLen.diagnostics[0]?.code).toBe('BASE64_INVALID_LENGTH');

    const midPad = engine('Zm=9', undefined, noopCtx);
    expect(midPad.ok).toBe(false);
    expect(midPad.diagnostics[0]?.code).toBe('BASE64_INVALID_PADDING');

    const missingPadStd = engine('ab+dZg', undefined, noopCtx);
    expect(missingPadStd.ok).toBe(false);
    expect(missingPadStd.diagnostics[0]?.code).toBe('BASE64_MISSING_PADDING');
  });

  it('returns raw binary byte payload when decoded bytes are not valid UTF-8', () => {
    const pngSignatureBase64 = 'iVBORw0KGgo='; // 89 50 4E 47 0D 0A 1A 0A (invalid UTF-8 at 0x89)
    const res = engine(pngSignatureBase64, undefined, noopCtx);
    expect(res.ok).toBe(true);
    expect(res.output).toBe('');
    const payload = res.data as Base64BinaryPayload;
    expect(payload.isBinary).toBe(true);
    expect(payload.outputByteLength).toBe(8);
    expect(Array.from(payload.bytes)).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(res.diagnostics.some((d) => d.code === 'BASE64_BINARY_OUTPUT')).toBe(true);
  });

  it('warns on non-canonical non-zero trailing padding bits', () => {
    const res = engine('Zh==', undefined, noopCtx); // 'h' sets non-zero trailing bits
    expect(res.ok).toBe(true);
    expect(res.output).toBe('f');
    expect(res.diagnostics[0]?.code).toBe('BASE64_NON_CANONICAL_PADDING');
  });
});
