/**
 * Raw DEFLATE (RFC 1951) without the browser's streams, because engines are synchronous. Compression
 * uses LZ77 with the fixed Huffman tables: spreadsheet XML repeats itself so much that this is
 * enough. Decompression reads every block type.
 */
const LENGTH_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131,
  163, 195, 227, 258,
];
const LENGTH_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
  3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];
const CODE_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

export class DeflateError extends Error {}

interface Huffman {
  counts: Uint16Array;
  symbols: Uint16Array;
}

/** Adds one and returns the number before. */
function bump(counts: Uint16Array, at: number): number {
  const before = counts[at] as number;
  counts[at] = before + 1;
  return before;
}

function huffman(lengths: ArrayLike<number>): Huffman {
  const counts = new Uint16Array(16);
  for (let i = 0; i < lengths.length; i++) bump(counts, lengths[i] as number);
  counts[0] = 0;
  const offsets = new Uint16Array(16);
  for (let i = 1; i < 16; i++) offsets[i] = (offsets[i - 1] as number) + (counts[i - 1] as number);
  const symbols = new Uint16Array(lengths.length);
  for (let i = 0; i < lengths.length; i++)
    if (lengths[i]) symbols[bump(offsets, lengths[i] as number)] = i;
  return { counts, symbols };
}

const FIXED_LENGTHS = Uint8Array.from({ length: 288 }, (_, i) =>
  i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8,
);
const FIXED = { literals: huffman(FIXED_LENGTHS), distances: huffman(new Uint8Array(30).fill(5)) };

/** Refuses to write more than `limit` bytes, so a small file cannot fill the memory. */
export function inflateRaw(data: Uint8Array, limit: number): Uint8Array {
  let out = new Uint8Array(Math.min(limit, Math.max(1024, data.length * 4)));
  let size = 0;
  let at = 0;
  let hold = 0;
  let held = 0;
  const fail = (message: string) => new DeflateError(message);
  const room = (more: number) => {
    if (size + more > limit) throw fail('too large');
    if (size + more <= out.length) return;
    const bigger = new Uint8Array(Math.min(limit, Math.max(out.length * 2, size + more)));
    bigger.set(out.subarray(0, size));
    out = bigger;
  };
  const bits = (n: number): number => {
    while (held < n) {
      if (at >= data.length) throw fail('ends too early');
      hold |= (data[at++] as number) << held;
      held += 8;
    }
    const value = hold & ((1 << n) - 1);
    hold >>>= n;
    held -= n;
    return value;
  };
  const decode = ({ counts, symbols }: Huffman): number => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let length = 1; length < 16; length++) {
      if (held === 0) {
        if (at >= data.length) throw fail('ends too early');
        hold = data[at++] as number;
        held = 8;
      }
      code |= hold & 1;
      hold >>>= 1;
      held--;
      const count = counts[length] as number;
      if (code - count < first) return symbols[index + (code - first)] as number;
      index += count;
      first = (first + count) << 1;
      code <<= 1;
    }
    throw fail('has an invalid code');
  };

  for (let last = false; !last;) {
    last = bits(1) === 1;
    const type = bits(2);
    if (type === 0) {
      hold = held = 0;
      const length = (data[at] ?? 0) | ((data[at + 1] ?? 0) << 8);
      at += 4;
      if (at + length > data.length) throw fail('ends too early');
      room(length);
      out.set(data.subarray(at, at + length), size);
      at += length;
      size += length;
      continue;
    }
    if (type === 3) throw fail('has an invalid block');
    let { literals, distances } = FIXED;
    if (type === 2) {
      const literalCount = bits(5) + 257;
      const distanceCount = bits(5) + 1;
      const codeCount = bits(4) + 4;
      const lengths = new Uint8Array(320);
      for (let i = 0; i < codeCount; i++) lengths[CODE_ORDER[i] as number] = bits(3);
      const codes = huffman(lengths.subarray(0, 19));
      lengths.fill(0);
      for (let i = 0; i < literalCount + distanceCount;) {
        const symbol = decode(codes);
        if (symbol < 16) lengths[i++] = symbol;
        else {
          if (symbol === 16 && i === 0) throw fail('has an invalid code');
          const value = symbol === 16 ? (lengths[i - 1] as number) : 0;
          const repeat = symbol === 16 ? 3 + bits(2) : symbol === 17 ? 3 + bits(3) : 11 + bits(7);
          lengths.fill(value, i, (i += repeat));
        }
      }
      literals = huffman(lengths.subarray(0, literalCount));
      distances = huffman(lengths.subarray(literalCount, literalCount + distanceCount));
    }
    for (;;) {
      const symbol = decode(literals);
      if (symbol < 256) {
        room(1);
        out[size++] = symbol;
      } else if (symbol === 256) break;
      else {
        if (symbol > 285) throw fail('has an invalid code');
        const length =
          (LENGTH_BASE[symbol - 257] as number) + bits(LENGTH_EXTRA[symbol - 257] as number);
        const code = decode(distances);
        const distance = (DIST_BASE[code] ?? Infinity) + bits(DIST_EXTRA[code] ?? 0);
        if (distance > size) throw fail('has an invalid distance');
        room(length);
        for (let i = 0; i < length; i++, size++) out[size] = out[size - distance] as number;
      }
    }
  }
  return out.slice(0, size);
}

const HASH_BITS = 15;
const WINDOW = 32768;
const MAX_CHAIN = 16;

const LENGTH_CODE = new Uint8Array(259);
LENGTH_BASE.forEach((base, code) => LENGTH_CODE.fill(code, base, 259));
const distanceCode = (distance: number): number => {
  let low = 0;
  let high = DIST_BASE.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if ((DIST_BASE[middle] as number) <= distance) low = middle;
    else high = middle - 1;
  }
  return low;
};
/** Huffman codes are written from their highest bit, all other fields from the lowest. */
const reverse = (value: number, length: number): number => {
  let result = 0;
  for (let i = 0; i < length; i++) result |= ((value >>> i) & 1) << (length - 1 - i);
  return result;
};
const FIXED_CODES = Uint16Array.from({ length: 288 }, (_, i) =>
  i < 144
    ? reverse(0x30 + i, 8)
    : i < 256
      ? reverse(0x190 + i - 144, 9)
      : i < 280
        ? reverse(i - 256, 7)
        : reverse(0xc0 + i - 280, 8),
);
const DISTANCE_CODES = Uint8Array.from({ length: 30 }, (_, i) => reverse(i, 5));

export function deflateRaw(data: Uint8Array): Uint8Array {
  let out = new Uint8Array(1024 + (data.length >> 2));
  let size = 0;
  let hold = 0;
  let held = 0;
  const put = (value: number, length: number) => {
    hold |= value << held;
    held += length;
    while (held >= 8) {
      if (size === out.length) {
        const bigger = new Uint8Array(out.length * 2);
        bigger.set(out);
        out = bigger;
      }
      out[size++] = hold & 255;
      hold >>>= 8;
      held -= 8;
    }
  };
  const symbol = (s: number) => put(FIXED_CODES[s] as number, FIXED_LENGTHS[s] as number);
  const head = new Int32Array(1 << HASH_BITS).fill(-1);
  const previous = new Int32Array(WINDOW);
  const end = data.length;
  const remember = (i: number): number => {
    const key =
      ((((data[i] as number) << 16) | ((data[i + 1] as number) << 8) | (data[i + 2] as number)) *
        0x9e3779b1) >>>
      (32 - HASH_BITS);
    const before = head[key] as number;
    previous[i & (WINDOW - 1)] = before;
    head[key] = i;
    return before;
  };

  put(1, 1); // the only block
  put(1, 2); // fixed codes
  for (let i = 0; i < end;) {
    let best = 0;
    let bestAt = 0;
    if (i + 3 <= end) {
      const most = Math.min(258, end - i);
      let from = remember(i);
      for (let chain = 0; from >= 0 && i - from <= WINDOW && chain < MAX_CHAIN; chain++) {
        if (data[from + best] === data[i + best]) {
          let length = 0;
          while (length < most && data[from + length] === data[i + length]) length++;
          if (length > best) [best, bestAt] = [length, from];
          if (length === most) break;
        }
        const next = previous[from & (WINDOW - 1)] as number;
        if (next >= from) break; // overwritten by a newer position
        from = next;
      }
    }
    if (best < 3) {
      symbol(data[i++] as number);
      continue;
    }
    const lengthCode = LENGTH_CODE[best] as number;
    symbol(257 + lengthCode);
    put(best - (LENGTH_BASE[lengthCode] as number), LENGTH_EXTRA[lengthCode] as number);
    const code = distanceCode(i - bestAt);
    put(DISTANCE_CODES[code] as number, 5);
    put(i - bestAt - (DIST_BASE[code] as number), DIST_EXTRA[code] as number);
    for (const stop = i++ + best; i < stop; i++) if (i + 3 <= end) remember(i);
  }
  symbol(256);
  put(0, 7);
  return out.slice(0, size);
}
