import { describe, expect, it } from 'vitest';
import { averageColor, colorRows, engine, hexOf, mainColors, type Rgba } from './index';

const fill = (parts: [Rgba, number][]) =>
  Uint8Array.from(parts.flatMap(([color, n]) => Array.from({ length: n }, () => color).flat()));

describe('image colors', () => {
  it('averages pixels and lets transparent ones count less', () => {
    expect(averageColor(Uint8Array.of(10, 20, 30, 255))).toEqual([10, 20, 30, 255]);
    expect(averageColor(Uint8Array.of(0, 0, 0, 255, 100, 200, 50, 255))).toEqual([
      50, 100, 25, 255,
    ]);
    expect(averageColor(Uint8Array.of(255, 0, 0, 255, 0, 0, 255, 0))).toEqual([255, 0, 0, 128]);
    expect(averageColor(Uint8Array.of(9, 9, 9, 0))).toEqual([0, 0, 0, 0]);
  });
  it('writes the notations', () => {
    expect(hexOf([15, 118, 110, 255])).toBe('#0f766e');
    expect(hexOf([15, 118, 110, 128])).toBe('#0f766e80');
    expect(colorRows([15, 118, 110, 255]).map((r) => r.label)).toContain('OKLCH');
  });
  it('lists the main colors by area, without transparent parts', () => {
    const [red, blue, sand]: Rgba[] = [
      [200, 30, 30, 255],
      [20, 40, 160, 255],
      [240, 230, 200, 255],
    ] as Rgba[];
    const data = fill([
      [red as Rgba, 100],
      [[0, 0, 0, 0], 500],
      [blue as Rgba, 300],
      [sand as Rgba, 100],
    ]);
    const main = mainColors(data, 100, 6);
    expect(main.map((m) => hexOf(m.color)).slice(0, 1)).toEqual(['#1428a0']);
    expect(main).toHaveLength(3);
    expect(main[0]?.share).toBeCloseTo(0.3);
    expect(mainColors(data, 100, 2)).toHaveLength(2);
  });
  it('reads documentation examples', () => {
    const run = (input: string) => engine(input, undefined, { progress: () => undefined });
    expect(run('pixels=15,118,110').output).toMatch(/^HEX: #0f766e\n/);
    expect(run('pixels=0,0,0;100,200,50').output).toMatch(/^HEX: #326419\n/);
    for (const input of ['', 'pixels=1,2', 'pixels=1,2,300', 'pixels=a,b,c'])
      expect(run(input).diagnostics[0]?.code).toBe('PIXEL_INVALID');
  });
});
