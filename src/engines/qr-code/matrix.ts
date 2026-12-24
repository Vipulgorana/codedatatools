/**
 * QR Code symbols per ISO/IEC 18004, versions 1 to 40: segment mode, Reed-Solomon blocks, placement
 * and mask choice. The result is a square of modules, true for dark.
 */
export type QrLevel = 'L' | 'M' | 'Q' | 'H';
export const QR_LEVELS: readonly QrLevel[] = ['L', 'M', 'Q', 'H'];

/** Error correction codewords per block and number of blocks, by version (ISO/IEC 18004, table 9). */
const ECC_PER_BLOCK: Record<QrLevel, readonly number[]> = {
  L: [
    7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30,
    26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  M: [
    10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  ],
  Q: [
    13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30,
    30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  H: [
    17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
};
const BLOCKS: Record<QrLevel, readonly number[]> = {
  L: [
    1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15,
    16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
  ],
  M: [
    1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25,
    26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
  Q: [
    1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34,
    35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
  ],
  H: [
    1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37,
    40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
  ],
};
const FORMAT_BITS: Record<QrLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

export const qrSize = (version: number) => version * 4 + 17;

/** Modules left for data and error correction after all fixed patterns. */
function rawModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    result -= (25 * align - 10) * align - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

function dataCodewords(version: number, level: QrLevel): number {
  const ecc = ECC_PER_BLOCK[level][version - 1] ?? 0;
  const blocks = BLOCKS[level][version - 1] ?? 0;
  return Math.floor(rawModules(version) / 8) - ecc * blocks;
}

const ALPHANUMERIC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
type Mode = 'numeric' | 'alphanumeric' | 'byte';
const MODE_BITS: Record<Mode, number> = { numeric: 1, alphanumeric: 2, byte: 4 };
/** Width of the length field for versions 1–9, 10–26 and 27–40. */
const COUNT_BITS: Record<Mode, readonly [number, number, number]> = {
  numeric: [10, 12, 14],
  alphanumeric: [9, 11, 13],
  byte: [8, 16, 16],
};

function chooseMode(text: string): Mode {
  if (/^\d+$/.test(text)) return 'numeric';
  return /^[0-9A-Z $%*+\-./:]+$/.test(text) ? 'alphanumeric' : 'byte';
}

function pushBits(bits: number[], value: number, length: number): void {
  for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
}

function encodeData(text: string, mode: Mode): { bits: number[]; count: number } {
  const bits: number[] = [];
  if (mode === 'numeric') {
    for (let i = 0; i < text.length; i += 3) {
      const part = text.slice(i, i + 3);
      pushBits(bits, Number(part), part.length * 3 + 1);
    }
    return { bits, count: text.length };
  }
  if (mode === 'alphanumeric') {
    for (let i = 0; i < text.length; i += 2) {
      const first = ALPHANUMERIC.indexOf(text.charAt(i));
      if (i + 1 < text.length)
        pushBits(bits, first * 45 + ALPHANUMERIC.indexOf(text.charAt(i + 1)), 11);
      else pushBits(bits, first, 6);
    }
    return { bits, count: text.length };
  }
  const bytes = new TextEncoder().encode(text);
  for (const byte of bytes) pushBits(bits, byte, 8);
  return { bits, count: bytes.length };
}

// ---- Reed-Solomon over GF(2^8) with polynomial 0x11d --------------------------------------------

function multiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 255;
}

function divisor(degree: number): number[] {
  const result = Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++)
      result[j] = multiply(result[j] ?? 0, root) ^ (result[j + 1] ?? 0);
    root = multiply(root, 2);
  }
  return result;
}

function remainder(data: readonly number[], by: readonly number[]): number[] {
  const result = by.map(() => 0);
  for (const byte of data) {
    const factor = byte ^ (result.shift() ?? 0);
    result.push(0);
    by.forEach((coefficient, i) => (result[i] = (result[i] ?? 0) ^ multiply(coefficient, factor)));
  }
  return result;
}

function interleave(data: readonly number[], version: number, level: QrLevel): number[] {
  const blocks = BLOCKS[level][version - 1] ?? 1;
  const ecc = ECC_PER_BLOCK[level][version - 1] ?? 0;
  const total = Math.floor(rawModules(version) / 8);
  const shortBlocks = blocks - (total % blocks);
  const shortData = Math.floor(total / blocks) - ecc;
  const by = divisor(ecc);
  const dataBlocks: number[][] = [];
  const eccBlocks: number[][] = [];
  let at = 0;
  for (let i = 0; i < blocks; i++) {
    const length = shortData + (i < shortBlocks ? 0 : 1);
    const block = data.slice(at, at + length);
    at += length;
    dataBlocks.push(block);
    eccBlocks.push(remainder(block, by));
  }
  const result: number[] = [];
  for (let i = 0; i <= shortData; i++)
    for (const block of dataBlocks) if (i < block.length) result.push(block[i] ?? 0);
  for (let i = 0; i < ecc; i++) for (const block of eccBlocks) result.push(block[i] ?? 0);
  return result;
}

// ---- placement ----------------------------------------------------------------------------------

function alignmentPositions(version: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2;
  const result = [6];
  for (let pos = qrSize(version) - 7; result.length < count; pos -= step) result.splice(1, 0, pos);
  return result;
}

const MASKS: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

class Grid {
  readonly size: number;
  readonly dark: boolean[][];
  private readonly fixed: boolean[][];

  constructor(
    readonly version: number,
    readonly level: QrLevel,
  ) {
    this.size = qrSize(version);
    const blank = () =>
      Array.from({ length: this.size }, () => Array<boolean>(this.size).fill(false));
    this.dark = blank();
    this.fixed = blank();
    this.drawFixed();
  }

  get(x: number, y: number): boolean {
    return this.dark[y]?.[x] ?? false;
  }

  private put(x: number, y: number, dark: boolean): void {
    const row = this.dark[y];
    const fixed = this.fixed[y];
    if (!row || !fixed || x < 0 || x >= this.size) return;
    row[x] = dark;
    fixed[x] = true;
  }

  private drawFixed(): void {
    const { size, version } = this;
    for (let i = 0; i < size; i++) {
      this.put(6, i, i % 2 === 0);
      this.put(i, 6, i % 2 === 0);
    }
    for (const [cx, cy] of [
      [3, 3],
      [size - 4, 3],
      [3, size - 4],
    ] as const)
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) {
          const ring = Math.max(Math.abs(dx), Math.abs(dy));
          this.put(cx + dx, cy + dy, ring !== 2 && ring !== 4);
        }
    const align = alignmentPositions(version);
    const last = align.length - 1;
    align.forEach((cx, i) =>
      align.forEach((cy, j) => {
        // The three corners with a finder pattern have none.
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++)
            this.put(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }),
    );
    this.drawFormat(0);
    if (version < 7) return;
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      this.put(a, b, dark);
      this.put(b, a, dark);
    }
  }

  drawFormat(mask: number): void {
    const data = (FORMAT_BITS[this.level] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) this.put(8, i, bit(i));
    this.put(8, 7, bit(6));
    this.put(8, 8, bit(7));
    this.put(7, 8, bit(8));
    for (let i = 9; i < 15; i++) this.put(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) this.put(this.size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) this.put(8, this.size - 15 + i, bit(i));
    this.put(8, this.size - 8, true);
  }

  drawCodewords(data: readonly number[]): void {
    let i = 0;
    for (let right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < this.size; step++)
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const y = ((right + 1) & 2) === 0 ? this.size - 1 - step : step;
          const row = this.dark[y];
          if (!row || this.fixed[y]?.[x] || i >= data.length * 8) continue;
          row[x] = (((data[i >>> 3] ?? 0) >>> (7 - (i & 7))) & 1) !== 0;
          i++;
        }
    }
  }

  applyMask(mask: number): void {
    const flips = MASKS[mask];
    if (!flips) return;
    this.dark.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (!this.fixed[y]?.[x] && flips(x, y)) row[x] = !dark;
      }),
    );
  }

  /** The four penalty rules (ISO/IEC 18004, 7.8.3). Fewer points are easier to scan. */
  penalty(): number {
    const { size } = this;
    let result = 0;
    let dark = 0;
    for (const read of [
      (a: number, b: number) => this.get(b, a),
      (a: number, b: number) => this.get(a, b),
    ])
      for (let a = 0; a < size; a++) {
        let run = 0;
        let history = 0;
        for (let b = 0; b < size; b++) {
          const now = read(a, b);
          run = b > 0 && now === read(a, b - 1) ? run + 1 : 1;
          if (run === 5) result += 3;
          else if (run > 5) result++;
          history = ((history << 1) | (now ? 1 : 0)) & 0x7ff;
          // 1:1:3:1:1 with four light modules on one side.
          if (b >= 10 && (history === 0x5d0 || history === 0x05d)) result += 40;
        }
      }
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const now = this.get(x, y);
        if (now) dark++;
        if (
          x + 1 < size &&
          y + 1 < size &&
          now === this.get(x + 1, y) &&
          now === this.get(x, y + 1) &&
          now === this.get(x + 1, y + 1)
        )
          result += 3;
      }
    const total = size * size;
    return result + Math.floor(Math.abs(dark * 20 - total * 10) / total) * 10;
  }
}

export interface QrMatrix {
  version: number;
  size: number;
  mode: Mode;
  dark: readonly (readonly boolean[])[];
}

/** Returns null when the text does not fit into the largest symbol. */
export function makeQr(text: string, level: QrLevel): QrMatrix | null {
  const mode = chooseMode(text);
  const { bits: data, count } = encodeData(text, mode);
  let version = 1;
  for (; version <= 40; version++) {
    const countBits = COUNT_BITS[mode][version < 10 ? 0 : version < 27 ? 1 : 2];
    const fits = 4 + countBits + data.length <= dataCodewords(version, level) * 8;
    if (fits && count < 2 ** countBits) break;
  }
  if (version > 40) return null;

  const bits: number[] = [];
  pushBits(bits, MODE_BITS[mode], 4);
  pushBits(bits, count, COUNT_BITS[mode][version < 10 ? 0 : version < 27 ? 1 : 2]);
  for (const bit of data) bits.push(bit);
  const capacity = dataCodewords(version, level) * 8;
  pushBits(bits, 0, Math.min(4, capacity - bits.length));
  pushBits(bits, 0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) pushBits(bits, pad, 8);
  const bytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8)
    bytes.push(bits.slice(i, i + 8).reduce((value, bit) => (value << 1) | bit, 0));

  const grid = new Grid(version, level);
  grid.drawCodewords(interleave(bytes, version, level));
  let best = 0;
  let lowest = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    grid.applyMask(mask);
    grid.drawFormat(mask);
    const points = grid.penalty();
    if (points < lowest) [lowest, best] = [points, mask];
    grid.applyMask(mask); // masking twice restores the data
  }
  grid.applyMask(best);
  grid.drawFormat(best);
  return { version, size: grid.size, mode, dark: grid.dark };
}
