import { describe, expect, it } from 'vitest';
import { centered, cropPixels, engine, ratioOf } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('image-crop', () => {
  it('puts the largest frame of a shape in the middle', () => {
    expect(centered(1, 400, 200)).toEqual({ x: 0.25, y: 0, width: 0.5, height: 1 });
    expect(centered(2, 400, 400)).toEqual({ x: 0, y: 0.25, width: 1, height: 0.5 });
    expect(ratioOf('original', 400, 200)).toBe(2);
    expect(ratioOf('free', 400, 200)).toBeNull();
  });
  it('keeps the shape exact to the pixel', () => {
    for (const [w, h] of [
      [4031, 3023],
      [1001, 999],
    ] as const) {
      const cut = cropPixels(centered(1, w, h), w, h, 1);
      expect(cut.width).toBe(cut.height);
      expect(cut.x + cut.width).toBeLessThanOrEqual(w);
      expect(cut.y + cut.height).toBeLessThanOrEqual(h);
    }
  });
  it('answers in words', () => {
    expect(run('image=4000x3000\nshape=1:1')).toMatchObject({
      output: 'Largest frame: 3000 × 3000 px',
    });
    expect(run('image=1x1\nshape=round')).toMatchObject({
      diagnostics: [{ code: 'CROP_UNKNOWN_SHAPE' }],
    });
  });
});
