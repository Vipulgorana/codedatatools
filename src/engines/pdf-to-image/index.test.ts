import { describe, expect, it } from 'vitest';
import { MAX_OUTPUT_PIXELS, MAX_OUTPUT_SIDE } from '../image-output';
import { engine, imageName, pageSize, PDF_IMAGE_CODES } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('pdf-to-image', () => {
  it('counts pixels from points and dpi', () => {
    expect(pageSize(612, 792, 100)).toMatchObject({ width: 850, height: 1100, isReduced: false });
    expect(pageSize(72, 72, 300)).toMatchObject({ width: 300, height: 300 });
    expect(pageSize(0.1, 0.1, 96)).toMatchObject({ width: 1, height: 1 });
  });

  it('stays inside what a browser can draw', () => {
    for (const [width, height] of [
      [14_400, 14_400],
      [14_400, 100],
      [3_000, 9_000],
    ] as const) {
      const size = pageSize(width, height, 600);
      expect(size.isReduced).toBe(true);
      expect(Math.max(size.width, size.height)).toBeLessThanOrEqual(MAX_OUTPUT_SIDE);
      expect(size.width * size.height).toBeLessThanOrEqual(MAX_OUTPUT_PIXELS * 1.001);
      expect((size.width / size.height) * (height / width)).toBeCloseTo(1, 2);
    }
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(imageName('report', 7, 120, 'jpg')).toBe('report-page-007.jpg');
    expect(run('page=210x297 mm\ndpi=150\ncount=12\npages=1-3')).toMatchObject({
      ok: true,
      output: 'Images: 3 files\nSize: 1,240 × 1,754 px each',
    });
    const codes = ['count=2\npages=3', 'dpi=5000'].map((input) => {
      const result = run(input);
      return result.diagnostics[0]?.code;
    });
    expect(codes).toEqual([...PDF_IMAGE_CODES]);
  });
});
