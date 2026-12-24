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

/** Boxes of a 3×3 grid with 1px gaps: four corner tiles, the two joined pairs, the centre. */
const gridBoxes = (outer: number, middle: number) => {
  const [a, b] = [outer + 1, outer + middle + 2];
  const [aEnd, end] = [a + middle, b + outer];
  return [
    [0, 0, outer, outer],
    [b, 0, end, outer],
    [0, b, outer, end],
    [b, b, end, end],
    [a, 0, end, aEnd],
    [0, a, aEnd, end],
    [a, a, aEnd, aEnd],
  ];
};

describe('brand assets', () => {
  it('original logo file is unchanged', () => {
    const original = readFileSync(ORIGINAL, 'utf8');
    expect(createHash('sha256').update(original).digest('hex')).toBe(ORIGINAL_SHA256);
  });

  it('header symbol has 10px tiles and 1px gaps on whole pixels, two pairs joined', () => {
    expect(LOGO_VIEWBOX).toBe('0 0 32 32');
    expect([...LOGO_TILE_PATHS, LOGO_CENTER_PATH].map(box)).toEqual(gridBoxes(10, 10));
  });

  for (const [file, tile] of [
    ['public/brand/logo-symbol-light.svg', '#111827'],
    ['public/brand/logo-symbol-dark.svg', '#FFFFFF'],
  ] as const) {
    it(`${file}: nine 4px tiles with 2px gaps on a 16px grid, mint centre, transparent`, () => {
      const svg = readFileSync(file, 'utf8');
      const paths = pathsOf(svg);
      expect(svg).toContain('viewBox="0 0 16 16"');
      const grid = [0, 6, 12].flatMap((y) => [0, 6, 12].map((x) => [x, y, x + 4, y + 4]));
      const byPosition = (a: number[], b: number[]) =>
        (a[1] ?? 0) - (b[1] ?? 0) || (a[0] ?? 0) - (b[0] ?? 0);
      expect(paths.map((p) => box(p.d)).sort(byPosition)).toEqual(grid);
      expect(box(paths.at(-1)?.d ?? '')).toEqual([6, 6, 10, 10]);
      expect(paths.map((p) => p.fill)).toEqual([...Array<string>(8).fill(tile), '#05FCC0']);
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
