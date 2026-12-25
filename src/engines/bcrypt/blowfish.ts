/** The bcrypt password hash (Provos and Mazières, 1999), with the $2b$ rules for long passwords. */

const WORDS = 18 + 4 * 256;
let digitsOfPi: Int32Array | undefined;

/**
 * Blowfish starts from the first 33,344 binary digits of pi after the point. Machin's formula gives
 * them in a few milliseconds, which is shorter than a table of 1,042 numbers.
 */
function piWords(): Int32Array {
  if (digitsOfPi) return digitsOfPi;
  const spare = 64n;
  const one = 1n << (BigInt(WORDS * 32) + spare);
  const arctan = (inverse: bigint) => {
    let power = one / inverse;
    let sum = power;
    const square = inverse * inverse;
    for (let n = 3n, sign = -1n; power > 0n; n += 2n, sign = -sign) {
      power /= square;
      sum += (sign * power) / n;
    }
    return sum;
  };
  const pi = 4n * (4n * arctan(5n) - arctan(239n));
  const hex = ((pi % one) >> spare).toString(16).padStart(WORDS * 8, '0');
  digitsOfPi = Int32Array.from({ length: WORDS }, (_, i) =>
    Number.parseInt(hex.slice(i * 8, i * 8 + 8), 16),
  );
  return digitsOfPi;
}

/** The first 18 words are the P-array, the others the four S-boxes. */
type State = Int32Array;

/** Encrypts the pair (left, right) and stores it at `at` of `out`. */
function encrypt(s: State, left: number, right: number, out: Int32Array, at: number): void {
  let l = left ^ (s[0] as number);
  let r = right;
  for (let i = 1; i < 17; i += 2) {
    r ^=
      ((((s[18 + (l >>> 24)] as number) + (s[274 + ((l >>> 16) & 255)] as number)) ^
        (s[530 + ((l >>> 8) & 255)] as number)) +
        (s[786 + (l & 255)] as number)) ^
      (s[i] as number);
    l ^=
      ((((s[18 + (r >>> 24)] as number) + (s[274 + ((r >>> 16) & 255)] as number)) ^
        (s[530 + ((r >>> 8) & 255)] as number)) +
        (s[786 + (r & 255)] as number)) ^
      (s[i + 1] as number);
  }
  out[at] = r ^ (s[17] as number);
  out[at + 1] = l;
}

/** The bytes as 18 numbers of 32 bits, starting again when they run out. */
const cycle = (bytes: Uint8Array): Int32Array =>
  Int32Array.from({ length: 18 }, (_, i) => {
    let word = 0;
    for (let k = 0; k < 4; k++) word = (word << 8) | (bytes[(i * 4 + k) % bytes.length] as number);
    return word;
  });

function expandKey(s: State, key: Int32Array, salt: Int32Array | null): void {
  for (let i = 0; i < 18; i++) (s[i] as number) ^= key[i] as number;
  let l = 0;
  let r = 0;
  for (let i = 0; i < WORDS; i += 2) {
    if (salt) {
      l ^= salt[i & 2] as number;
      r ^= salt[(i & 2) + 1] as number;
    }
    encrypt(s, l, r, s, i);
    l = s[i] as number;
    r = s[i + 1] as number;
  }
}

/** Returns the 23 bytes of the hash. `password` is UTF-8 without the closing zero byte. */
export function bcryptRaw(
  password: Uint8Array,
  salt: Uint8Array,
  cost: number,
  progress: (done: number, total: number) => void = () => undefined,
): Uint8Array {
  const bytes = new Uint8Array(Math.min(72, password.length + 1));
  bytes.set(password.subarray(0, 72));
  const key = cycle(bytes);
  const saltWords = cycle(salt);
  const state = piWords().slice();
  expandKey(state, key, saltWords);
  const rounds = 2 ** cost;
  for (let i = 0; i < rounds; i++) {
    if (i % 256 === 0) progress(i, rounds);
    expandKey(state, key, null);
    expandKey(state, saltWords, null);
  }
  const text = new TextEncoder().encode('OrpheanBeholderScryDoubt');
  const block = cycle(text).slice(0, 6);
  for (let n = 0; n < 64; n++)
    for (let i = 0; i < 6; i += 2)
      encrypt(state, block[i] as number, block[i + 1] as number, block, i);
  const out = new Uint8Array(24);
  const view = new DataView(out.buffer);
  block.forEach((word, i) => view.setInt32(i * 4, word));
  return out.subarray(0, 23);
}

const ALPHABET = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function encodeBase64(bytes: Uint8Array): string {
  let text = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const [a = 0, b = 0, c = 0] = bytes.subarray(i, i + 3);
    const left = bytes.length - i;
    text += ALPHABET.charAt(a >> 2) + ALPHABET.charAt(((a & 3) << 4) | (b >> 4));
    if (left > 1) text += ALPHABET.charAt(((b & 15) << 2) | (c >> 6));
    if (left > 2) text += ALPHABET.charAt(c & 63);
  }
  return text;
}

/** The salt is 22 characters, of which the last holds only two bits. */
export function decodeSalt(text: string): Uint8Array {
  const out = new Uint8Array(16);
  let bits = 0;
  let held = 0;
  let at = 0;
  for (const c of text) {
    bits = (bits << 6) | ALPHABET.indexOf(c);
    held += 6;
    if (held >= 8 && at < 16) {
      held -= 8;
      out[at++] = (bits >> held) & 255;
    }
  }
  return out;
}
