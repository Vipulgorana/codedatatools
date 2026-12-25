/**
 * Writes animated GIF files (GIF89a). Each frame has its own 256 colors, chosen as for PNG palettes.
 */
import type { Engine } from '../../workspace/contracts';
import { quantize } from '../png-palette';
import { answer, plural, problem, readSettings } from '../settings-shared';

export const GIF_CODES = ['GIF_NO_FRAMES'] as const;

export interface Frame {
  /** RGBA, all frames at the size of the file. */
  data: Uint8ClampedArray;
  /** In place of the delay of the file, in milliseconds. */
  delay?: number;
}
export interface GifOptions {
  width: number;
  height: number;
  /** How long each frame stays, in milliseconds. GIF counts in hundredths of a second. */
  delay: number;
  /** 0 repeats without end, a smaller number plays once. */
  repeat: number;
  /** Colors per frame, 2 to 256. */
  colors?: number;
  /** Holes show the frame before, in place of the background. */
  keep?: boolean;
}

/** Fewer than 2 hundredths is slowed down by browsers. */
export const hundredths = (delay: number) =>
  Math.max(2, Math.min(65_535, Math.round(delay / 10) || 2));

/** The compression of GIF: codes of growing width, up to 12 bits, written from the lowest bit. */
export function lzw(indices: Uint8Array, minSize: number): number[] {
  const out: number[] = [];
  let [bits, held] = [0, 0];
  const clear = 1 << minSize;
  let size = minSize + 1;
  let next = clear + 2;
  const table = new Map<number, number>();
  const write = (code: number) => {
    held |= code << bits;
    bits += size;
    while (bits >= 8) {
      out.push(held & 255);
      held >>>= 8;
      bits -= 8;
    }
  };
  write(clear);
  let word = indices[0] as number;
  for (let i = 1; i < indices.length; i++) {
    const letter = indices[i] as number;
    const key = (word << 8) | letter;
    const code = table.get(key);
    if (code !== undefined) {
      word = code;
      continue;
    }
    write(word);
    if (next === 4096) {
      write(clear);
      table.clear();
      size = minSize + 1;
      next = clear + 2;
    } else {
      // The reader learns each word one code later, so the width grows after this number.
      if (next === 1 << size) size++;
      table.set(key, next++);
    }
    word = letter;
  }
  write(word);
  write(clear + 1);
  if (bits > 0) out.push(held & 255);
  return out;
}

export function encodeGif(
  frames: readonly Frame[],
  { width, height, delay, repeat, colors: most = 256, keep = false }: GifOptions,
): Uint8Array<ArrayBuffer> {
  const out: number[] = [];
  const text = (value: string) => out.push(...[...value].map((c) => c.charCodeAt(0)));
  const word = (value: number) => out.push(value & 255, (value >> 8) & 255);
  text('GIF89a');
  word(width);
  word(height);
  out.push(0x70, 0, 0);
  if (frames.length > 1 && repeat >= 0) {
    out.push(0x21, 0xff, 11);
    text('NETSCAPE2.0');
    out.push(3, 1);
    word(repeat);
    out.push(0);
  }
  for (const frame of frames) {
    // GIF knows no half transparency.
    const data = new Uint8ClampedArray(frame.data);
    for (let i = 3; i < data.length; i += 4) {
      if ((data[i] as number) >= 128) data[i] = 255;
      else data.fill(0, i - 3, i + 1);
    }
    const { indices, palette } = quantize(data, width, most);
    const colors = palette.length / 4;
    let clear = -1;
    for (let i = 0; i < colors; i++) if (palette[i * 4 + 3] === 0) clear = i;
    const depth = Math.max(1, Math.ceil(Math.log2(colors)));
    // Restore to the background before the next frame, where this one has holes.
    out.push(0x21, 0xf9, 4, ((keep ? 1 : 2) << 2) | (clear >= 0 ? 1 : 0));
    word(hundredths(frame.delay ?? delay));
    out.push(Math.max(0, clear), 0);
    out.push(0x2c);
    word(0);
    word(0);
    word(width);
    word(height);
    out.push(0x80 | (depth - 1));
    for (let i = 0; i < 1 << depth; i++)
      out.push(palette[i * 4] ?? 0, palette[i * 4 + 1] ?? 0, palette[i * 4 + 2] ?? 0);
    const minSize = Math.max(2, depth);
    out.push(minSize);
    const packed = lzw(indices, minSize);
    for (let at = 0; at < packed.length; at += 255) {
      const block = packed.slice(at, at + 255);
      out.push(block.length);
      for (const byte of block) out.push(byte);
    }
    out.push(0);
  }
  out.push(0x3b);
  return Uint8Array.from(out);
}

/** `frames=10`, `delay=200`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const frames = Math.round(Number(o['frames']));
  if (!(frames >= 1)) return problem('GIF_NO_FRAMES', 'Add at least one image.');
  const each = hundredths(Number(o['delay'] ?? 500)) / 100;
  return answer(
    `${plural(frames, 'frame')}, ${Math.round(frames * each * 100) / 100} seconds for one round`,
  );
};
