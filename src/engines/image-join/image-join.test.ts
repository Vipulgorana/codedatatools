import { describe, expect, it } from 'vitest';
import { engine, planJoin } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const two = [
  { width: 1200, height: 800 },
  { width: 600, height: 600 },
];

describe('image-join', () => {
  it('stacks, lines up the edges and leaves the gap between only', () => {
    expect(planJoin(two, { direction: 'down', columns: 2, gap: 10, isMatched: true })).toEqual({
      width: 600,
      height: 1010,
      places: [
        { x: 0, y: 0, width: 600, height: 400 },
        { x: 0, y: 410, width: 600, height: 600 },
      ],
    });
  });
  it('centers smaller pictures when sizes are kept', () => {
    const plan = planJoin(two, { direction: 'across', columns: 1, gap: 0, isMatched: false });
    expect(plan).toMatchObject({ width: 1800, height: 800 });
    expect(plan?.places[1]).toEqual({ x: 1200, y: 100, width: 600, height: 600 });
  });
  it('fills a grid row by row', () => {
    const square = { width: 100, height: 100 };
    const plan = planJoin([square, square, square], {
      direction: 'grid',
      columns: 2,
      gap: 0,
      isMatched: true,
    });
    expect(plan).toMatchObject({ width: 200, height: 200 });
    expect(plan?.places[2]).toMatchObject({ x: 0, y: 100 });
  });
  it('answers in words', () => {
    expect(run('images=1200x800 600x600')).toMatchObject({ output: 'Result: 600 × 1000 px' });
    expect(run('images=1x1')).toMatchObject({ diagnostics: [{ code: 'JOIN_TOO_FEW' }] });
    expect(run('images=9000x9000 9000x9000')).toMatchObject({
      diagnostics: [{ code: 'JOIN_TOO_LARGE' }],
    });
  });
});
