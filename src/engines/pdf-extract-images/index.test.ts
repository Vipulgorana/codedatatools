import { PDFDocument } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { encodePng, extractImages } from './apply';
import { engine, EXTRACT_CODES, nameImages } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const pixels = (width: number, height: number, alpha = 255) =>
  Uint8Array.from({ length: width * height * 4 }, (_, i) => (i % 4 === 3 ? alpha : (i * 7) % 256));

/** The same photo on two pages, and a small one. */
async function album() {
  const document = await PDFDocument.create();
  const big = await document.embedPng(await encodePng(pixels(60, 50), 60, 50));
  const bullet = await document.embedPng(await encodePng(pixels(8, 8), 8, 8));
  document.addPage([300, 400]);
  document.addPage([300, 400]).drawImage(big);
  document.addPage([300, 400]).drawImage(big);
  document.getPage(2).drawImage(bullet);
  return PDFDocument.load(await document.save());
}

describe('pdf-extract-images', () => {
  it('writes PNG files that hold the same pixels', async () => {
    for (const alpha of [255, 90]) {
      const data = pixels(5, 3, alpha);
      const png = await encodePng(data, 5, 3);
      expect([...png.subarray(1, 4)]).toEqual([80, 78, 71]);
      expect(png[25]).toBe(alpha === 255 ? 2 : 6);
      const document = await PDFDocument.create();
      const image = await document.embedPng(png);
      expect([image.width, image.height]).toEqual([5, 3]);
    }
  });

  it('finds each image once, with the first page on which it is used', async () => {
    const { images } = await extractImages(await album(), { keepSmall: true });
    expect(images.map(({ page, width, height }) => [page, width, height])).toEqual([
      [2, 60, 50],
      [3, 8, 8],
    ]);
    const { images: large } = await extractImages(await album(), { keepSmall: false });
    expect(large).toHaveLength(1);
  });

  it('names images by page', () => {
    const image = { width: 1, height: 1, extension: 'jpg' };
    expect(
      nameImages(
        'scan',
        [
          { ...image, page: 3 },
          { ...image, page: 3 },
          { ...image, page: 11 },
        ],
        11,
      ),
    ).toEqual(['scan-page-03-image-1.jpg', 'scan-page-03-image-2.jpg', 'scan-page-11-image-1.jpg']);
  });

  it('answers for the example of the page and documents every code', () => {
    expect(run('images=640x200 12x12').output).toBe(
      'Page 1: 640 × 200 px\nLeft out: 1 small image',
    );
    expect(run('images=12x12\nsmall=keep').ok).toBe(true);
    expect(run('images=12x12').diagnostics[0]?.code).toBe(EXTRACT_CODES[0]);
  });
});
