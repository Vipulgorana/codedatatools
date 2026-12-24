import { getCollection } from 'astro:content';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  LOGO_CENTER_PATH,
  LOGO_TILE_PATHS,
  LOGO_VIEWBOX,
  WORDMARK_PATH,
} from '../../src/brand/logo-paths';
import { categories } from '../../src/registry/categories';
import { SITE_URL, SOCIAL_IMAGE, categorySocialImage, guideSocialImage } from '../../src/seo/site';

// The founder's first logo stays in the repository unchanged, although ADR-064 redrew its symbol.
const ORIGINAL = 'design/brand-assets/logo-original.svg';
const ORIGINAL_SHA256 = '73824f2209a99b2ad2c9fdd8ee4e73a1fbe7dea1dd168d2d419bb7610a42bff2';

const pathsOf = (svg: string) =>
  [...svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"\/>/g)].map((m) => ({
    fill: m[1] ?? '',
    d: m[2] ?? '',
  }));

/** Bounding box of the points that a path from the build script passes through. */
function box(d: string) {
  let x = 0;
  let y = 0;
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [, command = '', args = ''] of d.matchAll(/([MHVACahv])([^MHVACahvz]+)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const relative = command === command.toLowerCase();
    const [endX, endY] = [n.at(-2) ?? NaN, n.at(-1) ?? NaN];
    if (command === 'H' || command === 'h') x = endY + (relative ? x : 0);
    else if (command === 'V' || command === 'v') y = endY + (relative ? y : 0);
    else {
      x = endX + (relative ? x : 0);
      y = endY + (relative ? y : 0);
    }
    xs.push(x);
    ys.push(y);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(
    (n) => Math.round(n * 100) / 100 || 0, // no -0
  );
}

/** Boxes of a 3×3 grid: four corner tiles, the two joined pairs, the centre. */
const gridBoxes = (tile: number, gap: number) => {
  const [a, b] = [tile + gap, 2 * (tile + gap)];
  return [
    [0, 0, tile, tile],
    [b, 0, b + tile, tile],
    [0, b, tile, b + tile],
    [b, b, b + tile, b + tile],
    [a, 0, b + tile, a + tile],
    [0, a, a + tile, b + tile],
    [a, a, a + tile, a + tile],
  ];
};

describe('brand assets', () => {
  it('original logo file is unchanged', () => {
    const original = readFileSync(ORIGINAL, 'utf8');
    expect(createHash('sha256').update(original).digest('hex')).toBe(ORIGINAL_SHA256);
  });

  it('header symbol has 10px tiles and 1px gaps on whole pixels, two pairs joined', () => {
    expect(LOGO_VIEWBOX).toBe('0 0 32 32');
    expect([...LOGO_TILE_PATHS, LOGO_CENTER_PATH].map(box)).toEqual(gridBoxes(10, 1));
  });

  for (const [file, tile] of [
    ['public/brand/logo-symbol-light.svg', '#111827'],
    ['public/brand/logo-symbol-dark.svg', '#FFFFFF'],
  ] as const) {
    it(`${file}: 4px tiles and 1px gaps in a 16px browser tab, mint centre, transparent`, () => {
      const svg = readFileSync(file, 'utf8');
      const paths = pathsOf(svg);
      expect(svg).toContain('viewBox="-1 -1 16 16"');
      expect(paths.map((p) => box(p.d))).toEqual(gridBoxes(4, 1));
      expect(paths.map((p) => p.fill)).toEqual([...Array<string>(6).fill(tile), '#05FCC0']);
      expect(svg).not.toMatch(/<rect|<metadata|<script|<image/i);
    });
  }

  it('lettering is the one of the original, to a tenth of a unit', () => {
    const numbers = (d: string) => (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const original = pathsOf(readFileSync(ORIGINAL, 'utf8')).slice(8);
    const expected = original.flatMap((p) => numbers(p.d));
    const actual = numbers(WORDMARK_PATH);
    expect(expected.length).toBeGreaterThan(500);
    expect(actual).toHaveLength(expected.length);
    expect(Math.max(...actual.map((n, i) => Math.abs(n - (expected[i] ?? NaN))))).toBeLessThan(
      0.051,
    );
  });

  it('apple-touch-icon is a 180×180 PNG', () => {
    const png = readFileSync('public/brand/apple-touch-icon.png');
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(180);
    expect(png.readUInt32BE(20)).toBe(180);
  });

  it('social cards are PNGs with the size the page metadata declares, one per category and guide', async () => {
    const guides = await getCollection('guides');
    expect(guides.length).toBeGreaterThan(0);
    const images = [
      SOCIAL_IMAGE,
      ...categories.map(categorySocialImage),
      ...guides.map((g) => guideSocialImage(g.id, g.data.title)),
    ];
    expect(new Set(images.map((i) => i.url)).size).toBe(images.length);
    for (const image of images) {
      const png = readFileSync(`public${image.url.replace(SITE_URL, '')}`);
      expect(png.subarray(1, 4).toString()).toBe('PNG');
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
      expect([image.width, image.height]).toEqual([1200, 630]);
    }
  });
});
