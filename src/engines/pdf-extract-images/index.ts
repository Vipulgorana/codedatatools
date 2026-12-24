/** The images inside a PDF, in their own size. `apply.ts` reads them. */
import type { Engine } from '../../workspace/contracts';
import { answer, pdfProblem, plural, readSettings } from '../pdf-shared';

export const EXTRACT_CODES = ['PDF_NO_IMAGES'] as const;

/** Lines, bullets and shadows are often stored as tiny images. */
export const SMALL_SIDE = 48;

export interface FoundImage {
  /** The first page on which it is used, counted from 1. */
  page: number;
  width: number;
  height: number;
}
export const isSmall = ({ width, height }: Pick<FoundImage, 'width' | 'height'>) =>
  Math.min(width, height) < SMALL_SIDE;

/** `report-page-03-image-1.jpg`, counted on each page. */
export function nameImages(
  base: string,
  images: readonly (FoundImage & { extension: string })[],
  pageCount: number,
): string[] {
  const width = String(pageCount).length;
  const counts = new Map<number, number>();
  return images.map(({ page, extension }) => {
    const count = (counts.get(page) ?? 0) + 1;
    counts.set(page, count);
    return `${base}-page-${String(page).padStart(width, '0')}-image-${count}.${extension}`;
  });
}

/** `images=4032x3024 1200x800 12x12` and `small=keep`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const all = (o['images'] ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((size, i) => {
      const [width = 0, height = 0] = size.split('x').map(Number);
      return { page: i + 1, width, height };
    });
  const kept = all.filter((image) => o['small'] === 'keep' || !isSmall(image));
  if (kept.length === 0) return pdfProblem('PDF_NO_IMAGES', 'There are no images in this PDF.');
  return answer(
    ...kept.map((image) => `Page ${image.page}: ${image.width} × ${image.height} px`),
    `Left out: ${plural(all.length - kept.length, 'small image')}`,
  );
};
