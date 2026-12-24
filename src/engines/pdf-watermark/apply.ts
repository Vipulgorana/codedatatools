import { type PDFDocument, setGraphicsState } from '@cantoo/pdf-lib';
import { PdfProblem } from '../pdf-document';
import { Ink, makeLabels, seeThrough, type DrawText } from '../pdf-document/draw';
import { parsePages } from '../pdf-shared';
import { placeWatermark, watermarkProblem, type WatermarkOptions } from './index';

export async function addWatermark(
  document: PDFDocument,
  options: WatermarkOptions,
  drawText: DrawText,
): Promise<number> {
  const count = document.getPageCount();
  const problem = watermarkProblem(options.text, options.pages, count);
  if (problem) throw new PdfProblem('PDF_TASK', problem.message);
  const list = parsePages(options.pages, count);
  const pages = new Set(list.ok ? list.pages : []);
  const makeLabel = await makeLabels(document, { color: options.color, bold: true }, drawText);
  const label = await makeLabel(options.text.trim());
  const state = seeThrough(document, options.opacity / 100);
  for (const page of pages) {
    const ink = new Ink(document, document.getPage(page - 1));
    ink.add(setGraphicsState(ink.use('ExtGState', state)));
    for (const matrix of placeWatermark(options, ink.frame, label.width).matrices)
      label.draw(ink, matrix);
    ink.finish();
  }
  return pages.size;
}
