import { degrees, PDFDocument } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { latin1, readPlaces } from '../../../tests/support/pdf';
import { encodePng } from '../pdf-extract-images/apply';
import { placeItems } from './apply';
import { engine, inkBox, liftInk, PLACE_CODES } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const none = () => Promise.resolve(null);

/** Gray paper with a shadow and a dark line of ink. */
function photo(width: number, height: number) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const isInk = y === 10 && x >= 5 && x < 25;
      const paper = 235 - Math.round((x / width) * 20);
      data.set(isInk ? [30, 40, 90, 255] : [paper, paper, paper - 5, 255], (y * width + x) * 4);
    }
  return data;
}

describe('pdf-place', () => {
  it('keeps the ink of a photo and removes the paper', () => {
    const data = photo(40, 20);
    liftInk(data);
    const alpha = (x: number, y: number) => data[(y * 40 + x) * 4 + 3];
    expect(alpha(10, 10)).toBe(255);
    expect(alpha(0, 0)).toBe(0);
    expect(alpha(39, 19)).toBe(0);
    expect(inkBox(data, 40, 20)).toEqual({ x: 5 / 40, y: 10 / 20, width: 20 / 40, height: 1 / 20 });
  });

  it('leaves a picture alone that is see-through already, and finds no ink on empty paper', () => {
    const data = new Uint8ClampedArray([255, 255, 255, 0, 10, 10, 10, 255]);
    liftInk(data);
    expect([...data]).toEqual([255, 255, 255, 0, 10, 10, 10, 255]);
    expect(inkBox(new Uint8ClampedArray(4 * 9), 3, 3)).toBeNull();
    const full = new Uint8ClampedArray(4 * 4).fill(255);
    expect(inkBox(full, 2, 2)).toEqual({ x: 0, y: 0, width: 1, height: 1 });
  });

  it.each([0, 90, 180, 270])(
    'writes text upright at its place on a page turned by %i',
    async (turn) => {
      const document = await PDFDocument.create();
      document.addPage([300, 400]).setRotation(degrees(turn));
      const box = { x: 0.1, y: 0.5, width: 0.5, height: 0.05 };
      await placeItems(
        document,
        [{ page: 1, box, kind: 'text', text: 'Rossi', color: '#000000' }],
        none,
      );
      const [page] = await readPlaces(await document.save());
      const { width = 0, height = 0, texts = [] } = page ?? {};
      expect(texts).toMatchObject([{ text: 'Rossi', angle: 0 }]);
      expect(texts[0]?.x).toBeCloseTo(width * 0.1, -0.5);
      expect(texts[0]?.y).toBeGreaterThan(height * 0.45);
      expect(texts[0]?.y).toBeLessThan(height * 0.5);
    },
  );

  it('stores a picture once, also when it is on several pages', async () => {
    const document = await PDFDocument.create();
    for (let i = 0; i < 3; i++) document.addPage([300, 400]);
    const png = await encodePng(new Uint8Array(4 * 4).fill(200), 2, 2);
    const box = { x: 0.1, y: 0.5, width: 0.5, height: 0.05 };
    const items = [1, 2, 3].map((page) => ({ page, box, kind: 'picture' as const, png }));
    expect(await placeItems(document, items, none)).toBe(3);
    const text = latin1(await document.save({ useObjectStreams: false }));
    expect(text.match(/\/Subtype \/Image/g)).toHaveLength(2); // the colors and their mask
    await expect(placeItems(document, [], none)).rejects.toThrow(/signature/);
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('signature=1100x380 px\nwidth=60 mm').output).toBe(
      'On the page: 60 × 21 mm\nSharpness in print: 466 dpi',
    );
    expect(run('width=60').diagnostics[0]?.code).toBe(PLACE_CODES[0]);
  });
});
