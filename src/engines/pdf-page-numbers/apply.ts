import type { PDFDocument } from '@cantoo/pdf-lib';
import { PdfProblem } from '../pdf-document';
import { Ink, makeLabels, type DrawText } from '../pdf-document/draw';
import { placeNumber, planNumbers, type NumberOptions } from './index';

export async function addNumbers(
  document: PDFDocument,
  options: NumberOptions,
  drawText: DrawText,
): Promise<number> {
  const plan = planNumbers(document.getPageCount(), options);
  if (!plan.ok) throw new PdfProblem('PDF_TASK', plan.message);
  const label = await makeLabels(document, { color: options.color, bold: false }, drawText);
  for (const [page, text] of plan.labels) {
    const ink = new Ink(document, document.getPage(page - 1));
    const { width, draw } = await label(text);
    const { size, position } = options;
    const { x, y } = placeNumber(position, page, ink.frame, width * size, size);
    draw(ink, [size, 0, 0, size, x, y]);
    ink.finish();
  }
  return plan.labels.size;
}
