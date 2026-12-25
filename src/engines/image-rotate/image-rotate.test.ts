import { describe, expect, it } from 'vitest';
import { engine, innerSize, planRotation } from '.';

const at = (m: readonly number[], x: number, y: number) =>
  [
    (m[0] as number) * x + (m[2] as number) * y + (m[4] as number),
    (m[1] as number) * x + (m[3] as number) * y + (m[5] as number),
  ].map(Math.round);
const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('image-rotate', () => {
  it('moves the corners for quarter turns to the right', () => {
    const plan = planRotation(400, 300, { degrees: 90, flip: 'none', isCut: true });
    expect(plan).toMatchObject({ width: 300, height: 400 });
    expect(at(plan?.matrix ?? [], 0, 0)).toEqual([300, 0]);
    expect(at(plan?.matrix ?? [], 0, 300)).toEqual([0, 0]);
    const left = planRotation(400, 300, { degrees: -90, flip: 'none', isCut: true });
    expect(at(left?.matrix ?? [], 0, 0)).toEqual([0, 400]);
  });
  it('mirrors before it turns', () => {
    const plan = planRotation(400, 300, { degrees: 0, flip: 'horizontal', isCut: true });
    expect(at(plan?.matrix ?? [], 0, 0)).toEqual([400, 0]);
    const both = planRotation(400, 300, { degrees: 180, flip: 'vertical', isCut: true });
    expect(at(both?.matrix ?? [], 0, 0)).toEqual([400, 0]);
  });
  it('makes room for the corners or cuts them off', () => {
    const wide = planRotation(400, 300, { degrees: 45, flip: 'none', isCut: false });
    expect(wide).toMatchObject({ width: 495, height: 495 });
    expect(at(wide?.matrix ?? [], 200, 150)).toEqual([248, 248]);
    const inner = innerSize(400, 300, (5 * Math.PI) / 180);
    expect(inner.width).toBeLessThan(400);
    // All four corners of the inner rectangle lie inside the turned image.
    for (const degrees of [1, 5, 30, 45, 60, 89, 120])
      for (const [w, h] of [
        [400, 300],
        [300, 400],
        [900, 100],
      ] as const) {
        const angle = (degrees * Math.PI) / 180;
        const size = innerSize(w, h, angle);
        for (const [sx, sy] of [
          [1, 1],
          [1, -1],
        ] as const) {
          const [x, y] = [(sx * size.width) / 2, (sy * size.height) / 2];
          expect(Math.abs(x * Math.cos(angle) + y * Math.sin(angle))).toBeLessThan(w / 2 + 0.01);
          expect(Math.abs(y * Math.cos(angle) - x * Math.sin(angle))).toBeLessThan(h / 2 + 0.01);
        }
      }
  });
  it('answers in words and refuses sizes no browser can draw', () => {
    expect(run('image=4000x3000\ndegrees=90')).toMatchObject({
      ok: true,
      output: 'Result: 3000 × 4000 px',
    });
    expect(run('image=16000x16000\ndegrees=45')).toMatchObject({
      diagnostics: [{ code: 'ROTATE_TOO_LARGE' }],
    });
  });
});
