import { getCollection } from 'astro:content';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOGO_CENTER_PATH, LOGO_TILE_PATHS, LOGO_VIEWBOX } from '../../src/brand/logo-paths';
import { categories } from '../../src/registry/categories';
import { SITE_URL, SOCIAL_IMAGE, categorySocialImage, guideSocialImage } from '../../src/seo/site';

// The founder's first logo stays in the repository unchanged, although ADR-064 replaced its symbol.
const ORIGINAL = 'design/brand-assets/logo-original.svg';
const ORIGINAL_SHA256 = '73824f2209a99b2ad2c9fdd8ee4e73a1fbe7dea1dd168d2d419bb7610a42bff2';

const pathsOf = (svg: string) =>
  [...svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"\/>/g)].map((m) => ({
    fill: m[1] ?? '',
    d: m[2] ?? '',
  }));

/** Bounding box of a tile path, walked from its relative h, v and a commands. */
function box(d: string) {
  const [, startX, startY, rest = ''] = d.match(/^M([\d.]+) ([\d.]+)(.*)z$/) ?? [];
  let x = Number(startX);
  let y = Number(startY);
  const xs = [x];
  const ys = [y];
  for (const [, command, args = ''] of rest.matchAll(/([hva])([^hva]+)/g)) {
    const n = args.split(' ').map(Number);
    if (command === 'h') x += n[0] ?? NaN;
    else if (command === 'v') y += n[0] ?? NaN;
    else {
      x += n[5] ?? NaN;
      y += n[6] ?? NaN;
    }
    xs.push(x);
    ys.push(y);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
}

describe('brand assets', () => {
  it('original logo file is unchanged', () => {
    const original = readFileSync(ORIGINAL, 'utf8');
    expect(createHash('sha256').update(original).digest('hex')).toBe(ORIGINAL_SHA256);
  });

  it('symbol is nine equal tiles, with the green one in the middle', () => {
    expect(LOGO_VIEWBOX).toBe('0 0 24 24');
    const boxes = LOGO_TILE_PATHS.map(box);
    expect(box(LOGO_CENTER_PATH)).toEqual([9, 9, 15, 15]);
    expect(boxes).toEqual([
      [0, 0, 6, 6],
      [9, 0, 15, 6],
      [18, 0, 24, 6],
      [0, 9, 6, 15],
      [18, 9, 24, 15],
      [0, 18, 6, 24],
      [9, 18, 15, 24],
      [18, 18, 24, 24],
    ]);
  });

  it('tile edges fall on whole pixels in a browser tab (16px) and in the header (24px)', () => {
    for (const px of [16, 24, 32, 48]) {
      for (const edge of [...LOGO_TILE_PATHS, LOGO_CENTER_PATH].flatMap(box)) {
        expect(Number.isInteger((edge * px) / 24)).toBe(true);
      }
    }
  });

  for (const [file, tile, center] of [
    ['public/brand/logo-symbol-light.svg', '#111827', '#10B981'],
    ['public/brand/logo-symbol-dark.svg', '#FFFFFF', '#05FCC0'],
  ] as const) {
    it(`${file}: same geometry as the inline logo, own colours, transparent`, () => {
      const svg = readFileSync(file, 'utf8');
      const paths = pathsOf(svg);
      expect(paths.map((p) => p.d)).toEqual([...LOGO_TILE_PATHS, LOGO_CENTER_PATH]);
      expect(paths.map((p) => p.fill)).toEqual([...Array<string>(8).fill(tile), center]);
      expect(svg).toContain(`viewBox="${LOGO_VIEWBOX}"`);
      expect(svg).not.toMatch(/<rect|<metadata|<script|<image/i);
    });
  }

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
