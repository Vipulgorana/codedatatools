/** What the PDF worker does. One request opens its files, makes new ones and ends (ADR-079). */
import { PDFDocument, type PDFFont, rgb, StandardFonts } from '@cantoo/pdf-lib';
import type { EncodeImage } from '../pdf-compress/apply';
import { shrinkImages, tidy } from '../pdf-compress/apply';
import { LADDER, LEVELS, type Level } from '../pdf-compress';
import { assemble, isSigned, openPdf, rebuild, savePdf, type PagePick } from '../pdf-document';
import type { ProtectOptions } from '../pdf-protect';
import { protect } from '../pdf-protect/apply';
import type { Box } from '../../workspace/boxes';
import { cropPages } from '../pdf-crop/apply';
import type { DrawText } from '../pdf-document/draw';
import { extractImages, type Extraction } from '../pdf-extract-images/apply';
import type { FlattenOptions } from '../pdf-flatten';
import { flatten } from '../pdf-flatten/apply';
import type { MetadataOptions, PdfDetails } from '../pdf-metadata';
import { readDetails, writeDetails } from '../pdf-metadata/apply';
import type { NumberOptions } from '../pdf-page-numbers';
import { addNumbers } from '../pdf-page-numbers/apply';
import type { PlacedItem } from '../pdf-place';
import { placeItems } from '../pdf-place/apply';
import { type PagePicture, replacePages } from '../pdf-redact/apply';
import type { SheetOptions } from '../pdf-sheet';
import { makeSheets } from '../pdf-sheet/apply';
import type { WatermarkOptions } from '../pdf-watermark';
import { addWatermark } from '../pdf-watermark/apply';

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
  | { task: 'numbers'; file: PdfFile; options: NumberOptions }
  | { task: 'watermark'; file: PdfFile; options: WatermarkOptions }
  | { task: 'flatten'; file: PdfFile; options: FlattenOptions }
  | { task: 'sheets'; file: PdfFile; options: SheetOptions }
  | { task: 'details'; file: PdfFile }
  | { task: 'metadata'; file: PdfFile; options: MetadataOptions }
  | { task: 'images'; file: PdfFile; keepSmall: boolean }
  | { task: 'crop'; file: PdfFile; box: Box; pages: number[] }
  | { task: 'place'; file: PdfFile; items: PlacedItem[] }
  | { task: 'redact'; file: PdfFile; pictures: PagePicture[] }
  | {
      task: 'sample';
      photo: Uint8Array<ArrayBuffer>;
      password?: string | undefined;
      form?: boolean;
    };

export interface PdfTaskResult {
  files: Uint8Array<ArrayBuffer>[];
  /** Facts about the source, for the text next to it. */
  info: { pages: number; isSigned: boolean; images?: number; changed?: number; comments?: number };
  details?: PdfDetails;
  /** The images are in `files`, in the same order. */
  extraction?: Omit<Extraction, 'images'> & {
    images: Omit<Extraction['images'][number], 'bytes'>[];
  };
}
export interface TaskContext {
  progress: (done: number, total: number) => void;
  encodeImage: EncodeImage;
  drawText: DrawText;
}

const open = (file: PdfFile) => openPdf(file.bytes, file.password);
const about = (document: PDFDocument) => ({
  pages: document.getPageCount(),
  isSigned: isSigned(document),
});

export async function runPdfTask(
  request: PdfTask,
  { progress, encodeImage, drawText }: TaskContext,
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
    case 'numbers': {
      const document = await open(request.file);
      const made = await rebuild(document);
      const changed = await addNumbers(made, request.options, drawText);
      return { files: [await savePdf(made)], info: { ...about(document), changed } };
    }
    case 'watermark': {
      const document = await open(request.file);
      const made = await rebuild(document);
      const changed = await addWatermark(made, request.options, drawText);
      return { files: [await savePdf(made)], info: { ...about(document), changed } };
    }
    case 'flatten': {
      const document = await open(request.file);
      const made = await rebuild(document);
      const { fields, comments } = await flatten(made, request.options);
      // The second time leaves out what the fields and comments needed.
      const files = [await savePdf(await rebuild(made))];
      return { files, info: { ...about(document), changed: fields, comments } };
    }
    case 'sheets': {
      const document = await open(request.file);
      const made = await rebuild(await makeSheets(document, request.options));
      return {
        files: [await savePdf(made)],
        info: { pages: made.getPageCount(), isSigned: isSigned(document) },
      };
    }
    case 'details': {
      const document = await open(request.file);
      return { files: [], info: about(document), details: readDetails(document) };
    }
    case 'metadata': {
      const document = await open(request.file);
      const made = await rebuild(document);
      writeDetails(made, request.options);
      const files = [await savePdf(await rebuild(made))];
      return { files, info: about(document) };
    }
    case 'images': {
      const document = await open(request.file);
      const found = await extractImages(document, request, progress);
      return {
        files: found.images.map((image) => image.bytes as Uint8Array<ArrayBuffer>),
        info: about(document),
        extraction: {
          ...found,
          images: found.images.map(({ page, width, height, extension }) => ({
            page,
            width,
            height,
            extension,
          })),
        },
      };
    }
    case 'crop': {
      const document = await open(request.file);
      const made = await rebuild(document);
      const changed = cropPages(made, request.box, request.pages);
      return { files: [await savePdf(made)], info: { ...about(document), changed } };
    }
    case 'place': {
      const document = await open(request.file);
      const made = await rebuild(document);
      const changed = await placeItems(made, request.items, drawText);
      return { files: [await savePdf(made)], info: { ...about(document), changed } };
    }
    case 'redact': {
      const document = await open(request.file);
      const info = about(document);
      // The first time decrypts, the second leaves out what the pictures replaced.
      const copy = await rebuild(document);
      const changed = await replacePages(copy, request.pictures);
      return { files: [await savePdf(await rebuild(copy))], info: { ...info, changed } };
    }
    case 'sample': {
      const made = await makeSample(request.photo, request.form);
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

/** A name, a ticked box and a marked line for Flatten PDF. */
function addForm(document: PDFDocument, font: PDFFont) {
  const [page, form] = [document.getPage(0), document.getForm()];
  const color = rgb(0.2, 0.25, 0.33);
  page.drawText('Approved by', { x: 56, y: 340, size: 13, font, color });
  const name = form.createTextField('Approved by');
  name.setText('Maria Rossi');
  name.addToPage(page, { x: 150, y: 330, width: 200, height: 28, font });
  page.drawText('Costs checked', { x: 56, y: 298, size: 13, font, color });
  const box = form.createCheckBox('Costs checked');
  box.addToPage(page, { x: 150, y: 292, width: 20, height: 20 });
  box.check();
  const { context } = document;
  const look = context.stream('/Marker gs 1 0.85 0.3 rg 0 0 1 1 re f', {
    BBox: [0, 0, 1, 1],
    Resources: { ExtGState: { Marker: { BM: 'Multiply' } } },
  });
  const [x1, y1, x2, y2] = [54, 712, 285, 730];
  page.node.addAnnot(
    context.register(
      context.obj({
        Type: 'Annot',
        Subtype: 'Highlight',
        Rect: [x1, y1, x2, y2],
        QuadPoints: [x1, y2, x2, y2, x1, y1, x2, y1],
        C: [1, 0.85, 0.3],
        F: 4,
        AP: { N: context.register(look) },
      }),
    ),
  );
}

async function makeSample(photo: Uint8Array<ArrayBuffer>, withForm = false): Promise<PDFDocument> {
  const document = await PDFDocument.create({ updateMetadata: false });
  const [text, bold, image] = [
    await document.embedFont(StandardFonts.Helvetica),
    await document.embedFont(StandardFonts.HelveticaBold),
    await document.embedJpg(photo),
  ];
  document.setTitle('Trip report');
  document.setAuthor('Maria Rossi');
  document.setCreator('Office Writer 7');
  document.setCreationDate(new Date(Date.UTC(2026, 2, 14, 9, 30)));
  for (const [i, [title, line]] of SAMPLE_PAGES.entries()) {
    const page = document.addPage([595.28, 841.89]);
    page.drawText(title, { x: 56, y: 752, size: 28, font: bold, color: rgb(0.06, 0.09, 0.16) });
    page.drawText(line, { x: 56, y: 716, size: 13, font: text, color: rgb(0.2, 0.25, 0.33) });
    if (i === 0) page.drawImage(image, { x: 56, y: 390, width: 483, height: (483 * 1000) / 1600 });
    page.drawText(`${i + 1}`, { x: 533, y: 40, size: 11, font: text });
  }
  if (withForm) addForm(document, text);
  await document.flush();
  return document;
}
