/**
 * Reduces an image to at most 256 colors and writes it as a PNG with a palette (ADR-062). Browsers
 * can only write PNG files with full color. Colors: median cut over a histogram, then two rounds of
 * k-means. Compression is passed in, because it is asynchronous in browsers.
 */
import { crc32 } from '../zip-store';

export interface Quantized {
  /** One palette index for each pixel. */
  indices: Uint8Array;
  /** RGBA, four bytes for each color. */
  palette: Uint8Array;
  /** False when the image had few enough colors to keep them all. */
  reduced: boolean;
}

/** 5 bits for each color channel and 4 for alpha. */
const BINS = 1 << 19;
const binOf = (r: number, g: number, b: number, a: number) =>
  ((r >> 3) << 14) | ((g >> 3) << 9) | ((b >> 3) << 4) | (a >> 4);

/** The colors as 32-bit numbers, or null when there are more than `max`. */
function exactColors(pixels: Uint32Array, max: number): Map<number, number> | null {
  const colors = new Map<number, number>();
  let last = -1;
  for (let i = 0; i < pixels.length; i++) {
    const color = pixels[i] as number;
    if (color === last) continue;
    last = color;
    if (!colors.has(color)) {
      if (colors.size === max) return null;
      colors.set(color, colors.size);
    }
  }
  return colors;
}

interface Box {
  bins: number[];
  channel: number;
  /** Spread along `channel` times the number of pixels. */
  score: number;
}

/** `data` is RGBA. Fully transparent pixels all become one color, which nobody can see. */
export function quantize(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  maxColors: number,
): Quantized {
  const count = data.length >> 2;
  const source = new Uint8Array(data);
  const pixels = new Uint32Array(source.buffer);
  for (let i = 0; i < count; i++) if (source[i * 4 + 3] === 0) pixels[i] = 0;

  const exact = exactColors(pixels, maxColors);
  if (exact) {
    const indices = new Uint8Array(count);
    for (let i = 0; i < count; i++) indices[i] = exact.get(pixels[i] as number) as number;
    return {
      indices,
      palette: new Uint8Array(Uint32Array.from(exact.keys()).buffer),
      reduced: false,
    };
  }

  const weights = new Uint32Array(BINS);
  const sums = new Float64Array(BINS * 4);
  let hasClear = false;
  // This loop and the one in `dither` run once for every pixel, so they allocate nothing.
  for (let at = 0; at < count * 4; at += 4) {
    const r = source[at] as number;
    const g = source[at + 1] as number;
    const b = source[at + 2] as number;
    const a = source[at + 3] as number;
    if (a === 0) {
      hasClear = true;
      continue;
    }
    const bin = binOf(r, g, b, a);
    weights[bin] = (weights[bin] as number) + 1;
    const sum = bin * 4;
    sums[sum] = (sums[sum] as number) + r;
    sums[sum + 1] = (sums[sum + 1] as number) + g;
    sums[sum + 2] = (sums[sum + 2] as number) + b;
    sums[sum + 3] = (sums[sum + 3] as number) + a;
  }
  const used: number[] = [];
  for (let bin = 0; bin < BINS; bin++) if (weights[bin]) used.push(bin);
  const mean = (bin: number, c: number) => (sums[bin * 4 + c] as number) / (weights[bin] as number);

  const makeBox = (bins: number[]): Box => {
    let best = { channel: 0, score: -1 };
    for (let c = 0; c < 4; c++) {
      let [total, sum, squares] = [0, 0, 0];
      for (const bin of bins) {
        const [w, v] = [weights[bin] as number, mean(bin, c)];
        total += w;
        sum += w * v;
        squares += w * v * v;
      }
      const score = squares - (sum * sum) / total;
      if (score > best.score) best = { channel: c, score };
    }
    return { bins, ...best };
  };
  const limit = maxColors - (hasClear ? 1 : 0);
  const boxes = [makeBox(used)];
  while (boxes.length < limit) {
    let widest = -1;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i] as Box;
      if (box.bins.length > 1 && (widest < 0 || box.score > (boxes[widest] as Box).score))
        widest = i;
    }
    if (widest < 0) break;
    const { bins, channel } = boxes[widest] as Box;
    bins.sort((x, y) => mean(x, channel) - mean(y, channel));
    const half = bins.reduce((sum, bin) => sum + (weights[bin] as number), 0) / 2;
    let [cut, seen] = [0, 0];
    while (cut < bins.length - 1 && (cut === 0 || seen < half))
      seen += weights[bins[cut++] as number] as number;
    boxes[widest] = makeBox(bins.slice(0, cut));
    boxes.push(makeBox(bins.slice(cut)));
  }

  const size = boxes.length;
  const centers = new Float64Array(size * 4);
  const average = (groups: readonly (readonly number[])[]) =>
    groups.forEach((bins, i) => {
      if (bins.length === 0) return;
      const total = bins.reduce((sum, bin) => sum + (weights[bin] as number), 0);
      for (let c = 0; c < 4; c++)
        centers[i * 4 + c] =
          bins.reduce((sum, bin) => sum + (sums[bin * 4 + c] as number), 0) / total;
    });
  const nearest = (r: number, g: number, b: number, a: number) => {
    let [best, distance] = [0, Infinity];
    for (let i = 0; i < size; i++) {
      const dr = r - (centers[i * 4] as number);
      const dg = g - (centers[i * 4 + 1] as number);
      const db = b - (centers[i * 4 + 2] as number);
      const da = a - (centers[i * 4 + 3] as number);
      // The eye is most sensitive to green and least to blue.
      const d = 3 * dr * dr + 4 * dg * dg + 2 * db * db + 4 * da * da;
      if (d < distance) [best, distance] = [i, d];
    }
    return best;
  };
  average(boxes.map((box) => box.bins));
  for (let round = 0; round < 2; round++) {
    const groups: number[][] = Array.from({ length: size }, () => []);
    for (const bin of used)
      groups[nearest(mean(bin, 0), mean(bin, 1), mean(bin, 2), mean(bin, 3))]?.push(bin);
    average(groups);
  }

  const palette = new Uint8Array((size + (hasClear ? 1 : 0)) * 4);
  centers.forEach((v, i) => (palette[i] = Math.round(v)));
  return { indices: dither(source, width, palette, nearest, size), palette, reduced: true };
}

/** Floyd–Steinberg at 3/4 strength: hides the steps in smooth areas without much noise. */
function dither(
  source: Uint8Array,
  width: number,
  palette: Uint8Array,
  nearest: (r: number, g: number, b: number, a: number) => number,
  clearIndex: number,
): Uint8Array {
  const count = source.length >> 2;
  const indices = new Uint8Array(count);
  const cache = new Int16Array(BINS).fill(-1);
  // One extra pixel on each side, so the edges need no special case.
  let row = new Float32Array((width + 2) * 3);
  let below = new Float32Array((width + 2) * 3);
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  const spread = (at: number, error: number) => {
    const share = error * (0.75 / 16);
    row[at + 3] = (row[at + 3] as number) + share * 7;
    below[at - 3] = (below[at - 3] as number) + share * 3;
    below[at] = (below[at] as number) + share * 5;
    below[at + 3] = (below[at + 3] as number) + share;
  };
  for (let i = 0; i < count; i++) {
    const x = i % width;
    if (x === 0 && i > 0) {
      [row, below] = [below, row];
      below.fill(0);
    }
    const at = i * 4;
    const a = source[at + 3] as number;
    if (a === 0) {
      indices[i] = clearIndex;
      continue;
    }
    const e = (x + 1) * 3;
    const r = clamp((source[at] as number) + (row[e] as number));
    const g = clamp((source[at + 1] as number) + (row[e + 1] as number));
    const b = clamp((source[at + 2] as number) + (row[e + 2] as number));
    const bin = binOf(r, g, b, a);
    let index = cache[bin] as number;
    if (index < 0) index = cache[bin] = nearest(r, g, b, a);
    indices[i] = index;
    const color = index * 4;
    // Flat areas, as in a screenshot, have no error to pass on.
    const dr = r - (palette[color] as number);
    const dg = g - (palette[color + 1] as number);
    const db = b - (palette[color + 2] as number);
    if (dr !== 0) spread(e, dr);
    if (dg !== 0) spread(e + 1, dg);
    if (db !== 0) spread(e + 2, db);
  }
  return indices;
}

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(body.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, body.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(body, 8);
  view.setUint32(body.length + 8, crc32(out.subarray(4, body.length + 8)));
  return out;
}

/** `deflate` must write the zlib format, as `new CompressionStream('deflate')` does. */
export async function encodePalettePng(
  width: number,
  height: number,
  { indices, palette }: Quantized,
  deflate: (data: Uint8Array) => Promise<Uint8Array>,
): Promise<Uint8Array> {
  const colors = palette.length / 4;
  const depth = colors <= 2 ? 1 : colors <= 4 ? 2 : colors <= 16 ? 4 : 8;
  const rowBytes = Math.ceil((width * depth) / 8);
  // Each row starts with its filter type. 0, no filter, suits palettes best.
  const rows = new Uint8Array((rowBytes + 1) * height);
  for (let y = 0; y < height; y++) {
    const start = y * (rowBytes + 1) + 1;
    for (let x = 0; x < width; x++) {
      const at = start + ((x * depth) >> 3);
      const shift = 8 - depth - ((x * depth) & 7);
      rows[at] = (rows[at] as number) | ((indices[y * width + x] as number) << shift);
    }
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([depth, 3, 0, 0, 0], 8);
  const alpha = Uint8Array.from({ length: colors }, (_, i) => palette[i * 4 + 3] as number);
  const opaque = alpha.every((a) => a === 255);
  const parts = [
    Uint8Array.from(SIGNATURE),
    chunk('IHDR', header),
    chunk(
      'PLTE',
      palette.filter((_, i) => i % 4 !== 3),
    ),
    ...(opaque ? [] : [chunk('tRNS', alpha)]),
    chunk('IDAT', await deflate(rows)),
    chunk('IEND', new Uint8Array(0)),
  ];
  const file = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    file.set(part, at);
    at += part.length;
  }
  return file;
}
