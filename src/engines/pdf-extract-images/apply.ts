import {
  PDFArray,
  PDFDict,
  type PDFDocument,
  PDFName,
  PDFNumber,
  type PDFObject,
  PDFRawStream,
  PDFRef,
} from '@cantoo/pdf-lib';
import { deflate } from '../../workspace/deflate';
import { jpegComponents } from '../pdf-compress/apply';
import { readColorSpace, readPixels } from '../pdf-compress/pixels';
import { chunk } from '../png-palette';
import { isSmall, type FoundImage } from './index';

const n = (name: string) => PDFName.of(name);
const number = (dict: PDFDict, key: string) => {
  const value = dict.lookup(n(key));
  return value instanceof PDFNumber ? value.asNumber() : 0;
};

/** RGB, or RGBA when a pixel is see-through. Rows are stored as differences, which is smaller. */
export async function encodePng(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): Promise<Uint8Array> {
  let hasAlpha = false;
  for (let i = 3; i < data.length && !hasAlpha; i += 4) hasAlpha = data[i] !== 255;
  const size = hasAlpha ? 4 : 3;
  const stride = width * size;
  const rows = new Uint8Array((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const start = y * (stride + 1);
    rows[start] = 1; // each value minus the one of the pixel to the left
    for (let x = 0; x < width; x++)
      for (let c = 0; c < size; c++) {
        const at = (y * width + x) * 4 + c;
        rows[start + 1 + x * size + c] = (data[at] as number) - (x ? (data[at - 4] as number) : 0);
      }
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, hasAlpha ? 6 : 2], 8);
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', await deflate(rows)),
    chunk('IEND', new Uint8Array()),
  ];
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** The soft mask of an image as its fourth channel, when both have the same size. */
function addMask(
  pixels: { data: Uint8ClampedArray; width: number; height: number },
  dict: PDFDict,
) {
  const mask = dict.lookup(n('SMask'));
  if (!(mask instanceof PDFRawStream)) return;
  const space = readColorSpace(mask.dict.lookup(n('ColorSpace')));
  const found = space && space.components === 1 && !mask.dict.has(n('Decode'));
  const alpha = found ? readPixels(mask, space) : null;
  if (!alpha || alpha.width !== pixels.width || alpha.height !== pixels.height) return;
  for (let i = 0; i < alpha.data.length; i += 4) pixels.data[i + 3] = alpha.data[i] as number;
}

export interface ExtractedImage extends FoundImage {
  extension: 'jpg' | 'png';
  bytes: Uint8Array;
}
export interface Extraction {
  images: ExtractedImage[];
  small: number;
  /** Kinds that only the reader can decode, for example fax and JPEG 2000. */
  others: FoundImage[];
}

export async function extractImages(
  document: PDFDocument,
  { keepSmall }: { keepSmall: boolean },
  onProgress: (done: number, total: number) => void = () => undefined,
): Promise<Extraction> {
  const { context } = document;
  const found = new Map<PDFRawStream, number>();
  const pages = document.getPages();
  for (const [i, page] of pages.entries()) {
    const seen = new Set<PDFObject>();
    const visit = (resources: PDFObject | undefined) => {
      if (!(resources instanceof PDFDict) || seen.has(resources)) return;
      seen.add(resources);
      const objects = resources.lookup(n('XObject'));
      if (!(objects instanceof PDFDict)) return;
      for (const ref of objects.values()) {
        const object = context.lookup(ref);
        if (!(ref instanceof PDFRef) || !(object instanceof PDFRawStream)) continue;
        if (object.dict.lookup(n('Subtype')) === n('Form'))
          visit(object.dict.lookup(n('Resources')));
        else if (!found.has(object)) found.set(object, i + 1);
      }
    };
    visit(page.node.Resources());
  }
  const result: Extraction = { images: [], small: 0, others: [] };
  let done = 0;
  for (const [image, page] of found) {
    onProgress(done++, found.size);
    const { dict } = image;
    const size = { page, width: number(dict, 'Width'), height: number(dict, 'Height') };
    if (!keepSmall && isSmall(size)) {
      result.small += 1;
      continue;
    }
    let filter = dict.lookup(n('Filter'));
    if (filter instanceof PDFArray && filter.size() === 1) filter = filter.lookup(0);
    const space = readColorSpace(dict.lookup(n('ColorSpace')));
    const isPlain = !dict.has(n('Decode')) && dict.lookup(n('ImageMask'))?.toString() !== 'true';
    if (filter === n('DCTDecode')) {
      const bytes = image.getContents();
      // Without inverted values and printing colors, the data is an ordinary JPEG file.
      if (isPlain && space && jpegComponents(bytes) === space.components) {
        result.images.push({ ...size, extension: 'jpg', bytes: bytes.slice() });
        continue;
      }
    } else if (
      isPlain &&
      space &&
      (!filter || filter === n('FlateDecode') || filter === n('LZWDecode'))
    ) {
      const pixels = readPixels(image, space);
      if (pixels) {
        addMask(pixels, dict);
        const bytes = await encodePng(pixels.data, pixels.width, pixels.height);
        result.images.push({ ...size, extension: 'png', bytes });
        continue;
      }
    }
    result.others.push(size);
  }
  return result;
}
