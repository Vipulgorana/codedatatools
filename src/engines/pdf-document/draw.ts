/** Adds content on top of a page that exists, in the direction in which readers show the page. */
import {
  concatTransformationMatrix,
  PDFArray,
  PDFContentStream,
  PDFDict,
  type PDFDocument,
  type PDFFont,
  type PDFImage,
  PDFName,
  PDFNumber,
  type PDFObject,
  type PDFOperator,
  type PDFPage,
  type PDFRef,
  popGraphicsState,
  pushGraphicsState,
  beginText,
  endText,
  rgb,
  setFillingRgbColor,
  setFontAndSize,
  setTextMatrix,
  showText,
  StandardFonts,
  drawObject,
  beginMarkedContent,
  endMarkedContent,
} from '@cantoo/pdf-lib';

const n = (name: string) => PDFName.of(name);

export type Rgb = readonly [number, number, number];
/** `#1d4ed8` as three numbers from 0 to 1. Black when it is no color. */
export function readRgb(hex: string): Rgb {
  const value = /^#([0-9a-f]{6})$/i.exec(hex)?.[1];
  if (!value) return [0, 0, 0];
  const part = (at: number) => Number.parseInt(value.slice(at, at + 2), 16) / 255;
  return [part(0), part(2), part(4)];
}

export interface Frame {
  /** What the reader sees, in points. */
  width: number;
  height: number;
  /** From "x to the right, y up, as seen" to the coordinates of the page. */
  matrix: [number, number, number, number, number, number];
}
/** The visible part of a page, turned the way it is shown. */
export function frameOf(page: PDFPage): Frame {
  const box = page.getCropBox();
  const [x, y] = [Math.min(box.x, box.x + box.width), Math.min(box.y, box.y + box.height)];
  const [w, h] = [Math.abs(box.width), Math.abs(box.height)];
  const turn = (((Math.round(page.getRotation().angle / 90) * 90) % 360) + 360) % 360;
  if (turn === 90) return { width: h, height: w, matrix: [0, 1, -1, 0, x + w, y] };
  if (turn === 180) return { width: w, height: h, matrix: [-1, 0, 0, -1, x + w, y + h] };
  if (turn === 270) return { width: h, height: w, matrix: [0, -1, 1, 0, x, y + h] };
  return { width: w, height: h, matrix: [1, 0, 0, 1, x, y] };
}

/** Collects what one page needs. `finish` writes it once, and nothing that other pages share changes. */
export class Ink {
  private readonly resources: PDFDict;
  private readonly operators: PDFOperator[] = [];
  readonly frame: Frame;

  constructor(
    private readonly document: PDFDocument,
    private readonly page: PDFPage,
  ) {
    this.frame = frameOf(page);
    this.resources = this.copyOf(page.node.Resources());
  }

  private copyOf(dict: PDFObject | undefined): PDFDict {
    const { context } = this.document;
    return dict instanceof PDFDict
      ? PDFDict.fromMapWithContext(new Map(dict.entries()), context)
      : PDFDict.withContext(context);
  }

  /** The name under which the page finds an object, for example a font. */
  use(kind: 'Font' | 'XObject' | 'ExtGState', object: PDFRef): string {
    const list = this.copyOf(this.resources.lookup(n(kind)));
    this.resources.set(n(kind), list);
    for (const [key, value] of list.entries()) if (value === object) return key.decodeText();
    let i = 1;
    while (list.has(n(`Added${i}`))) i += 1;
    list.set(n(`Added${i}`), object);
    return `Added${i}`;
  }

  add(...operators: PDFOperator[]): void {
    this.operators.push(...operators);
  }

  /** Screen readers skip what is marked as an artifact, such as a page number. */
  finish({ isArtifact = true } = {}): void {
    if (this.operators.length === 0) return;
    const { context } = this.document;
    const { node } = this.page;
    const stream = (operators: PDFOperator[]) =>
      context.register(PDFContentStream.of(context.obj({}) as PDFDict, operators));
    const old = node.get(n('Contents'));
    const found = context.lookup(old);
    const parts = found instanceof PDFArray ? found.asArray() : old && found ? [old] : [];
    // A state that the page left behind must not move what is added.
    const kept = parts.length
      ? [stream([pushGraphicsState()]), ...parts, stream([popGraphicsState()])]
      : [];
    node.set(
      n('Contents'),
      context.obj([
        ...kept,
        stream([
          ...(isArtifact ? [beginMarkedContent('Artifact')] : []),
          pushGraphicsState(),
          concatTransformationMatrix(...this.frame.matrix),
          ...this.operators,
          popGraphicsState(),
          ...(isArtifact ? [endMarkedContent()] : []),
        ]),
      ]),
    );
    node.set(n('Resources'), this.resources);
  }
}

/** Draws text that the built-in fonts of PDF do not have, as a transparent PNG. */
export type DrawText = (
  text: string,
  options: { size: number; color: string; bold: boolean },
) => Promise<{ png: Uint8Array; width: number; height: number; baseline: number } | null>;

export interface Label {
  /** For size 1. */
  width: number;
  /** Draws with the left end of the baseline at 0, 0 of the matrix. */
  draw: (ink: Ink, matrix: [number, number, number, number, number, number]) => void;
}
const PICTURE_SIZE = 160;

/** Text in Helvetica, or as a picture when it has other letters, for example Hindi or Japanese. */
export async function makeLabels(
  document: PDFDocument,
  { color, bold }: { color: string; bold: boolean },
  drawText: DrawText,
): Promise<(text: string) => Promise<Label>> {
  const font: PDFFont = await document.embedFont(
    bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica,
  );
  const tone = rgb(...readRgb(color));
  const canWrite = new Set(font.getCharacterSet());
  const known = new Map<string, Label>();
  return async (text) => {
    const old = known.get(text);
    if (old) return old;
    const picture = [...text].every((letter) => canWrite.has(letter.codePointAt(0) as number))
      ? null
      : await drawText(text, { size: PICTURE_SIZE, color, bold });
    const image: PDFImage | null = picture ? await document.embedPng(picture.png) : null;
    const label: Label = image
      ? {
          width: (picture?.width ?? 0) / PICTURE_SIZE,
          draw: (ink, matrix) => {
            const name = ink.use('XObject', image.ref);
            const { width = 0, height = 0, baseline = 0 } = picture ?? {};
            ink.add(
              pushGraphicsState(),
              concatTransformationMatrix(...matrix),
              concatTransformationMatrix(
                width / PICTURE_SIZE,
                0,
                0,
                height / PICTURE_SIZE,
                0,
                (baseline - height) / PICTURE_SIZE,
              ),
              drawObject(name),
              popGraphicsState(),
            );
          },
        }
      : {
          width: font.widthOfTextAtSize(text, 1),
          draw: (ink, matrix) => {
            const name = ink.use('Font', font.ref);
            ink.add(
              beginText(),
              setFillingRgbColor(tone.red, tone.green, tone.blue),
              setFontAndSize(name, 1),
              setTextMatrix(...matrix),
              showText(font.encodeText(text)),
              endText(),
            );
          },
        };
    known.set(text, label);
    return label;
  };
}

/** A graphics state that makes everything after it see-through. */
export const seeThrough = (document: PDFDocument, opacity: number): PDFRef =>
  document.context.register(
    document.context.obj({
      Type: 'ExtGState',
      ca: PDFNumber.of(opacity),
      CA: PDFNumber.of(opacity),
    }),
  );
