import { describe, expect, it } from 'vitest';
import { buildIcon, engine } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('image-icon', () => {
  it('writes a directory and one picture for each size', () => {
    const pixels = new Uint8ClampedArray(16 * 16 * 4);
    pixels.set([10, 20, 30, 255], 0); // top left
    const png = new Uint8Array([0x89, 1, 2]);
    const file = buildIcon([
      { size: 16, pixels },
      { size: 256, png },
    ]);
    const view = new DataView(file.buffer);
    expect([0, 2, 4].map((at) => view.getUint16(at, true))).toEqual([0, 1, 2]);
    expect(file[6]).toBe(16);
    expect(file[22]).toBe(0); // 0 stands for 256
    const [length, offset] = [view.getUint32(14, true), view.getUint32(18, true)];
    expect(offset).toBe(38);
    expect(length).toBe(40 + 16 * 16 * 4 + 16 * 4);
    expect(view.getInt32(offset + 8, true)).toBe(32); // colors and mask
    // Rows start below, so the top left pixel opens the last row, as blue, green, red, alpha.
    expect([...file.subarray(offset + 40 + 15 * 64, offset + 44 + 15 * 64)]).toEqual([
      30, 20, 10, 255,
    ]);
    // In the mask, a 1 is see-through.
    const mask = offset + 40 + 16 * 16 * 4;
    expect(file[mask]).toBe(0xff);
    expect(file[mask + 15 * 4]).toBe(0x7f);
    expect([...file.subarray(view.getUint32(34, true))]).toEqual([...png]);
  });
  it('answers in words', () => {
    expect(run('sizes=16, 32, 48')).toMatchObject({
      ok: true,
      output: 'In the file: 16 × 16, 32 × 32, 48 × 48 px\nSize without compression: 15.1 KB',
    });
    expect(run('sizes=')).toMatchObject({ diagnostics: [{ code: 'ICON_NO_SIZE' }] });
  });
});
