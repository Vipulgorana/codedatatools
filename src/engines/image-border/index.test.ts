import { describe, expect, it } from 'vitest';
import { engine, hexColor, planBorder } from '.';

const ctx = { progress: () => undefined };

describe('image border', () => {
  it('measures the frame on the shorter side', () => {
    expect(planBorder(1000, 500, 10, false)).toEqual({ width: 1100, height: 600, border: 50 });
    expect(planBorder(1000, 500, 10, true)).toEqual({ width: 1100, height: 750, border: 50 });
    expect(planBorder(10, 10, 1, false).border).toBe(1);
  });

  it('reads hex colors', () => {
    expect(hexColor('#ABC')).toBe('#aabbcc');
    expect(hexColor('1e40af')).toBe('#1e40af');
    expect(hexColor('blue')).toBeNull();
  });

  it('answers the examples and says what is wrong', () => {
    expect(engine('image=800x600\nwidth=5', undefined, ctx)).toMatchObject({
      output: 'Result: 860 × 660 px\nBorder: 30 px',
    });
    expect(engine('image=800x600\nwidth=0', undefined, ctx)).toMatchObject({ ok: false });
    expect(engine('image=800x600\ncolor=sky', undefined, ctx)).toMatchObject({ ok: false });
  });
});
