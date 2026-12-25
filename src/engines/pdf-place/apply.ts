import {
  concatTransformationMatrix,
  drawObject,
  type PDFDocument,
  popGraphicsState,
  pushGraphicsState,
} from '@cantoo/pdf-lib';
import { PdfProblem } from '../pdf-document';
import { Ink, makeLabels, type DrawText } from '../pdf-document/draw';
import { BASELINE, LETTER_SIZE, type PlacedItem } from './index';

export async function placeItems(
  document: PDFDocument,
  items: readonly PlacedItem[],
  drawText: DrawText,
): Promise<number> {
  if (items.length === 0)
    throw new PdfProblem('PDF_TASK', 'Put a signature or a text on a page first.');
  const pictures = new Map<Uint8Array, Awaited<ReturnType<PDFDocument['embedPng']>>>();
  for (const number of new Set(items.map((item) => item.page))) {
    const ink = new Ink(document, document.getPage(number - 1));
    const { width, height } = ink.frame;
    for (const item of items) {
      if (item.page !== number) continue;
      const { box } = item;
      const bottom = (1 - box.y - box.height) * height;
      if (item.kind === 'text') {
        const label = await (
          await makeLabels(document, { color: item.color, bold: false }, drawText)
        )(item.text);
        // As large as the box allows, so a reader with wider letters never cuts the text.
        const size = Math.min(
          box.height * height * LETTER_SIZE,
          (box.width * width) / Math.max(label.width, 0.01),
        );
        label.draw(ink, [
          ...([size, 0, 0, size] as const),
          box.x * width,
          bottom + box.height * height * (1 - BASELINE),
        ]);
        continue;
      }
      const image = pictures.get(item.png) ?? (await document.embedPng(item.png));
      pictures.set(item.png, image);
      ink.add(
        pushGraphicsState(),
        concatTransformationMatrix(
          ...([box.width * width, 0, 0, box.height * height] as const),
          ...([box.x * width, bottom] as const),
        ),
        drawObject(ink.use('XObject', image.ref)),
        popGraphicsState(),
      );
    }
    ink.finish({ isArtifact: false });
  }
  return items.length;
}
