import { describe, expect, it } from 'vitest';
import { engine, type PaletteData } from './index';

const ctx = { progress: () => undefined };

describe('color palette', () => {
  it('turns around the color wheel', () => {
    const { groups } = engine('#ff0000', undefined, ctx).data as PaletteData;
    const colors = (id: string) => groups.find((g) => g.id === id)?.colors;
    expect(colors('complementary')).toEqual(['#ff0000', '#00ffff']);
    expect(colors('triadic')).toEqual(['#ff0000', '#00ff00', '#0000ff']);
    expect(engine('blurple', undefined, ctx).diagnostics[0]?.code).toBe('PALETTE_INVALID_COLOR');
  });
});
