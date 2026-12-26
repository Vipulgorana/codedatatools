/** Draws form fields and comments into the page, the way readers show them (ISO 32000-2, 12.5.5). */
import {
  concatTransformationMatrix,
  decodePDFRawStream,
  drawObject,
  PDFArray,
  PDFDict,
  type PDFDocument,
  type PDFField,
  PDFName,
  PDFNumber,
  type PDFObject,
  PDFOptionList,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFTextField,
  popGraphicsState,
  pushGraphicsState,
  StandardFonts,
} from '@cantoo/pdf-lib';
import { Ink } from '../pdf-document/draw';
import type { FlattenOptions } from './index';

const n = (name: string) => PDFName.of(name);
const HIDDEN = 1 << 1;
const NO_VIEW = 1 << 5;
/** Links have to stay clickable. The others are windows and sounds that a page cannot hold. */
const STAYS = new Set(['Link', 'Popup', 'Sound', 'Movie', 'Screen', 'RichMedia', '3D']);

const numbers = (value: PDFObject | undefined, length: number): number[] | null => {
  if (!(value instanceof PDFArray) || value.size() !== length) return null;
  const list = Array.from({ length }, (_, i) => {
    const item = value.lookup(i);
    return item instanceof PDFNumber ? item.asNumber() : Number.NaN;
  });
  return list.every(Number.isFinite) ? list : null;
};

type Matrix = [number, number, number, number, number, number];
/** Moves the appearance into the rectangle of its annotation. */
export function placeAppearance(box: number[], matrix: number[], rect: number[]): Matrix | null {
  const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = matrix;
  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = box;
  const corners = [
    [x1, y1],
    [x2, y1],
    [x1, y2],
    [x2, y2],
  ].map(([x = 0, y = 0]) => [a * x + c * y + e, b * x + d * y + f] as const);
  const [left, right] = [
    Math.min(...corners.map(([x]) => x)),
    Math.max(...corners.map(([x]) => x)),
  ];
  const [bottom, top] = [
    Math.min(...corners.map(([, y]) => y)),
    Math.max(...corners.map(([, y]) => y)),
  ];
  if (right - left <= 0 || top - bottom <= 0) return null;
  const [r1 = 0, r2 = 0, r3 = 0, r4 = 0] = rect;
  const sx = Math.abs(r3 - r1) / (right - left);
  const sy = Math.abs(r4 - r2) / (top - bottom);
  return [sx, 0, 0, sy, Math.min(r1, r3) - left * sx, Math.min(r2, r4) - bottom * sy];
}

/** The picture of an annotation in its present state, for example a ticked box. */
function appearanceOf(annotation: PDFDict): PDFRef | null {
  const list = annotation.lookup(n('AP'));
  if (!(list instanceof PDFDict)) return null;
  const normal = list.lookup(n('N'));
  if (normal instanceof PDFStream) {
    const ref = list.get(n('N'));
    return ref instanceof PDFRef ? ref : null;
  }
  const state = annotation.lookup(n('AS'));
  if (!(normal instanceof PDFDict) || !(state instanceof PDFName)) return null;
  const ref = normal.get(state);
  return ref instanceof PDFRef ? ref : null;
}

/** Text, pictures or curves. A frame and a background alone don't show what was typed. */
const SHOWS_SOMETHING = /(?:^|[\s)>\]])(?:Tj|TJ|'|"|Do|[cvy])(?=\s|$)/;

/** Some programs store an answer together with an empty look, and readers then show nothing. */
function isBlank(field: PDFField, widget: PDFDict): boolean {
  if (!(field instanceof PDFTextField) || field.isPassword() || !field.getText()?.trim())
    return false;
  const look = widget.context.lookup(appearanceOf(widget) ?? undefined);
  if (!(look instanceof PDFRawStream)) return false;
  try {
    return !SHOWS_SOMETHING.test(
      new TextDecoder('latin1').decode(decodePDFRawStream(look).decode()),
    );
  } catch {
    return false;
  }
}

/** Some programs store what was typed but not how it looks. Readers then draw it themselves. */
async function drawMissing(document: PDFDocument): Promise<void> {
  if (!document.catalog.has(n('AcroForm'))) return;
  const font = await document.embedFont(StandardFonts.Helvetica);
  const form = document.getForm();
  const redo = form.acroForm.dict.lookup(n('NeedAppearances'))?.toString() === 'true';
  for (const field of form.getFields()) {
    const isBare = field.acroField
      .getWidgets()
      .some((w) => !w.dict.has(n('AP')) || isBlank(field, w.dict));
    // A list that can be scrolled would start at its top again and lose the chosen line.
    if (!isBare && (!redo || field instanceof PDFOptionList)) continue;
    try {
      field.defaultUpdateAppearances(font);
    } catch {
      // For example letters that Helvetica does not have. The old look stays.
    }
  }
  // The font is written only now. A copy of the document made before that would lose it.
  await document.flush();
}

export async function flatten(document: PDFDocument, options: FlattenOptions) {
  if (options.fields) await drawMissing(document);
  const { context, catalog } = document;
  const counts = { fields: 0, comments: 0 };
  for (const page of document.getPages()) {
    const annotations = page.node.lookup(n('Annots'));
    if (!(annotations instanceof PDFArray)) continue;
    const ink = new Ink(document, page);
    // Rectangles are in the coordinates of the page, not of the turned view.
    ink.frame.matrix = [1, 0, 0, 1, 0, 0];
    const rest: PDFObject[] = [];
    for (const item of annotations.asArray()) {
      const annotation = context.lookup(item);
      if (!(annotation instanceof PDFDict)) continue;
      const kind = annotation.lookup(n('Subtype'))?.toString().slice(1) ?? '';
      const isField = kind === 'Widget';
      if (STAYS.has(kind) || !(isField ? options.fields : options.comments)) {
        // The window of a comment goes with its comment.
        if (kind !== 'Popup' || !options.comments) rest.push(item);
        continue;
      }
      counts[isField ? 'fields' : 'comments'] += 1;
      const flags = annotation.lookup(n('F'));
      if (flags instanceof PDFNumber && flags.asNumber() & (HIDDEN | NO_VIEW)) continue;
      const ref = appearanceOf(annotation);
      const rect = numbers(annotation.lookup(n('Rect')), 4);
      const stream = context.lookup(ref ?? undefined);
      if (!ref || !rect || !(stream instanceof PDFStream)) continue;
      const box = numbers(stream.dict.lookup(n('BBox')), 4);
      const place =
        box &&
        placeAppearance(
          box,
          numbers(stream.dict.lookup(n('Matrix')), 6) ?? [1, 0, 0, 1, 0, 0],
          rect,
        );
      if (!place) continue;
      if (stream instanceof PDFRawStream) {
        stream.dict.set(n('Type'), n('XObject'));
        stream.dict.set(n('Subtype'), n('Form'));
      }
      ink.add(
        pushGraphicsState(),
        concatTransformationMatrix(...place),
        drawObject(ink.use('XObject', ref)),
        popGraphicsState(),
      );
    }
    ink.finish({ isArtifact: false });
    if (rest.length > 0) page.node.set(n('Annots'), context.obj(rest));
    else page.node.delete(n('Annots'));
  }
  if (options.fields) catalog.delete(n('AcroForm'));
  return counts;
}
