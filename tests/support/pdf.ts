/** Test files made with pdf-lib, and a second reader (PDF.js) that checks what the engines wrote. */
import {
  concatTransformationMatrix,
  drawObject,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  popGraphicsState,
  pushGraphicsState,
  StandardFonts,
} from '@cantoo/pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

/**
 * Every page says "<label> page <number>". The first page links to each other page, each page has a
 * bookmark and a text field `<field>-<number>` with the page's text as its value.
 */
export async function makePdf(label: string, pages: number, field = label): Promise<Uint8Array> {
  const document = await PDFDocument.create({ updateMetadata: false });
  document.setTitle(`${label} title`);
  const font = await document.embedFont(StandardFonts.Helvetica);
  const form = document.getForm();
  for (let i = 1; i <= pages; i++) {
    const page = document.addPage([300, 400]);
    page.drawText(`${label} page ${i}`, { x: 20, y: 350, size: 16, font });
    const input = form.createTextField(`${field}-${i}`);
    input.setText(`${label} value ${i}`);
    input.addToPage(page, { x: 20, y: 20, width: 200, height: 20, font });
  }
  await document.flush();
  const { context } = document;
  const refs = document.getPages().map((p) => p.ref);
  const [first] = document.getPages();
  for (const [i, ref] of refs.entries())
    if (i > 0)
      first?.node.addAnnot(
        context.register(
          context.obj({
            Type: 'Annot',
            Subtype: 'Link',
            Rect: [20, 300 - i * 20, 100, 315 - i * 20],
            Dest: [ref, 'Fit'],
          }),
        ),
      );
  const root = context.nextRef();
  const items = refs.map(() => context.nextRef());
  for (const [i, ref] of items.entries()) {
    const item = context.obj({ Parent: root, Dest: [refs[i] ?? null, 'Fit'] });
    if (!(item instanceof PDFDict)) throw new Error('no dictionary');
    item.set(PDFName.of('Title'), PDFHexString.fromText(`${label} bookmark ${i + 1}`));
    if (items[i + 1]) item.set(PDFName.of('Next'), items[i + 1] as (typeof items)[number]);
    if (items[i - 1]) item.set(PDFName.of('Prev'), items[i - 1] as (typeof items)[number]);
    context.assign(ref, item);
  }
  const outline = context.obj({ Type: 'Outlines', Count: PDFNumber.of(pages) });
  if (!(outline instanceof PDFDict)) throw new Error('no dictionary');
  outline.set(PDFName.of('First'), items[0] as (typeof items)[number]);
  outline.set(PDFName.of('Last'), items.at(-1) as (typeof items)[number]);
  context.assign(root, outline);
  document.catalog.set(PDFName.of('Outlines'), root);
  return document.save({ useObjectStreams: false });
}

/** One page with a text and an image in printing colors (CMYK) that hardly compresses, 360 KB. */
export async function makePrintPdf(): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const page = document.addPage([300, 400]);
  page.drawText('For the printer', { x: 20, y: 350, size: 16 });
  let state = 7;
  const data = Uint8Array.from({ length: 300 * 300 * 4 }, () => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return state >>> 24;
  });
  const { context } = document;
  const image = context.stream(data, {
    Type: 'XObject',
    Subtype: 'Image',
    Width: 300,
    Height: 300,
    BitsPerComponent: 8,
    ColorSpace: 'DeviceCMYK',
  });
  page.node.setXObject(PDFName.of('Print'), context.register(image));
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(200, 0, 0, 200, 50, 50),
    drawObject('Print'),
    popGraphicsState(),
  );
  return document.save();
}

export interface ReadPdf {
  text: string[];
  rotation: number[];
  /** Bookmarks, indented by one space for each level, with the page they lead to. */
  bookmarks: string[];
  /** For each page: the pages that its links lead to. */
  links: number[][];
  fields: Record<string, string>;
  title: string | undefined;
  permissions: Iterable<number> | null;
}

/** Everything the tests ask about, as PDF.js sees it. Throws when a password is missing or wrong. */
export async function readPdf(bytes: Uint8Array, password?: string): Promise<ReadPdf> {
  const task = getDocument({
    data: new Uint8Array(bytes), // a copy, because the reader takes it
    ...(password === undefined ? {} : { password }),
    useSystemFonts: false,
    verbosity: 0,
  });
  try {
    const pdf = await task.promise;
    const pageOf = async (target: unknown): Promise<number> => {
      const place = typeof target === 'string' ? await pdf.getDestination(target) : target;
      if (!Array.isArray(place)) return 0;
      return (await pdf.getPageIndex(place[0] as { num: number; gen: number })) + 1;
    };
    const result: ReadPdf = {
      text: [],
      rotation: [],
      bookmarks: [],
      links: [],
      fields: {},
      title: ((await pdf.getMetadata()).info as { Title?: string }).Title,
      permissions: await pdf.getPermissions(),
    };
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      result.text.push(content.items.map((item) => ('str' in item ? item.str : '')).join(''));
      result.rotation.push(page.rotate);
      const links: number[] = [];
      for (const note of (await page.getAnnotations()) as {
        subtype: string;
        dest?: unknown;
        fieldName?: string;
        fieldValue?: string;
      }[]) {
        if (note.subtype === 'Link') links.push(await pageOf(note.dest));
        if (note.fieldName) result.fields[note.fieldName] = note.fieldValue ?? '';
      }
      result.links.push(links);
    }
    const list = async (items: Awaited<ReturnType<typeof pdf.getOutline>>, indent = '') => {
      for (const item of items ?? []) {
        result.bookmarks.push(`${indent}${item.title}: ${await pageOf(item.dest)}`);
        await list(item.items as typeof items, `${indent} `);
      }
    };
    await list(await pdf.getOutline());
    return result;
  } finally {
    await task.destroy();
  }
}

/** The bytes as text, to prove that something is not in a file (streams have to be plain). */
export const latin1 = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1');

/** Where each text stands on the page as a reader shows it, in points from its lower left corner. */
export async function readPlaces(bytes: Uint8Array) {
  const task = getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: false,
    verbosity: 0,
  });
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const view = page.getViewport({ scale: 1 });
      const { items } = await page.getTextContent();
      const texts = items.flatMap((item) => {
        if (!('str' in item) || !item.str.trim()) return [];
        const [a, b, , , e, f] = item.transform as [number, number, number, number, number, number];
        const [x, y] = view.convertToViewportPoint(e, f) as [number, number];
        const [x2, y2] = view.convertToViewportPoint(e + a, f + b) as [number, number];
        return [
          {
            text: item.str,
            x: Math.round(x),
            y: Math.round(view.height - y),
            angle: Math.round((Math.atan2(y - y2, x2 - x) * 180) / Math.PI),
          },
        ];
      });
      pages.push({ width: Math.round(view.width), height: Math.round(view.height), texts });
    }
    return pages;
  } finally {
    await task.destroy();
  }
}
