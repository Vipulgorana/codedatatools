import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { digest, type HashAlgorithm } from './digest';
import { engine, HASH_HARD_BYTES } from './index';

const ctx = { progress: () => undefined };
const ALGORITHMS: HashAlgorithm[] = ['md5', 'sha1', 'sha256', 'sha384', 'sha512'];
const hash = (input: string, options?: Parameters<typeof engine>[1]) => engine(input, options, ctx);

describe('hash-generate', () => {
  // Published vectors for "abc": RFC 1321 §A.5 and the FIPS 180 example values.
  it.each([
    ['md5', '900150983cd24fb0d6963f7d28e17f72'],
    ['sha1', 'a9993e364706816aba3e25717850c26c9cd0d89d'],
    ['sha256', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    [
      'sha384',
      'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    ],
    [
      'sha512',
      'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    ],
  ] as const)('%s matches the published vector', (algorithm, expected) => {
    expect(hash('abc', { algorithm }).output).toBe(expected);
  });

  it.each(ALGORITHMS)('%s matches OpenSSL at every length around the block sizes', (algorithm) => {
    let seed = 7;
    const data = Uint8Array.from({ length: 300 }, () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed >> 16;
    });
    for (let n = 0; n <= data.length; n++) {
      // An offset view checks that byteOffset is respected.
      const part = data.subarray(data.length - n);
      expect(Buffer.from(digest(algorithm, part)).toString('hex'), `${n} bytes`).toBe(
        createHash(algorithm).update(part).digest('hex'),
      );
    }
  });

  it.each(ALGORITHMS)('%s matches OpenSSL on 1 MiB of 0xff (all carries)', (algorithm) => {
    const data = new Uint8Array(1024 * 1024).fill(0xff);
    expect(Buffer.from(digest(algorithm, data)).toString('hex')).toBe(
      createHash(algorithm).update(data).digest('hex'),
    );
  });

  it('defaults to SHA-256 of the UTF-8 bytes in lowercase hex', () => {
    const text = 'café 日本語 🚀\n';
    expect(hash(text).output).toBe(createHash('sha256').update(text, 'utf8').digest('hex'));
    expect(hash(text).diagnostics).toEqual([]);
  });

  it('writes uppercase hex and Base64', () => {
    const expected = createHash('sha384').update('abc');
    const b64 = expected.copy().digest('base64');
    expect(hash('abc', { algorithm: 'sha384', format: 'base64' }).output).toBe(b64);
    expect(hash('abc', { algorithm: 'sha384', format: 'hex-upper' }).output).toBe(
      expected.digest('hex').toUpperCase(),
    );
  });

  it('hashes raw file bytes instead of the text input, including an empty file', () => {
    const bytes = Uint8Array.of(0xff, 0x00, 0x0d, 0x0a);
    expect(hash('ignored', { binaryBytes: bytes }).output).toBe(
      createHash('sha256').update(bytes).digest('hex'),
    );
    expect(hash('', { binaryBytes: new Uint8Array() }).output).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
  });

  it('warns about MD5 and SHA-1 only', () => {
    const warned = ALGORITHMS.filter((algorithm) =>
      hash('x', { algorithm }).diagnostics.some((d) => d.code === 'HASH_WEAK_ALGORITHM'),
    );
    expect(warned).toEqual(['md5', 'sha1']);
  });

  it.each(ALGORITHMS)(
    'HMAC with %s matches OpenSSL for keys around the block size',
    (algorithm) => {
      for (const length of [1, 63, 64, 65, 127, 128, 129, 300]) {
        const key = 'k'.repeat(length);
        expect(hash('café', { algorithm, key }).output, `${length}`).toBe(
          createHmac(algorithm, key).update('café').digest('hex'),
        );
      }
    },
  );

  it('reads the key as text, hex or Base64, and says when it is wrong', () => {
    // RFC 4231, test case 1.
    const expected = 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7';
    const hex = '0b'.repeat(20);
    expect(hash('Hi There', { key: hex, keyFormat: 'hex' }).output).toBe(expected);
    const base64 = Buffer.from(hex, 'hex').toString('base64');
    expect(hash('Hi There', { key: base64, keyFormat: 'base64' }).output).toBe(expected);
    for (const [key, keyFormat] of [
      ['abc', 'hex'],
      ['zz', 'hex'],
      ['a', 'base64'],
      ['\ud800', 'text'],
    ] as const)
      expect(hash('x', { key, keyFormat }).diagnostics[0]?.code, key).toBe('HASH_INVALID_KEY');
  });

  it('gives all hashes together, also as HMAC', () => {
    const all = hash('abc', { algorithm: 'all' });
    expect(all.output?.split('\n')).toHaveLength(5);
    for (const algorithm of ALGORITHMS)
      expect(all.output).toContain(createHash(algorithm).update('abc').digest('hex'));
    expect(all.diagnostics).toEqual([]);
    expect(hash('abc', { algorithm: 'all', key: 'k' }).output).toMatch(/^HMAC-SHA-256: /);
    expect(hash('abc', { algorithm: 'sha1', key: 'k' }).diagnostics).toEqual([]);
  });

  it('rejects unpaired surrogates and oversized input', () => {
    const bad = hash('a\n\ud800');
    expect(bad.ok).toBe(false);
    expect(bad.diagnostics[0]).toMatchObject({ code: 'INPUT_INVALID_UNICODE', line: 2, column: 1 });
    const big = hash('', { binaryBytes: new Uint8Array(HASH_HARD_BYTES + 1) });
    expect(big.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });
});
