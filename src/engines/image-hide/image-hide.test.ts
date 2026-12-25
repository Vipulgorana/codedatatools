import { describe, expect, it } from 'vitest';
import { blockSize, blur, engine, hide, pixelate } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
/** Black and white stripes, one pixel wide: the finest detail there is. */
const stripes = (width: number, height: number) =>
  new Uint8ClampedArray(
    Array.from({ length: width * height }, (_, i) => {
      const v = (i % width) % 2 ? 255 : 0;
      return [v, v, v, 255];
    }).flat(),
  );
const spread = (data: Uint8ClampedArray) => {
  const reds = [...data].filter((_, i) => i % 4 === 0);
  return Math.max(...reds) - Math.min(...reds);
};

describe('image-hide', () => {
  it('averages whole squares, also cut ones at the edge', () => {
    const data = new Uint8ClampedArray([0, 0, 0, 255, 100, 0, 0, 255, 50, 0, 0, 255]);
    pixelate(data, 3, 1, 2);
    expect([...data]).toEqual([50, 0, 0, 255, 50, 0, 0, 255, 50, 0, 0, 255]);
  });
  it('removes fine detail with both ways', () => {
    for (const way of ['blur', 'pixels'] as const) {
      const data = stripes(60, 30);
      hide(data, 60, 30, way, 50);
      expect(spread(data)).toBeLessThan(20);
      expect(data[3]).toBe(255);
    }
    const data = stripes(8, 2);
    hide(data, 8, 2, 'black', 1);
    expect(spread(data)).toBe(0);
  });
  it('does not change a picture of one color', () => {
    const data = new Uint8ClampedArray(20 * 10 * 4).fill(200);
    blur(data, 20, 10, 6);
    expect(new Set(data)).toEqual(new Set([200]));
  });
  it('makes squares in relation to the part', () => {
    expect(blockSize(300, 40, 50)).toBe(8);
    expect(blockSize(3, 3, 1)).toBe(2);
    expect(blockSize(300, 40, 100)).toBeGreaterThan(blockSize(300, 40, 1));
  });
  it('answers in words', () => {
    expect(run('part=300x40')).toMatchObject({ output: 'Squares of 8 px' });
    expect(run('part=')).toMatchObject({ diagnostics: [{ code: 'HIDE_NO_SIZE' }] });
  });
});
