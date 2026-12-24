/** Reads the pixels of simple PDF images: 8 bits for each color, gray, RGB or a palette. */
import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFString,
  type PDFObject,
} from '@cantoo/pdf-lib';

const n = (name: string) => PDFName.of(name);
const number = (dict: PDFDict, key: string, fallback = 0) => {
  const value = dict.lookup(n(key));
  return value instanceof PDFNumber ? value.asNumber() : fallback;
};

/** Undoes the differences to the pixels before, which PNG and TIFF use to compress better. */
export function undoPredictor(
  data: Uint8Array,
  options: { predictor: number; colors: number; columns: number },
): Uint8Array {
  const { predictor, colors, columns } = options;
  if (predictor < 2) return data;
  const stride = columns * colors;
  if (predictor === 2) {
    const out = data.slice();
    for (let i = 0; i < out.length; i++)
      if (i % stride >= colors) out[i] = (out[i] as number) + (out[i - colors] as number);
    return out;
  }
  const rows = Math.floor(data.length / (stride + 1));
  const out = new Uint8Array(rows * stride);
  for (let y = 0; y < rows; y++) {
    const filter = data[y * (stride + 1)] as number;
    const from = y * (stride + 1) + 1;
    const to = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= colors ? (out[to + x - colors] as number) : 0;
      const b = y > 0 ? (out[to + x - stride] as number) : 0;
      const c = x >= colors && y > 0 ? (out[to + x - stride - colors] as number) : 0;
      let guess = 0;
      if (filter === 1) guess = a;
      else if (filter === 2) guess = b;
      else if (filter === 3) guess = (a + b) >> 1;
      else if (filter === 4) {
        const [pa, pb, pc] = [Math.abs(b - c), Math.abs(a - c), Math.abs(a + b - 2 * c)];
        guess = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[to + x] = (data[from + x] as number) + guess;
    }
  }
  return out;
}

export interface ColorSpace {
  /** Values for one pixel in the image data. */
  components: 1 | 3;
  /** RGB or gray values of a palette. */
  palette?: { bytes: Uint8Array; components: 1 | 3 };
  /** What the new RGB image is coded in, if the old one can stay. */
  rgb: PDFObject | null;
}

/** Null for everything that would need color conversion: CMYK, Lab, spot colors. */
export function readColorSpace(value: PDFObject | undefined): ColorSpace | null {
  if (value === n('DeviceRGB')) return { components: 3, rgb: value };
  if (value === n('DeviceGray')) return { components: 1, rgb: null };
  if (!(value instanceof PDFArray)) return null;
  const kind = value.lookup(0);
  if (kind === n('CalRGB')) return { components: 3, rgb: value };
  if (kind === n('CalGray')) return { components: 1, rgb: null };
  if (kind === n('ICCBased')) {
    const profile = value.lookup(1);
    const count = profile instanceof PDFRawStream ? number(profile.dict, 'N') : 0;
    return count === 3
      ? { components: 3, rgb: value }
      : count === 1
        ? { components: 1, rgb: null }
        : null;
  }
  if (kind === n('Indexed')) {
    const base = readColorSpace(value.lookup(1));
    const table = value.lookup(3);
    if (!base || base.palette) return null;
    const bytes =
      table instanceof PDFString || table instanceof PDFHexString
        ? table.asBytes()
        : table instanceof PDFRawStream
          ? decodePDFRawStream(table).decode()
          : null;
    return bytes
      ? { components: 1, palette: { bytes, components: base.components }, rgb: base.rgb }
      : null;
  }
  return null;
}

/** The pixels as RGBA, or null when the image is of another kind or incomplete. */
export function readPixels(image: PDFRawStream, space: ColorSpace) {
  const { dict } = image;
  const [width, height] = [number(dict, 'Width'), number(dict, 'Height')];
  if (number(dict, 'BitsPerComponent') !== 8 || !(width > 0 && height > 0)) return null;
  let parms = dict.lookup(n('DecodeParms'));
  if (parms instanceof PDFArray) parms = parms.lookup(parms.size() - 1);
  const data = undoPredictor(
    decodePDFRawStream(image).decode(),
    parms instanceof PDFDict
      ? {
          predictor: number(parms, 'Predictor', 1),
          colors: number(parms, 'Colors', 1),
          columns: number(parms, 'Columns', 1),
        }
      : { predictor: 1, colors: 1, columns: 1 },
  );
  const { components, palette } = space;
  if (data.length < width * height * components) return null;
  const out = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const source = palette?.bytes ?? data;
    const size = palette?.components ?? components;
    const at = (palette ? (data[i] as number) : i) * size;
    out[i * 4] = source[at] ?? 0;
    out[i * 4 + 1] = source[size === 3 ? at + 1 : at] ?? 0;
    out[i * 4 + 2] = source[size === 3 ? at + 2 : at] ?? 0;
    out[i * 4 + 3] = 255;
  }
  return { data: out, width, height };
}
