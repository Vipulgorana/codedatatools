import { describe, expect, it } from 'vitest';
import { engine, gridPieces } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('image-split', () => {
  it('uses every pixel once', () => {
    const pieces = gridPieces(1000, 301, 3, 2);
    expect(pieces).toHaveLength(6);
    expect(pieces.reduce((sum, p) => sum + p.width * p.height, 0)).toBe(301_000);
    expect(pieces.map((p) => p.x).slice(0, 3)).toEqual([0, 333, 667]);
    expect(pieces[5]).toMatchObject({ row: 2, column: 3, y: 151, height: 150 });
  });
  it('never makes pieces smaller than a pixel', () => {
    expect(gridPieces(2, 1, 9, 9)).toHaveLength(2);
    expect(gridPieces(10, 10, 0, Number.NaN)).toHaveLength(1);
  });
  it('answers in words', () => {
    expect(run('image=3240x1080\ncolumns=3')).toMatchObject({
      output: '3 pieces of about 1080 × 1080 px',
    });
    expect(run('image=100x100\ncolumns=1')).toMatchObject({
      diagnostics: [{ code: 'SPLIT_NOTHING_TO_CUT' }],
    });
  });
});
