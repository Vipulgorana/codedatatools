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

// The founder's first logo stays in the repository unchanged, although ADR-065 made the squares of its symbol smaller.
const ORIGINAL = 'design/brand-assets/logo-original.svg';
const ORIGINAL_SHA256 = '73824f2209a99b2ad2c9fdd8ee4e73a1fbe7dea1dd168d2d419bb7610a42bff2';

const pathsOf = (svg: string) =>
  [...svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"\/>/g)].map((m) => ({
    fill: m[1] ?? '',
    d: m[2] ?? '',
  }));

/** Bounding box of the end points of a path with absolute commands. */
function box(d: string) {
  let [x, y] = [0, 0];
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [, command = '', args = ''] of d.matchAll(/([MLHVC])([^MLHVCZ]+)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (command === 'H') x = n.at(-1) ?? NaN;
    else if (command === 'V') y = n.at(-1) ?? NaN;
    else [x, y] = [n.at(-2) ?? NaN, n.at(-1) ?? NaN];
    xs.push(x);
    ys.push(y);
  }
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

describe('brand assets', () => {
  it('original logo file is unchanged', () => {
    const original = readFileSync(ORIGINAL, 'utf8');
    expect(createHash('sha256').update(original).digest('hex')).toBe(ORIGINAL_SHA256);
  });

  it('symbol is the original with every square at 95% of its size, in the same place', () => {
    expect(LOGO_VIEWBOX).toBe('0 0 32 32');
    // Order in the original file: left pair, bottom left, top left, right pair, bottom right, top right, centre.
    const source = pathsOf(readFileSync(ORIGINAL, 'utf8'))
      .slice(1, 8)
      .map((p) => box(p.d));
    const original = [2, 5, 1, 4, 3, 0, 6].map((i) => source[i] as ReturnType<typeof box>);
    const current = [...LOGO_TILE_PATHS, LOGO_CENTER_PATH].map(box);
    expect(current).toHaveLength(7);
    const middle = (b: ReturnType<typeof box>) => [b.left + b.width / 2, b.top + b.height / 2];
    const [originalCentre, centre] = [original[6], current[6]].map((b) => middle(b as never));
    // Distance between the top corner squares tells how many pixels one original unit is.
    const span = (all: ReturnType<typeof box>[]) =>
      (middle(all[1] as never)[0] ?? 0) - (middle(all[0] as never)[0] ?? 0);
    const unit = span(current) / span(original);
    current.forEach((b, i) => {
      const o = original[i] as ReturnType<typeof box>;
      for (const axis of [0, 1]) {
        const offset = ((middle(o)[axis] ?? 0) - (originalCentre?.[axis] ?? 0)) * unit;
        expect((middle(b)[axis] ?? 0) - (centre?.[axis] ?? 0)).toBeCloseTo(offset, 0);
      }
      const joined = i === 4 || i === 5;
      if (joined) return;
      expect(b.width / (o.width * unit)).toBeCloseTo(0.95, 2);
      expect(b.height / (o.height * unit)).toBeCloseTo(0.95, 2);
    });
    // Neighbouring squares: at least one clear pixel between them at 32px.
    const [topLeft, , , , topPair] = current;
    const gap = (topPair?.left ?? 0) - (topLeft?.left ?? 0) - (topLeft?.width ?? 0);
    expect(gap).toBeGreaterThan(1);
  });

  for (const [file, tile] of [
    ['public/brand/tab-icon-light.svg', '#111827'],
    ['public/brand/tab-icon-dark.svg', '#FFFFFF'],
  ] as const) {
    it(`${file}: 4px squares and 1px gaps at 16px, mint centre, transparent`, () => {
      const svg = readFileSync(file, 'utf8');
      const paths = pathsOf(svg);
      expect(svg).toContain('viewBox="0 0 32 32"');
      expect(paths.map((p) => p.fill)).toEqual([...Array<string>(6).fill(tile), '#05FCC0']);
      expect(svg).not.toMatch(/<rect|<metadata|<script|<image/i);
      // Left, top, width and height in pixels of a 16px icon, in the order of the original's parts.
      const expected = [
        [1, 1, 4, 4],
        [11, 1, 4, 4],
        [1, 11, 4, 4],
        [11, 11, 4, 4],
        [6, 1, 9, 9],
        [1, 6, 9, 9],
        [6, 6, 4, 4],
      ];
      paths.forEach((p, i) => {
        const { left, top, width, height } = box(p.d);
        [left, top, width, height].forEach((value, side) => {
          expect(Math.abs(value / 2 - (expected[i]?.[side] ?? NaN))).toBeLessThan(0.1);
        });
      });
    });
  }

  it('lettering is the one of the original, with a space before Data and Tools', () => {
    const numbers = (d: string) => (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const original = pathsOf(readFileSync(ORIGINAL, 'utf8')).slice(8);
    const actual = WORDMARK_PATH.split(/(?=M)/);
    const expected = original.flatMap((p) => p.d.split(/(?=M)/));
    expect(actual).toHaveLength(expected.length);
    // Each shape is the original one, moved right by nothing, one space or two.
    const moves = expected.map((d, i) => {
      const [from, to] = [numbers(d), numbers(actual[i] ?? '')];
      return Math.round((to[0] ?? NaN) - (from[0] ?? NaN));
    });
    expect([...new Set(moves)].toSorted((a, b) => a - b)).toEqual([0, 26, 52]);
  });

  it('apple-touch-icon is a 180×180 PNG', () => {
    const png = readFileSync('public/brand/apple-touch-icon.png');
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(180);
    expect(png.readUInt32BE(20)).toBe(180);
  });

  it('search engines get a square PNG and a favicon.ico (ADR-088)', () => {
    const sizeOf = (png: Buffer) => {
      expect(png.subarray(1, 4).toString()).toBe('PNG');
      return [png.readUInt32BE(16), png.readUInt32BE(20)];
    };
    expect(sizeOf(readFileSync('public/brand/search-icon.png'))).toEqual([192, 192]);
    const ico = readFileSync('public/favicon.ico');
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([0, 1, 3]);
    [16, 32, 48].forEach((size, i) => {
      const at = 6 + 16 * i;
      expect([ico[at], ico[at + 1]]).toEqual([size, size]);
      const [length, offset] = [ico.readUInt32LE(at + 8), ico.readUInt32LE(at + 12)];
      expect(sizeOf(ico.subarray(offset, offset + length))).toEqual([size, size]);
    });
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
