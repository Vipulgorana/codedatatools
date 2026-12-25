import { describe, expect, it } from 'vitest';
import { engine, encodeGif, hundredths, lzw } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

/** A reader written from the format, apart from the writer. */
function unpack(bytes: readonly number[], minSize: number): number[] {
  const clear = 1 << minSize;
  let [size, at, held, bits] = [minSize + 1, 0, 0, 0];
  let table: number[][] = [];
  const reset = () => {
    table = Array.from({ length: clear + 2 }, (_, i) => [i]);
    size = minSize + 1;
  };
  reset();
  const out: number[] = [];
  let last: number[] | null = null;
  for (;;) {
    while (bits < size) {
      if (at >= bytes.length) throw new Error('cut off');
      held |= (bytes[at++] as number) << bits;
      bits += 8;
    }
    const code = held & ((1 << size) - 1);
    held >>>= size;
    bits -= size;
    if (code === clear) {
      reset();
      last = null;
      continue;
    }
    if (code === clear + 1) return out;
    const word: number[] | null = table[code] ?? (last ? [...last, last[0] as number] : null);
    if (!word || code > table.length) throw new Error(`bad code ${code}`);
    out.push(...word);
    if (last && table.length < 4096) {
      table.push([...last, word[0] as number]);
      if (table.length === 1 << size && size < 12) size++;
    }
    last = word;
  }
}

describe('gif-encode', () => {
  it('compresses so that a reader gets every pixel back, also when the table is full', () => {
    let seed = 1;
    const noise = Uint8Array.from({ length: 60_000 }, () => {
      seed = (seed * 48271) % 2147483647;
      return seed % 256;
    });
    const stripes = Uint8Array.from({ length: 20_000 }, (_, i) => (i >> 5) % 4);
    for (const [data, minSize] of [
      [noise, 8],
      [stripes, 2],
      [new Uint8Array([3]), 2],
    ] as const)
      expect(unpack(lzw(data, minSize), minSize)).toEqual([...data]);
  });
  it('writes header, loop, delay and colors', () => {
    const red = new Uint8ClampedArray([255, 0, 0, 255, 255, 0, 0, 255]);
    const hole = new Uint8ClampedArray([0, 0, 255, 255, 9, 9, 9, 20]);
    const file = encodeGif([{ data: red }, { data: hole }], {
      width: 2,
      height: 1,
      delay: 250,
      repeat: 0,
    });
    const text = String.fromCharCode(...file);
    expect(text.startsWith('GIF89a')).toBe(true);
    expect(text).toContain('NETSCAPE2.0');
    expect(file.at(-1)).toBe(0x3b);
    const controls = [...file.keys()].filter(
      (i) => file[i] === 0x21 && file[i + 1] === 0xf9 && file[i + 2] === 4,
    );
    expect(controls).toHaveLength(2);
    expect(file[(controls[0] as number) + 4]).toBe(25);
    // Only the second frame has a transparent color.
    expect(controls.map((i) => (file[i + 3] as number) & 1)).toEqual([0, 1]);
  });
  it('keeps the delay in what browsers show', () => {
    expect(hundredths(0)).toBe(2);
    expect(hundredths(5)).toBe(2);
    expect(hundredths(505)).toBe(51);
  });
  it('answers in words', () => {
    expect(run('frames=10\ndelay=200')).toMatchObject({
      ok: true,
      output: '10 frames, 2 seconds for one round',
    });
    expect(run('frames=0')).toMatchObject({ diagnostics: [{ code: 'GIF_NO_FRAMES' }] });
  });
});
