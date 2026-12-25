import { type PDFDocument, PDFName } from '@cantoo/pdf-lib';
import type { Box } from '../../workspace/boxes';
import { type Frame, frameOf } from '../pdf-document/draw';

/** From shares of the page as seen to the coordinates of the page. */
export function toPage(box: Box, { width, height, matrix }: Frame) {
  const [a, b, c, d, e, f] = matrix;
  const point = (x: number, y: number) => [a * x + c * y + e, b * x + d * y + f] as const;
  const [x1, y1] = point(box.x * width, (1 - box.y - box.height) * height);
  const [x2, y2] = point((box.x + box.width) * width, (1 - box.y) * height);
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  };
}

/** Sets the visible part. The rest stays in the file, as in every PDF program. */
export function cropPages(document: PDFDocument, box: Box, pages: readonly number[]): number {
  for (const number of pages) {
    const page = document.getPage(number - 1);
    const { x, y, width, height } = toPage(box, frameOf(page));
    page.setCropBox(x, y, width, height);
    // These may not be larger than what is visible, and readers follow the crop box.
    for (const name of ['TrimBox', 'BleedBox', 'ArtBox']) page.node.delete(PDFName.of(name));
  }
  return pages.length;
}
