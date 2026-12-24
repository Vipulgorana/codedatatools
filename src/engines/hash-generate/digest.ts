/**
 * MD5 (RFC 1321), SHA-1, SHA-256, SHA-384 and SHA-512 (FIPS 180-4) over raw bytes. Synchronous,
 * because engines are synchronous and Web Crypto is not (and offers no MD5) — ADR-049.
 * Not constant-time: use only where nobody else can time it, as in the user's own browser.
 */
import { MD5_K, SHA384_INIT, SHA512_INIT, SHA512_K } from './constants';

export type HashAlgorithm = 'md5' | 'sha1' | 'sha256' | 'sha384' | 'sha512';

/** Typed-array read; every index below is in range by construction. */
const w = (a: Uint32Array | Int32Array, i: number): number => a[i] ?? 0;

/** Message padded with 0x80, zeros and the bit length in the block's last 8 bytes. */
function* paddedBlocks(
  bytes: Uint8Array,
  blockSize: 64 | 128,
  littleEndianLength: boolean,
): Generator<DataView> {
  const full = bytes.length - (bytes.length % blockSize);
  for (let i = 0; i < full; i += blockSize) {
    yield new DataView(bytes.buffer, bytes.byteOffset + i, blockSize);
  }
  const rest = bytes.subarray(full);
  const lengthField = blockSize / 8;
  const tail = new Uint8Array(
    rest.length + 1 + lengthField > blockSize ? 2 * blockSize : blockSize,
  );
  tail.set(rest);
  tail[rest.length] = 0x80;
  const view = new DataView(tail.buffer);
  const high = Math.floor(bytes.length / 0x20000000);
  const low = (bytes.length << 3) >>> 0;
  view.setUint32(tail.length - 8, littleEndianLength ? low : high, littleEndianLength);
  view.setUint32(tail.length - 4, littleEndianLength ? high : low, littleEndianLength);
  for (let i = 0; i < tail.length; i += blockSize) yield new DataView(tail.buffer, i, blockSize);
}

function wordsToBytes(words: Uint32Array | Int32Array, count: number, le = false): Uint8Array {
  const out = new Uint8Array(count * 4);
  const view = new DataView(out.buffer);
  for (let i = 0; i < count; i++) view.setInt32(i * 4, w(words, i), le);
  return out;
}

const rotl = (x: number, n: number) => (x << n) | (x >>> (32 - n));
const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

const MD5_SHIFTS = [
  [7, 12, 17, 22],
  [5, 9, 14, 20],
  [4, 11, 16, 23],
  [6, 10, 15, 21],
] as const;

function md5(bytes: Uint8Array): Uint8Array {
  const h = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476);
  for (const block of paddedBlocks(bytes, 64, true)) {
    let a = w(h, 0);
    let b = w(h, 1);
    let c = w(h, 2);
    let d = w(h, 3);
    for (let i = 0; i < 64; i++) {
      const round = i >> 4;
      let f: number;
      let g: number;
      if (round === 0) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (round === 1) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) & 15;
      } else if (round === 2) {
        f = b ^ c ^ d;
        g = (3 * i + 5) & 15;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) & 15;
      }
      const sum = (a + f + w(MD5_K, i) + block.getUint32(g * 4, true)) | 0;
      a = d;
      d = c;
      c = b;
      b = (b + rotl(sum, MD5_SHIFTS[round as 0 | 1 | 2 | 3][(i & 3) as 0 | 1 | 2 | 3])) | 0;
    }
    h[0] = w(h, 0) + a;
    h[1] = w(h, 1) + b;
    h[2] = w(h, 2) + c;
    h[3] = w(h, 3) + d;
  }
  return wordsToBytes(h, 4, true);
}

function sha1(bytes: Uint8Array): Uint8Array {
  const h = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0);
  const m = new Int32Array(80);
  for (const block of paddedBlocks(bytes, 64, false)) {
    for (let i = 0; i < 16; i++) m[i] = block.getInt32(i * 4);
    for (let i = 16; i < 80; i++)
      m[i] = rotl(w(m, i - 3) ^ w(m, i - 8) ^ w(m, i - 14) ^ w(m, i - 16), 1);
    let a = w(h, 0);
    let b = w(h, 1);
    let c = w(h, 2);
    let d = w(h, 3);
    let e = w(h, 4);
    for (let i = 0; i < 80; i++) {
      const f =
        i < 20
          ? ((b & c) | (~b & d)) + 0x5a827999
          : i < 40
            ? (b ^ c ^ d) + 0x6ed9eba1
            : i < 60
              ? ((b & c) | (b & d) | (c & d)) + 0x8f1bbcdc
              : (b ^ c ^ d) + 0xca62c1d6;
      const t = (rotl(a, 5) + f + e + w(m, i)) | 0;
      e = d;
      d = c;
      c = rotl(b, 30);
      b = a;
      a = t;
    }
    h[0] = w(h, 0) + a;
    h[1] = w(h, 1) + b;
    h[2] = w(h, 2) + c;
    h[3] = w(h, 3) + d;
    h[4] = w(h, 4) + e;
  }
  return wordsToBytes(h, 5);
}

const highWords = (pairs: Uint32Array) => Int32Array.from(pairs.filter((_, i) => i % 2 === 0));
const SHA256_K = highWords(SHA512_K).subarray(0, 64);

function sha256(bytes: Uint8Array): Uint8Array {
  const h = highWords(SHA512_INIT);
  const m = new Int32Array(64);
  const v = new Int32Array(8);
  for (const block of paddedBlocks(bytes, 64, false)) {
    for (let i = 0; i < 16; i++) m[i] = block.getInt32(i * 4);
    for (let i = 16; i < 64; i++) {
      const x = w(m, i - 15);
      const y = w(m, i - 2);
      const s0 = rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3);
      const s1 = rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10);
      m[i] = w(m, i - 16) + s0 + w(m, i - 7) + s1;
    }
    v.set(h);
    let [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, k = 0] = v;
    for (let i = 0; i < 64; i++) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const t1 = (k + s1 + ((e & f) ^ (~e & g)) + w(SHA256_K, i) + w(m, i)) | 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, k].forEach((x, i) => (h[i] = w(h, i) + x));
  }
  return wordsToBytes(h, 8);
}

/** SHA-512 core on 32-bit halves: `>>> 0` keeps low halves unsigned so carries can be divided out. */
function sha512Core(bytes: Uint8Array, init: Uint32Array, outWords: number): Uint8Array {
  const h = Uint32Array.from(init);
  const m = new Uint32Array(160);
  const v = new Uint32Array(16);
  for (const block of paddedBlocks(bytes, 128, false)) {
    for (let i = 0; i < 32; i++) m[i] = block.getUint32(i * 4);
    for (let i = 32; i < 160; i += 2) {
      const xh = w(m, i - 30);
      const xl = w(m, i - 29);
      const yh = w(m, i - 4);
      const yl = w(m, i - 3);
      const s0h = ((xh >>> 1) | (xl << 31)) ^ ((xh >>> 8) | (xl << 24)) ^ (xh >>> 7);
      const s0l = ((xl >>> 1) | (xh << 31)) ^ ((xl >>> 8) | (xh << 24)) ^ ((xl >>> 7) | (xh << 25));
      const s1h = ((yh >>> 19) | (yl << 13)) ^ ((yl >>> 29) | (yh << 3)) ^ (yh >>> 6);
      const s1l =
        ((yl >>> 19) | (yh << 13)) ^ ((yh >>> 29) | (yl << 3)) ^ ((yl >>> 6) | (yh << 26));
      const low = w(m, i - 31) + (s0l >>> 0) + w(m, i - 13) + (s1l >>> 0);
      m[i + 1] = low;
      m[i] = w(m, i - 32) + s0h + w(m, i - 14) + s1h + Math.floor(low / 0x100000000);
    }
    v.set(h);
    for (let i = 0; i < 160; i += 2) {
      const ah = w(v, 0);
      const al = w(v, 1);
      const eh = w(v, 8);
      const el = w(v, 9);
      const s1h =
        ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23));
      const s1l =
        ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23));
      const chh = (eh & w(v, 10)) ^ (~eh & w(v, 12));
      const chl = (el & w(v, 11)) ^ (~el & w(v, 13));
      const t1Low = w(v, 15) + (s1l >>> 0) + (chl >>> 0) + w(SHA512_K, i + 1) + w(m, i + 1);
      const t1High =
        (w(v, 14) + s1h + chh + w(SHA512_K, i) + w(m, i) + Math.floor(t1Low / 0x100000000)) | 0;
      const s0h = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25));
      const s0l = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25));
      const majh = (ah & w(v, 2)) ^ (ah & w(v, 4)) ^ (w(v, 2) & w(v, 4));
      const majl = (al & w(v, 3)) ^ (al & w(v, 5)) ^ (w(v, 3) & w(v, 5));
      const eLow = w(v, 7) + (t1Low >>> 0);
      const aLow = (t1Low >>> 0) + (s0l >>> 0) + (majl >>> 0);
      const eHigh = w(v, 6) + t1High + Math.floor(eLow / 0x100000000);
      const aHigh = t1High + s0h + majh + Math.floor(aLow / 0x100000000);
      v.copyWithin(2, 0, 14);
      v[0] = aHigh;
      v[1] = aLow;
      v[8] = eHigh;
      v[9] = eLow;
    }
    for (let i = 0; i < 16; i += 2) {
      const low = w(h, i + 1) + w(v, i + 1);
      h[i + 1] = low;
      h[i] = w(h, i) + w(v, i) + Math.floor(low / 0x100000000);
    }
  }
  return wordsToBytes(h, outWords);
}

export function digest(algorithm: HashAlgorithm, bytes: Uint8Array): Uint8Array {
  switch (algorithm) {
    case 'md5':
      return md5(bytes);
    case 'sha1':
      return sha1(bytes);
    case 'sha256':
      return sha256(bytes);
    case 'sha384':
      return sha512Core(bytes, SHA384_INIT, 12);
    case 'sha512':
      return sha512Core(bytes, SHA512_INIT, 16);
  }
}

/** HMAC (RFC 2104) with any of the hashes above. */
export function hmac(algorithm: HashAlgorithm, key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = algorithm === 'sha384' || algorithm === 'sha512' ? 128 : 64;
  const block = new Uint8Array(blockSize);
  block.set(key.length > blockSize ? digest(algorithm, key) : key);
  const keyed = (pad: number, data: Uint8Array) => {
    const joined = new Uint8Array(blockSize + data.length);
    joined.set(block.map((byte) => byte ^ pad));
    joined.set(data, blockSize);
    return digest(algorithm, joined);
  };
  return keyed(0x5c, keyed(0x36, message));
}
