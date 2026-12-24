/** What the PDF worker does. One request opens its files, makes new ones and ends (ADR-079). */
import { PDFDocument, rgb, StandardFonts } from '@cantoo/pdf-lib';
import type { EncodeImage } from '../pdf-compress/apply';
import { shrinkImages, tidy } from '../pdf-compress/apply';
import { LADDER, LEVELS, type Level } from '../pdf-compress';
import { assemble, isSigned, openPdf, rebuild, savePdf, type PagePick } from '../pdf-document';
import type { ProtectOptions } from '../pdf-protect';
import { protect } from '../pdf-protect/apply';

export interface PdfFile {
  bytes: Uint8Array<ArrayBuffer>;
  password?: string | undefined;
}
export type PdfTask =
  | { task: 'inspect'; file: PdfFile }
  | { task: 'assemble'; files: PdfFile[]; picks: PagePick[]; bookmarkNames?: string[] }
  | { task: 'split'; file: PdfFile; parts: number[][] }
  | { task: 'protect'; file: PdfFile; options: ProtectOptions }
  | { task: 'unlock'; file: PdfFile }
  | { task: 'compress'; file: PdfFile; level: Level; maxBytes: number }
  | { task: 'sample'; photo: Uint8Array<ArrayBuffer>; password?: string | undefined };

export interface PdfTaskResult {
  files: Uint8Array<ArrayBuffer>[];
  /** Facts about the source, for the text next to it. */
  info: { pages: number; isSigned: boolean; images?: number; changed?: number };
}
export interface TaskContext {
  progress: (done: number, total: number) => void;
  encodeImage: EncodeImage;
}

const open = (file: PdfFile) => openPdf(file.bytes, file.password);
const about = (document: PDFDocument) => ({
  pages: document.getPageCount(),
  isSigned: isSigned(document),
});

export async function runPdfTask(
  request: PdfTask,
  { progress, encodeImage }: TaskContext,
): Promise<PdfTaskResult> {
  switch (request.task) {
    case 'inspect':
      return { files: [], info: about(await open(request.file)) };
    case 'assemble': {
      const documents = [];
      for (const file of request.files) documents.push(await open(file));
      const made = await assemble(documents, request.picks, {
        ...(request.bookmarkNames ? { bookmarkNames: request.bookmarkNames } : {}),
      });
      const signed = documents.some(isSigned);
      return {
        files: [await savePdf(made)],
        info: { pages: made.getPageCount(), isSigned: signed },
      };
    }
    case 'split': {
      const document = await open(request.file);
      const files = [];
      for (const [i, pages] of request.parts.entries()) {
        progress(i, request.parts.length);
        const picks = pages.map((page) => ({ source: 0, page: page - 1 }));
        files.push(await savePdf(await assemble([document], picks, { attachments: false })));
      }
      return { files, info: about(document) };
    }
    case 'protect': {
      const document = await open(request.file);
      const made = await rebuild(document);
      protect(made, request.options);
      return { files: [await savePdf(made)], info: about(document) };
    }
    case 'unlock': {
      const document = await open(request.file);
      return { files: [await savePdf(await rebuild(document))], info: about(document) };
    }
    case 'compress': {
      const document = await open(request.file);
      const steps = request.maxBytes ? LADDER : [LEVELS[request.level]];
      let best: Uint8Array<ArrayBuffer> | null = null;
      let counts = { images: 0, changed: 0 };
      for (const step of steps) {
        const made = await rebuild(document);
        const now = await shrinkImages(made, step, encodeImage, progress);
        await tidy(made);
        const bytes = await savePdf(await rebuild(made));
        if (best && bytes.length >= best.length && !counts.changed) break;
        if (!best || bytes.length < best.length) [best, counts] = [bytes, now];
        if (bytes.length <= request.maxBytes || now.images === 0) break;
      }
      return { files: best ? [best] : [], info: { ...about(document), ...counts } };
    }
    case 'sample': {
      const made = await makeSample(request.photo);
      if (request.password)
        protect(made, {
          password: request.password,
          cipher: 'AES-256',
          allowPrinting: true,
          allowCopying: true,
          allowChanges: true,
        });
      return { files: [await savePdf(made)], info: about(made) };
    }
  }
}

const SAMPLE_PAGES = [
  ['Trip report', 'Three days in the hills above the coast, with the route and the costs.'],
  ['Day one', 'Up to the ridge before sunrise, then down to the harbour for lunch.'],
  ['Route', 'Day 1: 14 km. Day 2: 21 km. Day 3: 9 km and the train back.'],
  ['Costs', 'Rooms 164.00, food 71.50, train 38.20. Total 273.70.'],
  ['Next time', 'Bring a second pair of shoes and book the last train early.'],
] as const;

async function makeSample(photo: Uint8Array<ArrayBuffer>): Promise<PDFDocument> {
  const document = await PDFDocument.create({ updateMetadata: false });
  const [text, bold, image] = [
    await document.embedFont(StandardFonts.Helvetica),
    await document.embedFont(StandardFonts.HelveticaBold),
    await document.embedJpg(photo),
  ];
  document.setTitle('Trip report');
  for (const [i, [title, line]] of SAMPLE_PAGES.entries()) {
    const page = document.addPage([595.28, 841.89]);
    page.drawText(title, { x: 56, y: 752, size: 28, font: bold, color: rgb(0.06, 0.09, 0.16) });
    page.drawText(line, { x: 56, y: 716, size: 13, font: text, color: rgb(0.2, 0.25, 0.33) });
    if (i === 0) page.drawImage(image, { x: 56, y: 390, width: 483, height: (483 * 1000) / 1600 });
    page.drawText(`${i + 1}`, { x: 533, y: 40, size: 11, font: text });
  }
  await document.flush();
  return document;
}
