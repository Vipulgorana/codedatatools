/** Reads an animated GIF and makes its frames smaller. */
import type { Engine } from '../../workspace/contracts';
import { encodeGif, type Frame } from '../gif-encode';
import { answer, problem, readSettings } from '../settings-shared';

export const GIF_SHRINK_CODES = ['GIFSHRINK_NOT_GIF', 'GIFSHRINK_TOO_LARGE'] as const;
export const MAX_SOURCE_PIXELS = 150_000_000;

export interface Animation {
  width: number;
  height: number;
  /** 0 plays without end; -1 once. */
  repeat: number;
  /** Full pictures, as a viewer shows them. */
  frames: { data: Uint8ClampedArray; delay: number }[];
}

export class GifProblem extends Error {
  constructor(readonly code: (typeof GIF_SHRINK_CODES)[number]) {
    super(code);
  }
}

/** Unpacks the LZW data of one frame into color numbers. */
function unpack(data: Uint8Array, minSize: number, count: number): Uint8Array {
  const out = new Uint8Array(count);
  const clear = 1 << minSize;
  const prefix = new Int16Array(4096);
  const letter = new Uint8Array(4096);
  const stack = new Uint8Array(4097);
  for (let i = 0; i < clear; i++) letter[i] = i;
  let [size, next, previous, first] = [minSize + 1, clear + 2, -1, 0];
  let [bits, held, at, filled] = [0, 0, 0, 0];
  while (filled < count) {
    while (bits < size) {
      if (at >= data.length) return out;
      held |= (data[at++] as number) << bits;
      bits += 8;
    }
    let code = held & ((1 << size) - 1);
    held >>>= size;
    bits -= size;
    if (code === clear) {
      [size, next, previous] = [minSize + 1, clear + 2, -1];
      continue;
    }
    if (code === clear + 1 || code > next || (previous < 0 && code >= clear)) break;
    const read = code;
    let top = 0;
    if (code === next) {
      stack[top++] = first;
      code = previous;
    }
    while (code >= clear) {
      stack[top++] = letter[code] as number;
      code = prefix[code] as number;
    }
    first = code;
    stack[top++] = first;
    while (top > 0 && filled < count) out[filled++] = stack[--top] as number;
    if (previous >= 0 && next < 4096) {
      prefix[next] = previous;
      letter[next] = first;
      next++;
      if (next === 1 << size && size < 12) size++;
    }
    previous = read;
  }
  return out;
}

export function decodeGif(bytes: Uint8Array): Animation {
  const bad = () => new GifProblem('GIFSHRINK_NOT_GIF');
  if (!/^GIF8[79]a/.test(String.fromCharCode(...bytes.subarray(0, 6)))) throw bad();
  let at = 6;
  const byte = () => {
    const value = bytes[at++];
    if (value === undefined) throw bad();
    return value;
  };
  const word = () => byte() | (byte() << 8);
  const table = (flags: number) => {
    const length = 3 * (2 << (flags & 7));
    const colors = bytes.subarray(at, at + length);
    at += length;
    return colors;
  };
  /** The data blocks that follow, joined. */
  const blocks = () => {
    const parts: Uint8Array[] = [];
    // A file that was cut off ends here; what was read so far is kept.
    while (at < bytes.length) {
      const length = byte();
      if (length === 0) break;
      parts.push(bytes.subarray(at, at + length));
      at += length;
    }
    const joined = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
    let to = 0;
    for (const part of parts) {
      joined.set(part, to);
      to += part.length;
    }
    return joined;
  };

  const width = word();
  const height = word();
  const flags = byte();
  at += 2;
  const global = flags & 0x80 ? table(flags) : undefined;
  if (width < 1 || height < 1) throw bad();
  const screen = new Uint8ClampedArray(width * height * 4);
  const frames: Animation['frames'] = [];
  let repeat = -1;
  let [delay, dispose, clear] = [0, 0, -1];
  while (at < bytes.length) {
    const kind = byte();
    if (kind === 0x3b) break;
    if (kind === 0x21) {
      const label = byte();
      const data = blocks();
      if (label === 0xf9 && data.length >= 4) {
        dispose = ((data[0] as number) >> 2) & 7;
        clear = (data[0] as number) & 1 ? (data[3] as number) : -1;
        delay = ((data[1] as number) | ((data[2] as number) << 8)) * 10;
      }
      // The looping extension: its name, then 1 and the count.
      if (label === 0xff && data.length >= 14 && data[11] === 1)
        repeat = (data[12] as number) | ((data[13] as number) << 8);
      continue;
    }
    if (kind !== 0x2c) break;
    const [left, top, w, h] = [word(), word(), word(), word()];
    const local = byte();
    const colors = local & 0x80 ? table(local) : global;
    const minSize = byte();
    if (!colors || minSize < 1 || minSize > 11) throw bad();
    if ((frames.length + 1) * width * height > MAX_SOURCE_PIXELS || w * h > MAX_SOURCE_PIXELS)
      throw new GifProblem('GIFSHRINK_TOO_LARGE');
    const indices = unpack(blocks(), minSize, w * h);
    const before = dispose === 3 ? screen.slice() : undefined;
    // Interlaced frames hold every eighth row first, then fill in between.
    const rows: number[] = [];
    if (local & 0x40)
      for (const [from, step] of [
        [0, 8],
        [4, 8],
        [2, 4],
        [1, 2],
      ] as const)
        for (let y = from; y < h; y += step) rows.push(y);
    for (let i = 0; i < w * h; i++) {
      const index = indices[i] as number;
      if (index === clear) continue;
      const x = left + (i % w);
      const row = Math.floor(i / w);
      const y = top + (rows[row] ?? row);
      if (x >= width || y >= height) continue;
      const to = (y * width + x) * 4;
      screen[to] = colors[index * 3] ?? 0;
      screen[to + 1] = colors[index * 3 + 1] ?? 0;
      screen[to + 2] = colors[index * 3 + 2] ?? 0;
      screen[to + 3] = 255;
    }
    frames.push({ data: screen.slice(), delay: delay || 100 });
    if (dispose === 2)
      for (let y = top; y < Math.min(height, top + h); y++)
        screen.fill(0, (y * width + left) * 4, (y * width + Math.min(width, left + w)) * 4);
    if (before) screen.set(before);
    [delay, dispose, clear] = [0, 0, -1];
  }
  if (frames.length === 0) throw bad();
  return { width, height, repeat, frames };
}

/** Averages the source pixels under each new pixel. */
function scale(
  data: Uint8ClampedArray,
  width: number,
  to: { width: number; height: number },
  height: number,
) {
  const out = new Uint8ClampedArray(to.width * to.height * 4);
  for (let y = 0; y < to.height; y++) {
    const y0 = Math.floor((y * height) / to.height);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * height) / to.height));
    for (let x = 0; x < to.width; x++) {
      const x0 = Math.floor((x * width) / to.width);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * width) / to.width));
      let [r, g, b, solid] = [0, 0, 0, 0];
      for (let sy = y0; sy < y1; sy++)
        for (let sx = x0; sx < x1; sx++) {
          const from = (sy * width + sx) * 4;
          if (data[from + 3] === 0) continue;
          r += data[from] as number;
          g += data[from + 1] as number;
          b += data[from + 2] as number;
          solid++;
        }
      if (solid * 2 >= (y1 - y0) * (x1 - x0))
        out.set([r / solid, g / solid, b / solid, 255], (y * to.width + x) * 4);
    }
  }
  return out;
}

export interface ShrinkOptions {
  /** 1 keeps the size. */
  scale: number;
  colors: number;
  /** 2 keeps every second frame. */
  every: number;
  /** How far a color may be from the one before and still count as unchanged. */
  tolerance: number;
}

export function shrinkGif(bytes: Uint8Array, o: ShrinkOptions) {
  const source = decodeGif(bytes);
  const width = Math.max(1, Math.round(source.width * o.scale));
  const height = Math.max(1, Math.round(source.height * o.scale));
  const every = Math.max(1, Math.round(o.every));
  const frames: Frame[] = [];
  for (let i = 0; i < source.frames.length; i += every) {
    const group = source.frames.slice(i, i + every);
    const [first] = group;
    if (!first) continue;
    frames.push({
      data:
        width === source.width && height === source.height
          ? first.data
          : scale(first.data, source.width, { width, height }, source.height),
      // The time of the dropped frames goes to the one that stays.
      delay: group.reduce((sum, f) => sum + f.delay, 0),
    });
  }
  // Only pictures without holes can leave unchanged pixels out.
  const keep = frames.every((f) => f.data.every((v, i) => i % 4 !== 3 || v === 255));
  if (keep) {
    const shown = frames[0]?.data.slice();
    for (let n = 1; shown && n < frames.length; n++) {
      const data = (frames[n] as Frame).data.slice();
      for (let i = 0; i < data.length; i += 4) {
        const far = Math.max(
          Math.abs((data[i] as number) - (shown[i] as number)),
          Math.abs((data[i + 1] as number) - (shown[i + 1] as number)),
          Math.abs((data[i + 2] as number) - (shown[i + 2] as number)),
        );
        if (far <= o.tolerance) data.fill(0, i, i + 4);
        else shown.set(data.subarray(i, i + 4), i);
      }
      (frames[n] as Frame).data = data;
    }
  }
  const out = encodeGif(frames, {
    width,
    height,
    delay: 100,
    repeat: source.repeat,
    colors: o.colors,
    keep,
  });
  return { bytes: out, width, height, frames: frames.length, from: source.frames.length };
}

/** `width=800`, `height=600`, `scale=50`: the size after shrinking. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width, height] = [Number(o['width']), Number(o['height'])];
  if (!(width >= 1 && height >= 1))
    return problem('GIFSHRINK_NOT_GIF', 'This is not an animated GIF that can be read.');
  const by = Number(o['scale'] ?? 100) / 100;
  return answer(`${Math.round(width * by)} × ${Math.round(height * by)} px`);
};
