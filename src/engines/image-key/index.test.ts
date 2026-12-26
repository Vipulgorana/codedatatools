import { describe, expect, it } from 'vitest';
import { cornerColor, engine, removeColor, rgb } from '.';

const ctx = { progress: () => undefined };
const W: [number, number, number, number] = [255, 255, 255, 255];
const B: [number, number, number, number] = [0, 0, 0, 255];
/** A white 5 × 5 image with a black ring around one white pixel. */
const ring = () =>
  new Uint8ClampedArray(
    Array.from({ length: 25 }, (_, p) => {
      const [x, y] = [p % 5, Math.floor(p / 5)];
      return Math.max(Math.abs(x - 2), Math.abs(y - 2)) === 1 ? B : W;
    }).flat(),
  );
const alpha = (data: Uint8ClampedArray, p: number) => data[p * 4 + 3];
const white = { color: rgb('#ffffff'), tolerance: 10 };

describe('image key', () => {
  it('keeps enclosed areas unless asked to remove them', () => {
    const outside = ring();
    expect(removeColor(outside, 5, 5, { ...white, everywhere: false })).toBe(16);
    expect([alpha(outside, 0), alpha(outside, 6), alpha(outside, 12)]).toEqual([0, 255, 255]);

    const all = ring();
    expect(removeColor(all, 5, 5, { ...white, everywhere: true })).toBe(17);
    expect(alpha(all, 12)).toBe(0);
  });

  it('takes the color that the corners share', () => {
    const data = ring();
    data.set(B, 0);
    expect(cornerColor(data, 5, 5)).toEqual([255, 255, 255]);
  });

  it('smooths the edge of shades that are close', () => {
    const data = new Uint8ClampedArray([...W, 215, 215, 215, 255]);
    removeColor(data, 2, 1, { ...white, everywhere: false });
    expect(alpha(data, 1)).toBeGreaterThan(0);
    expect(alpha(data, 1)).toBeLessThan(255);
  });

  it('answers the examples and says what is wrong', () => {
    expect(engine('color=#fff\ntolerance=20', undefined, ctx)).toMatchObject({ ok: true });
    expect(engine('color=sky', undefined, ctx)).toMatchObject({ ok: false });
    expect(engine('found=no', undefined, ctx)).toMatchObject({ ok: false });
  });
});
