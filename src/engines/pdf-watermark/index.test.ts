import { degrees, PDFDocument } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { latin1, readPdf, readPlaces } from '../../../tests/support/pdf';
import { encodePng } from '../pdf-extract-images/apply';
import { addWatermark } from './apply';
import { engine, LAYOUTS, placeWatermark, SIZES, WATERMARK_CODES } from './index';
import type { WatermarkLayout, WatermarkOptions, WatermarkSize } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const OPTIONS: WatermarkOptions = {
  text: ' DRAFT ',
  layout: 'middle',
  size: 'medium',
  opacity: 25,
  color: '#ff0000',
  pages: '',
};
const noPicture = () => Promise.resolve(null);
const blank = async (turns: number[]) => {
  const document = await PDFDocument.create();
  for (const turn of turns) document.addPage([300, 400]).setRotation(degrees(turn));
  return document;
};

describe('pdf-watermark', () => {
  it('never makes a text wider or higher than the page', () => {
    for (const layout of ['diagonal', 'middle'] as WatermarkLayout[])
      for (const size of Object.keys(SIZES) as WatermarkSize[])
        for (const [width, height] of [
          [595, 842],
          [842, 595],
          [200, 2000],
        ] as const)
          for (const textWidth of [0.5, 3.4, 60]) {
            const { fontSize, matrices } = placeWatermark(
              { layout, size },
              { width, height },
              textWidth,
            );
            const [a, b, , , x, y] = matrices[0] as (typeof matrices)[number];
            const ends = [x, y, width - (x + a * textWidth), height - (y + b * textWidth)];
            expect(Math.min(...ends), `${layout} ${size} ${width} ${textWidth}`).toBeGreaterThan(
              -1,
            );
            expect(fontSize).toBeLessThanOrEqual(Math.min(width, height) * 0.3);
          }
  });

  it.each([0, 90, 180, 270])('reads from left to right on a page turned by %i', async (turn) => {
    const document = await blank([turn]);
    await addWatermark(document, OPTIONS, noPicture);
    const [page] = await readPlaces(await document.save());
    expect(page?.texts).toHaveLength(1);
    const [text] = page?.texts ?? [];
    expect(text).toMatchObject({ text: 'DRAFT', angle: 0 });
    // The rest of the line is the same on both sides.
    expect((text?.x ?? 0) / (page?.width ?? 1)).toBeCloseTo(0.175, 1);
  });

  it('is see-through, covers only the chosen pages and repeats when asked to', async () => {
    const document = await blank([0, 0, 0]);
    expect(await addWatermark(document, { ...OPTIONS, pages: '2' }, noPicture)).toBe(1);
    const bytes = await document.save({ useObjectStreams: false });
    expect((await readPdf(bytes)).text).toEqual(['', 'DRAFT', '']);
    expect(latin1(bytes)).toMatch(/\/ca 0\.25/);
    const tiles = await blank([0]);
    await addWatermark(tiles, { ...OPTIONS, layout: 'tiles' }, noPicture);
    const [text = ''] = (await readPdf(await tiles.save())).text;
    expect(text.split('DRAFT').length).toBeGreaterThan(8);
  });

  it('uses a picture for letters that the font does not have', async () => {
    const document = await blank([0]);
    const png = await encodePng(new Uint8Array(4 * 4), 2, 2);
    const drawn: string[] = [];
    await addWatermark(document, { ...OPTIONS, text: 'गोपनीय' }, (text) => {
      drawn.push(text);
      return Promise.resolve({ png, width: 2, height: 2, baseline: 1 });
    });
    expect(drawn).toEqual(['गोपनीय']);
    expect(latin1(await document.save({ useObjectStreams: false }))).toContain('/Subtype /Image');
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('text=DRAFT\npage=210x297 mm\ncount=12').output).toMatch(
      /^Text size: about \d+ pt\nOn each page: 1 time\nPages: 12 of 12$/,
    );
    for (const layout of Object.keys(LAYOUTS))
      expect(run(`text=A\nlayout=${layout}`).ok).toBe(true);
    const codes = ['text= ', 'text=A\ncount=2\npages=3'].map((i) => run(i).diagnostics[0]?.code);
    expect(codes).toEqual([...WATERMARK_CODES]);
  });
});
