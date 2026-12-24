/** Puts pictures in place of whole pages, so that nothing under a black box is left in the file. */
import {
  concatTransformationMatrix,
  drawObject,
  PDFArray,
  PDFContentStream,
  PDFDict,
  type PDFDocument,
  PDFName,
  PDFRef,
  popGraphicsState,
  pushGraphicsState,
} from '@cantoo/pdf-lib';
import { PdfProblem } from '../pdf-document';
import { frameOf } from '../pdf-document/draw';

const n = (name: string) => PDFName.of(name);

export interface PagePicture {
  /** Counted from 1. */
  page: number;
  jpeg: Uint8Array;
}

/** Fields whose boxes are all gone still hold what was typed into them. */
function pruneFields(document: PDFDocument, gone: ReadonlySet<PDFRef>): void {
  const { context, catalog } = document;
  const form = catalog.lookup(n('AcroForm'));
  if (!(form instanceof PDFDict)) return;
  const prune = (list: PDFArray, depth: number): PDFArray => {
    const kept = list.asArray().filter((item) => {
      if (item instanceof PDFRef && gone.has(item)) return false;
      const field = context.lookup(item);
      if (!(field instanceof PDFDict)) return false;
      const kids = field.lookup(n('Kids'));
      if (!(kids instanceof PDFArray) || depth > 20) return true;
      const left = prune(kids, depth + 1);
      field.set(n('Kids'), left);
      return left.size() > 0;
    });
    return context.obj(kept);
  };
  const fields = form.lookup(n('Fields'));
  if (fields instanceof PDFArray) form.set(n('Fields'), prune(fields, 0));
  form.delete(n('CO'));
  form.delete(n('XFA'));
}

/**
 * Changes a document that is rebuilt afterwards. Everything in it that could repeat a covered text
 * goes as well: details, bookmarks, attachments and the hidden outline for screen readers.
 */
export async function replacePages(
  document: PDFDocument,
  pictures: readonly PagePicture[],
): Promise<number> {
  if (pictures.length === 0) throw new PdfProblem('PDF_TASK', 'Mark something on a page first.');
  const { context, catalog } = document;
  const gone = new Set<PDFRef>();
  for (const { page: number, jpeg } of pictures) {
    const page = document.getPage(number - 1);
    const { width, height } = frameOf(page);
    const image = await document.embedJpg(jpeg);
    const { node } = page;
    const notes = node.lookup(n('Annots'));
    if (notes instanceof PDFArray)
      for (const note of notes.asArray()) if (note instanceof PDFRef) gone.add(note);
    for (const key of node.keys()) if (key !== n('Type') && key !== n('Parent')) node.delete(key);
    const contents = PDFContentStream.of(context.obj({}) as PDFDict, [
      pushGraphicsState(),
      concatTransformationMatrix(width, 0, 0, height, 0, 0),
      drawObject('Page'),
      popGraphicsState(),
    ]);
    node.set(n('MediaBox'), context.obj([0, 0, width, height]));
    // Written out, because a page can take these from the whole document.
    node.set(n('CropBox'), context.obj([0, 0, width, height]));
    node.set(n('Rotate'), context.obj(0));
    node.set(n('Resources'), context.obj({ XObject: { Page: image.ref } }));
    node.set(n('Contents'), context.register(contents));
  }
  pruneFields(document, gone);
  for (const key of [
    ...['Outlines', 'Metadata', 'Names', 'StructTreeRoot', 'MarkInfo', 'AF', 'OpenAction', 'AA'],
    ...['PageLabels', 'Threads', 'PieceInfo', 'PageMode', 'SpiderInfo', 'Collection'],
  ])
    catalog.delete(n(key));
  delete context.trailerInfo.Info;
  await document.flush();
  return pictures.length;
}
