import { describe, expect, it } from 'vitest';
import { engine, planCollage } from './index';

const ctx = { progress: () => undefined };

describe('collage', () => {
  it('fills the picture with no empty cell', () => {
    const { cells } = planCollage(3, { shape: 'square', columns: 2, gap: 20 });
    expect(cells).toHaveLength(3);
    expect(cells[2]).toEqual({ x: 20, y: 1010, width: 1960, height: 970 });
  });
  it('needs two photos', () => {
    expect(engine('photos=1', undefined, ctx).diagnostics[0]?.code).toBe('COLLAGE_TOO_FEW');
  });
});
