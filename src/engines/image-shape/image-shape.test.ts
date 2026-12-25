import { describe, expect, it } from 'vitest';
import { engine, planShape } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('image-shape', () => {
  it('takes the largest square in the middle for a circle', () => {
    expect(planShape(1200, 801, 'circle', 10)).toEqual({
      crop: { x: 199, y: 0, width: 801, height: 801 },
      radiusX: 400.5,
      radiusY: 400.5,
    });
  });
  it('keeps the size for an oval and rounded corners', () => {
    expect(planShape(1200, 800, 'oval', 10)).toMatchObject({ radiusX: 600, radiusY: 400 });
    expect(planShape(1200, 800, 'rounded', 10)).toMatchObject({ radiusX: 80, radiusY: 80 });
    expect(planShape(1200, 800, 'rounded', 500)).toMatchObject({ radiusX: 400 });
  });
  it('answers in words', () => {
    expect(run('image=1200x800\nradius=10')).toMatchObject({
      output: 'Result: 1200 × 800 px\nRadius: 80 px',
    });
    expect(run('image=1200x800\nshape=circle')).toMatchObject({ output: 'Result: 800 × 800 px' });
    expect(run('image=1200x800\nradius=0')).toMatchObject({
      diagnostics: [{ code: 'SHAPE_NO_RADIUS' }],
    });
  });
});
