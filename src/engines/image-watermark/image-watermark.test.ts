import { describe, expect, it } from 'vitest';
import { engine, placeMark } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('image-watermark', () => {
  it('stays inside the image in every corner', () => {
    for (const place of [
      'bottom-right',
      'bottom-left',
      'top-right',
      'top-left',
      'center',
    ] as const) {
      const { fontSize, spots } = placeMark(1000, 600, { place, size: 5, textWidth: 4 });
      expect(fontSize).toBe(30);
      const { x = 0, y = 0 } = spots[0] ?? {};
      expect(x - 60).toBeGreaterThanOrEqual(0);
      expect(x + 60).toBeLessThanOrEqual(1000);
      expect(y - 15).toBeGreaterThanOrEqual(0);
      expect(y + 15).toBeLessThanOrEqual(600);
    }
  });
  it('makes a long text smaller until it fits', () => {
    const { fontSize } = placeMark(1000, 1000, { place: 'center', size: 50, textWidth: 10 });
    expect(fontSize * 10).toBeCloseTo(940);
  });
  it('repeats the text over the whole image', () => {
    const { spots } = placeMark(1000, 600, { place: 'tiles', size: 5, textWidth: 4 });
    expect(spots.length).toBeGreaterThan(15);
    for (const [left, top] of [
      [0, 0],
      [500, 0],
      [0, 300],
      [500, 300],
    ] as const)
      expect(
        spots.some(({ x, y }) => x >= left && x < left + 500 && y >= top && y < top + 300),
      ).toBe(true);
  });
  it('answers in words and asks for a text', () => {
    expect(run('image=4000x3000\ntext=© Ana')).toMatchObject({
      ok: true,
      output: 'Letters: about 150 px high\nOn the image: 1 time',
    });
    expect(run('image=4000x3000\ntext=')).toMatchObject({
      diagnostics: [{ code: 'WATERMARK_NO_TEXT' }],
    });
  });
});
