import { getCollection } from 'astro:content';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOGO_CENTER_PATH, LOGO_TILE_PATHS, LOGO_VIEWBOX } from '../../src/brand/logo-paths';
import { categories } from '../../src/registry/categories';
import { SITE_URL, SOCIAL_IMAGE, categorySocialImage, guideSocialImage } from '../../src/seo/site';

/**
 * Independent verification of generated brand assets against the untouched original
 * (does not reuse scripts/build-brand-assets.mjs logic).
 */
const ORIGINAL = 'design/brand-assets/logo-original.svg';
// Recorded 2026-12-15 (Prompt 04). Update only with founder approval, then regenerate variants.
const ORIGINAL_SHA256 = '73824f2209a99b2ad2c9fdd8ee4e73a1fbe7dea1dd168d2d419bb7610a42bff2';
const TILE = '#111827';
const MINT = '#05FCC0';
const WHITE = '#FFFFFF';
const VIEWBOX = '-4.5 222.3 324 324';

type Path = { fill: string; d: string };
const pathsOf = (svg: string): Path[] =>
  [...svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"\/>/g)].map((m) => ({
    fill: m[1] ?? '',
    d: m[2] ?? '',
  }));

const original = readFileSync(ORIGINAL, 'utf8');
// Original layout: [0] white background, [1..7] symbol (6 tiles + mint centre), [8..] wordmark.
const symbol = pathsOf(original).slice(1, 8);

describe('brand assets', () => {
  it('original logo file is unchanged', () => {
    expect(createHash('sha256').update(original).digest('hex')).toBe(ORIGINAL_SHA256);
  });

  it('original symbol is six #111827 modules plus one mint centre', () => {
    expect(symbol.map((p) => p.fill)).toEqual([TILE, TILE, TILE, TILE, TILE, TILE, MINT]);
  });

  it('symbol geometry fits inside the production viewBox', () => {
    const nums = symbol.flatMap((p) => (p.d.match(/-?\d*\.?\d+/g) ?? []).map(Number));
    const xs = nums.filter((_, i) => i % 2 === 0);
    const ys = nums.filter((_, i) => i % 2 === 1);
    const [vx = 0, vy = 0, vw = 0, vh = 0] = VIEWBOX.split(' ').map(Number);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(vx);
    expect(Math.max(...xs)).toBeLessThanOrEqual(vx + vw);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(vy);
    expect(Math.max(...ys)).toBeLessThanOrEqual(vy + vh);
  });

  for (const [file, tile] of [
    ['public/brand/logo-symbol-light.svg', TILE],
    ['public/brand/logo-symbol-dark.svg', WHITE],
  ] as const) {
    it(`${file}: identical geometry, only tile fill changed, mint preserved`, () => {
      const svg = readFileSync(file, 'utf8');
      const paths = pathsOf(svg);
      expect(paths.map((p) => p.d)).toEqual(symbol.map((p) => p.d));
      expect(paths.map((p) => p.fill)).toEqual([tile, tile, tile, tile, tile, tile, MINT]);
      expect(svg).toContain(`viewBox="${VIEWBOX}"`);
      // Transparent and clean: no background, metadata, scripts or raster content.
      expect(svg).not.toMatch(/fill="white"|<rect|<metadata|c2pa|<script|<image/i);
    });
  }

  it('inline BrandLogo paths match the original verbatim', () => {
    expect(LOGO_VIEWBOX).toBe(VIEWBOX);
    expect([...LOGO_TILE_PATHS, LOGO_CENTER_PATH]).toEqual(symbol.map((p) => p.d));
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
