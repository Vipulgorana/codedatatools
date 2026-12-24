/** Makes the images in a PDF smaller and stores everything else without waste. */
import {
  PDFArray,
  PDFDict,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  type PDFDocument,
  type PDFObject,
} from '@cantoo/pdf-lib';
import { deflate } from '../../workspace/deflate';
import { targetSize, type ImageStep } from './index';
import { readColorSpace, readPixels } from './pixels';

const n = (name: string) => PDFName.of(name);

/** Pixels, or a JPEG file that the browser can open. */
export type ImageSource =
  | { kind: 'jpeg'; bytes: Uint8Array }
  | { kind: 'pixels'; data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number };
/** Draws the image in the new size and gives an RGB JPEG. Null when that fails. */
export type EncodeImage = (
  source: ImageSource,
  size: { width: number; height: number },
  quality: number,
) => Promise<Uint8Array | null>;

const numberOf = (value: PDFObject | undefined) =>
  value instanceof PDFNumber ? value.asNumber() : 0;

/** The longest side of the largest page on which each image is used. */
function imageSides(document: PDFDocument): Map<PDFRef, number> {
  const sides = new Map<PDFRef, number>();
  const { context } = document;
  for (const page of document.getPages()) {
    const { width, height } = page.getSize();
    const side =
      Math.max(width, height) * numberOf(page.node.lookup(n('UserUnit')) ?? PDFNumber.of(1));
    const seen = new Set<PDFObject>();
    const visit = (resources: PDFObject | undefined) => {
      if (!(resources instanceof PDFDict) || seen.has(resources)) return;
      seen.add(resources);
      const objects = resources.lookup(n('XObject'));
      if (!(objects instanceof PDFDict)) return;
      for (const ref of objects.values()) {
        const object = context.lookup(ref);
        if (!(object instanceof PDFRawStream)) continue;
        if (object.dict.lookup(n('Subtype')) === n('Form'))
          visit(object.dict.lookup(n('Resources')));
        else if (ref instanceof PDFRef) sides.set(ref, Math.max(side, sides.get(ref) ?? 0));
      }
    };
    visit(page.node.Resources());
  }
  return sides;
}

/** The compression that the image data ends with, or null when several are stacked. */
function filterOf(dict: PDFDict): string | null {
  const filter = dict.lookup(n('Filter'));
  if (filter === undefined) return '';
  if (filter instanceof PDFName) return filter.decodeText();
  if (!(filter instanceof PDFArray)) return null;
  const names = filter.asArray().map((f) => (f instanceof PDFName ? f.decodeText() : ''));
  return names.length === 1 || !names.includes('DCTDecode') ? (names.at(-1) ?? '') : null;
}
const PIXEL_FILTERS = new Set(['', 'FlateDecode', 'LZWDecode', 'RunLengthDecode', 'ASCII85Decode']);

/** Only the picture. A rotation note or color profile in the file means nothing inside a PDF. */
export function withoutNotes(bytes: Uint8Array): Uint8Array {
  const parts = [bytes.subarray(0, 2)];
  let at = 2;
  while (at + 4 < bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1] as number;
    if (marker === 0xda) break;
    const end = at + 2 + (bytes[at + 2] as number) * 256 + (bytes[at + 3] as number);
    // APP14 stays: it says how the colors are coded.
    if (!(marker >= 0xe1 && marker <= 0xef && marker !== 0xee)) parts.push(bytes.subarray(at, end));
    at = end;
  }
  parts.push(bytes.subarray(at));
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let to = 0;
  for (const part of parts) {
    out.set(part, to);
    to += part.length;
  }
  return out;
}

/** Color components of a JPEG, from its frame header. 0 when there is none. */
export function jpegComponents(bytes: Uint8Array): number {
  let at = 2;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) return 0;
    const marker = bytes[at + 1] as number;
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return bytes[at + 9] as number;
    at += 2 + (bytes[at + 2] as number) * 256 + (bytes[at + 3] as number);
  }
  return 0;
}

export interface ImageCounts {
  images: number;
  changed: number;
}

export async function shrinkImages(
  document: PDFDocument,
  step: ImageStep,
  encode: EncodeImage,
  onProgress: (done: number, total: number) => void = () => undefined,
): Promise<ImageCounts> {
  const { context } = document;
  const sides = [...imageSides(document)];
  let changed = 0;
  for (const [i, [ref, side]] of sides.entries()) {
    onProgress(i, sides.length);
    const image = context.lookup(ref);
    if (!(image instanceof PDFRawStream)) continue;
    const { dict } = image;
    const filter = filterOf(dict);
    // A key color or a decode table refers to exact values, which a JPEG does not keep.
    if (
      filter === null ||
      dict.lookup(n('ImageMask'))?.toString() === 'true' ||
      dict.has(n('Decode')) ||
      dict.lookup(n('Mask')) instanceof PDFArray
    )
      continue;
    const [width, height] = [numberOf(dict.lookup(n('Width'))), numberOf(dict.lookup(n('Height')))];
    const old = image.getContents();
    if (width * height < 4_000 || old.length < 2_000) continue;
    const space = readColorSpace(dict.lookup(n('ColorSpace')));
    if (!space) continue;
    let source: ImageSource;
    if (filter === 'DCTDecode') {
      if (space.palette || jpegComponents(old) !== space.components) continue;
      source = { kind: 'jpeg', bytes: withoutNotes(old) };
    } else if (PIXEL_FILTERS.has(filter)) {
      const pixels = readPixels(image, space);
      if (!pixels) continue;
      source = { kind: 'pixels', ...pixels };
    } else continue;
    const size = targetSize(width, height, side, step.dpi);
    const bytes = await encode(source, size, step.quality);
    if (!bytes || bytes.length > old.length * 0.95) continue;
    const fresh = PDFDict.fromMapWithContext(new Map(dict.entries()), context);
    for (const key of ['DecodeParms', 'Length', 'Interpolate']) fresh.delete(n(key));
    fresh.set(n('Width'), PDFNumber.of(size.width));
    fresh.set(n('Height'), PDFNumber.of(size.height));
    fresh.set(n('BitsPerComponent'), PDFNumber.of(8));
    fresh.set(n('Filter'), n('DCTDecode'));
    fresh.set(n('ColorSpace'), space.rgb ?? n('DeviceRGB'));
    context.assign(ref, PDFRawStream.of(fresh, bytes));
    changed += 1;
  }
  return { images: sides.length, changed };
}

function hash(bytes: Uint8Array): number {
  let value = 0x811c9dc5;
  for (const byte of bytes) value = Math.imul(value ^ byte, 0x01000193);
  return value >>> 0;
}
const isSame = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((byte, i) => byte === b[i]);

/**
 * Compresses streams that are stored plain, keeps one copy of equal fonts and images (merged files
 * have many) and drops data that only the program that made the file could use.
 */
export async function tidy(document: PDFDocument): Promise<void> {
  const { context } = document;
  const known = new Map<string, [PDFRef, PDFRawStream][]>();
  const replaced = new Map<PDFRef, PDFRef>();
  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (object instanceof PDFDict) object.delete(n('PieceInfo'));
    if (!(object instanceof PDFRawStream)) continue;
    object.dict.delete(n('PieceInfo'));
    let stream = object;
    const contents = object.getContents();
    const isMetadata = object.dict.lookup(n('Type')) === n('Metadata');
    if (!object.dict.has(n('Filter')) && !isMetadata && contents.length > 200) {
      const packed = await deflate(contents);
      if (packed.length < contents.length) {
        const dict = PDFDict.fromMapWithContext(new Map(object.dict.entries()), context);
        dict.set(n('Filter'), n('FlateDecode'));
        dict.delete(n('DecodeParms'));
        stream = PDFRawStream.of(dict, packed);
        context.assign(ref, stream);
      }
    }
    const bytes = stream.getContents();
    if (bytes.length < 500) continue;
    const key = `${bytes.length} ${hash(bytes)} ${stream.dict.toString()}`;
    const twins = known.get(key) ?? [];
    const twin = twins.find(([, other]) => isSame(other.getContents(), bytes));
    if (twin) replaced.set(ref, twin[0]);
    else known.set(key, [...twins, [ref, stream]]);
  }
  if (replaced.size === 0) return;
  const redirect = (object: PDFObject) => {
    if (object instanceof PDFRawStream) redirect(object.dict);
    else if (object instanceof PDFDict)
      for (const [key, value] of object.entries()) {
        const other = value instanceof PDFRef ? replaced.get(value) : undefined;
        if (other) object.set(key, other);
        else redirect(value);
      }
    else if (object instanceof PDFArray)
      object.asArray().forEach((value, i) => {
        const other = value instanceof PDFRef ? replaced.get(value) : undefined;
        if (other) object.set(i, other);
        else redirect(value);
      });
  };
  for (const [, object] of context.enumerateIndirectObjects()) redirect(object);
  for (const ref of replaced.keys()) context.delete(ref);
}
