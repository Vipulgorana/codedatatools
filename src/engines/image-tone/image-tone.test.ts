import { describe, expect, it } from 'vitest';
import { changeTone, engine, findThreshold, type ToneOptions } from '.';

const change = (pixel: number[], options: Partial<ToneOptions>) => {
  const data = new Uint8ClampedArray(pixel);
  changeTone(data, { tone: 'gray', brightness: 0, contrast: 0, threshold: 128, ...options });
  return [...data];
};
const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('image-tone', () => {
  it('weighs the colors as the eye does and keeps the transparency', () => {
    expect(change([255, 0, 0, 90], {})).toEqual([54, 54, 54, 90]);
    expect(change([0, 255, 0, 255], {})).toEqual([182, 182, 182, 255]);
    expect(change([255, 255, 255, 255], {})).toEqual([255, 255, 255, 255]);
  });
  it('makes black and white, sepia and inverted colors', () => {
    expect(change([200, 200, 200, 255], { tone: 'bw' })).toEqual([255, 255, 255, 255]);
    expect(change([100, 100, 100, 255], { tone: 'bw' })).toEqual([0, 0, 0, 255]);
    expect(change([100, 100, 100, 255], { tone: 'sepia' })).toEqual([135, 120, 94, 255]);
    expect(change([10, 20, 30, 7], { tone: 'invert' })).toEqual([245, 235, 225, 7]);
  });
  it('changes brightness and contrast', () => {
    expect(change([100, 100, 100, 255], { brightness: 50 })[0]).toBe(164);
    expect(change([100, 100, 100, 255], { contrast: 50 })[0]).toBe(72);
    expect(change([100, 100, 100, 255], { contrast: -100 })[0]).toBe(128);
  });
  it('finds the brightness between dark letters and a gray page', () => {
    const page = new Uint8ClampedArray(
      Array.from({ length: 100 }, (_, i) =>
        i < 20 ? [40, 40, 40, 255] : [150, 150, 150, 255],
      ).flat(),
    );
    const threshold = findThreshold(page);
    expect(threshold).toBeGreaterThan(40);
    expect(threshold).toBeLessThanOrEqual(150);
  });
  it('answers in words', () => {
    expect(run('color=#c8102e')).toMatchObject({ ok: true, output: 'Becomes: #393939' });
    expect(run('color=red')).toMatchObject({ diagnostics: [{ code: 'TONE_NOT_A_COLOR' }] });
  });
});
