import {
  concatTransformationMatrix,
  decodePDFRawStream,
  drawObject,
  PDFArray,
  PDFDict,
  type PDFDocument,
  PDFName,
  type PDFObject,
  type PDFOperator,
  type PDFPage,
  PDFRawStream,
  type PDFRef,
  PDFStream,
  PDFContentStream,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  setLineWidth,
  setStrokingGrayscaleColor,
  stroke,
} from '@cantoo/pdf-lib';
import { rebuild } from '../pdf-document';
import { frameOf } from '../pdf-document/draw';
import { flatten } from '../pdf-flatten/apply';
import { layoutSheet, planSheets, type SheetOptions } from './index';

const n = (name: string) => PDFName.of(name);

function contentsOf(page: PDFPage): Uint8Array {
  const { context } = page.doc;
  const found = context.lookup(page.node.get(n('Contents')));
  const parts = found instanceof PDFArray ? found.asArray().map((p) => context.lookup(p)) : [found];
  const bytes = parts.flatMap((part) => {
    if (part instanceof PDFRawStream)
      return part.getContents().length ? [decodePDFRawStream(part).decode()] : [];
    if (part instanceof PDFContentStream) return [part.getUnencodedContents()];
    return part instanceof PDFStream ? [part.getContents()] : [];
  });
  const out = new Uint8Array(bytes.reduce((sum, b) => sum + b.length + 1, 0));
  let at = 0;
  for (const part of bytes) {
    out.set(part, at);
    at += part.length + 1;
    out[at - 1] = 10; // Two parts must not run into one word.
  }
  return out;
}

/** The page as one drawing that can be placed anywhere. */
function asDrawing(page: PDFPage): { ref: PDFRef; width: number; height: number } {
  const { context } = page.doc;
  const { width, height, matrix } = frameOf(page);
  const [a, b, c, d, e, f] = matrix;
  const box = page.getCropBox();
  const entries: Record<string, PDFObject> = {
    Type: n('XObject'),
    Subtype: n('Form'),
    BBox: context.obj([box.x, box.y, box.x + box.width, box.y + box.height]),
    // Back from the page to how it is seen: the opposite of the frame.
    Matrix: context.obj([a, c, b, d, -(a * e + b * f), -(c * e + d * f)]),
    Resources: page.node.Resources() ?? PDFDict.withContext(context),
  };
  const group = page.node.get(n('Group'));
  if (group) entries['Group'] = group;
  const stream = context.flateStream(contentsOf(page));
  for (const [key, value] of Object.entries(entries)) stream.dict.set(n(key), value);
  return { ref: context.register(stream), width, height };
}

export async function makeSheets(source: PDFDocument, options: SheetOptions): Promise<PDFDocument> {
  const document = await rebuild(source);
  // Fields and comments cannot follow a page into a drawing, so they become part of it.
  await flatten(document, { fields: true, comments: true });
  const { context, catalog } = document;
  const drawings = document.getPages().map(asDrawing);
  const [first] = drawings;
  const layout = layoutSheet(options, first ?? { width: 1, height: 1 });

  for (const pages of planSheets(drawings.length, options.kind)) {
    const objects = PDFDict.withContext(context);
    const operators: PDFOperator[] = [];
    pages.forEach((page, i) => {
      const drawing = drawings[page - 1];
      const cell = layout.cells[i];
      if (!drawing || !cell) return;
      const scale = Math.min(cell.width / drawing.width, cell.height / drawing.height);
      const [w, h] = [drawing.width * scale, drawing.height * scale];
      const [x, y] = [cell.x + (cell.width - w) / 2, cell.y + (cell.height - h) / 2];
      objects.set(n(`Page${page}`), drawing.ref);
      operators.push(
        pushGraphicsState(),
        concatTransformationMatrix(scale, 0, 0, scale, x, y),
        drawObject(`Page${page}`),
        popGraphicsState(),
      );
      if (options.border)
        operators.push(
          pushGraphicsState(),
          setLineWidth(0.5),
          setStrokingGrayscaleColor(0.6),
          rectangle(x, y, w, h),
          stroke(),
          popGraphicsState(),
        );
    });
    const contents = PDFContentStream.of(PDFDict.withContext(context), operators);
    const { node } = document.addPage([layout.width, layout.height]);
    const resources = PDFDict.withContext(context);
    resources.set(n('XObject'), objects);
    node.set(n('Resources'), resources);
    node.set(n('Contents'), context.register(contents));
  }
  for (let i = 0; i < drawings.length; i++) document.removePage(0);
  // These speak of the old pages.
  for (const key of [
    ...['Outlines', 'Dests', 'PageLabels', 'StructTreeRoot', 'MarkInfo', 'OpenAction', 'Threads'],
    ...['AcroForm', 'PageMode', 'PageLayout', 'Metadata', 'OutputIntents'],
  ])
    catalog.delete(n(key));
  return document;
}
