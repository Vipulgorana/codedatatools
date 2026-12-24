import { describe, expect, it } from 'vitest';
import { engine, planResize, type Fit, type ResizeOptions } from './index';

const plan = (w: number, h: number, options: Partial<ResizeOptions>) =>
  planResize(w, h, { width: 0, height: 0, fit: 'inside', noEnlarge: true, ...options });
const size = (w: number, h: number, options: Partial<ResizeOptions>) => {
  const p = plan(w, h, options);
  return p.ok ? [p.width, p.height] : p.code;
};

describe('planResize', () => {
  it('keeps the proportions when one side is given', () => {
    expect(size(4000, 3000, { width: 1200 })).toEqual([1200, 900]);
    expect(size(3000, 4000, { height: 1000 })).toEqual([750, 1000]);
  });
  it('fits inside a box, whichever side is reached first', () => {
    expect(size(4000, 3000, { width: 1000, height: 1000 })).toEqual([1000, 750]);
    expect(size(3000, 4000, { width: 1000, height: 1000 })).toEqual([750, 1000]);
  });
  it('fills a box from the middle of the image', () => {
    expect(plan(4000, 3000, { width: 1080, height: 1080, fit: 'crop' })).toEqual({
      ok: true,
      width: 1080,
      height: 1080,
      crop: { x: 500, y: 0, width: 3000, height: 3000 },
    });
    expect(plan(1000, 3000, { width: 500, height: 250, fit: 'crop' })).toMatchObject({
      crop: { x: 0, y: 1250, width: 1000, height: 500 },
    });
  });
  it('stretches only when asked', () => {
    expect(plan(4000, 3000, { width: 300, height: 300, fit: 'stretch' })).toMatchObject({
      width: 300,
      height: 300,
      crop: { x: 0, y: 0, width: 4000, height: 3000 },
    });
  });
  it.each(['inside', 'crop', 'stretch'] as Fit[])('never enlarges with %s', (fit) => {
    const p = plan(400, 300, { width: 1000, height: 1000, fit });
    if (!p.ok) throw new Error(p.message);
    expect(p.note).toBe('Not enlarged');
    expect(p.width).toBeLessThanOrEqual(Math.ceil(p.crop.width));
    expect(p.height).toBeLessThanOrEqual(Math.ceil(p.crop.height));
    if (fit !== 'inside') expect(p.width).toBe(p.height);
  });
  it('enlarges when allowed, and by percent', () => {
    expect(size(400, 300, { width: 800, noEnlarge: false })).toEqual([800, 600]);
    expect(size(400, 300, { percent: 250, noEnlarge: false })).toEqual([1000, 750]);
    expect(size(401, 301, { percent: 50 })).toEqual([201, 151]);
  });
  it('never gives a side of zero and refuses sizes that are too large or missing', () => {
    expect(size(10_000, 2, { width: 100 })).toEqual([100, 1]);
    expect(size(100, 100, {})).toBe('RESIZE_NO_SIZE');
    expect(size(100, 100, { width: 20_000, noEnlarge: false })).toBe('RESIZE_TOO_LARGE');
    expect(size(100, 100, { width: 8_000, height: 8_000, noEnlarge: false })).toBe(
      'RESIZE_TOO_LARGE',
    );
  });
  it('describes the plan for documentation examples', () => {
    const run = (input: string) => engine(input, undefined, { progress: () => undefined }).output;
    expect(run('image=4000x3000 width=1200')).toBe('Result: 1200 × 900 px');
    expect(run('image=4000x3000 width=1080 height=1080 fit=crop')).toBe(
      'Result: 1080 × 1080 px\nPart used: 3000 × 3000 px from the middle',
    );
  });
});
