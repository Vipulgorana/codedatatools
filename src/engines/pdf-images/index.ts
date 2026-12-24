/**
 * Writes a PDF with one image on each page. Only what that needs from ISO 32000: pages, images with
 * JPEG or zlib data, and a cross-reference table (ADR-063).
 */
import type { Engine } from '../../workspace/contracts';
import { parseDocConfigInput } from '../random-shared';

export const PDF_CODES = ['PDF_INVALID_SIZE', 'PDF_UNKNOWN_PAGE'] as const;

const POINTS_PER_MM = 72 / 25.4;
/** Width and height upright, in points: 1/72 inch. */
const PAPER = {
  a4: { label: 'A4', size: [210 * POINTS_PER_MM, 297 * POINTS_PER_MM] },
  letter: { label: 'US Letter', size: [612, 792] },
} as const;
export const PAGE_SIZES = {
  a4: 'A4',
  letter: 'US Letter',
  image: 'Same as image',
} as const;
export type PageSize = keyof typeof PAGE_SIZES;
export const ORIENTATIONS = { auto: 'Automatic', portrait: 'Portrait', landscape: 'Landscape' };
export type Orientation = keyof typeof ORIENTATIONS;
export const MARGINS = {
  none: { label: 'None', mm: 0 },
  small: { label: 'Small, 10 mm', mm: 10 },
  large: { label: 'Large, 20 mm', mm: 20 },
} as const;
export type Margin = keyof typeof MARGINS;

export interface PageOptions {
  page: PageSize;
  orientation: Orientation;
  margin: Margin;
}

/** All in points, from the lower left corner as PDF counts. */
export interface PageLayout {
  width: number;
  height: number;
  image: { x: number; y: number; width: number; height: number };
}

/** The largest page that all readers accept: 200 inches. */
const MAX_SIDE = 14_400;
/** A page in the size of the image takes 96 pixels for one inch, like a browser. */
const POINTS_PER_PIXEL = 72 / 96;

export function layoutPage(width: number, height: number, options: PageOptions): PageLayout {
  const margin = MARGINS[options.margin].mm * POINTS_PER_MM;
  if (options.page === 'image') {
    const room = MAX_SIDE - 2 * margin;
    const scale = Math.min(POINTS_PER_PIXEL, room / width, room / height);
    const [w, h] = [width * scale, height * scale];
    return {
      width: w + 2 * margin,
      height: h + 2 * margin,
      image: { x: margin, y: margin, width: w, height: h },
    };
  }
  const [short, long] = PAPER[options.page].size;
  const isWide =
    options.orientation === 'landscape' || (options.orientation === 'auto' && width > height);
  const [pageWidth, pageHeight] = isWide ? [long, short] : [short, long];
  const scale = Math.min((pageWidth - 2 * margin) / width, (pageHeight - 2 * margin) / height);
  const [w, h] = [width * scale, height * scale];
  return {
    width: pageWidth,
    height: pageHeight,
    image: { x: (pageWidth - w) / 2, y: (pageHeight - h) / 2, width: w, height: h },
  };
}

export interface PdfImage {
  width: number;
  height: number;
  components: 1 | 3;
  /** `jpeg` is a whole JPEG file. `zlib` holds the rows of `filterRows`, compressed. */
  coding: 'jpeg' | 'zlib';
  bytes: Uint8Array;
}

/**
 * RGBA to RGB rows with PNG filters, which make photos and screenshots compress much better. For
 * each row the filter with the smallest differences is used, as the PNG specification advises.
 */
export function filterRows(data: Uint8ClampedArray | Uint8Array, width: number): Uint8Array {
  const stride = width * 3;
  const height = data.length / 4 / width;
  const out = new Uint8Array((stride + 1) * height);
  let above = new Uint8Array(stride);
  let row = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    for (let x = 0, from = y * width * 4, to = 0; x < width; x++, from += 4) {
      row[to++] = data[from] as number;
      row[to++] = data[from + 1] as number;
      row[to++] = data[from + 2] as number;
    }
    let [left, up] = [0, 0];
    for (let i = 0; i < stride; i++) {
      const value = row[i] as number;
      const a = (value - (i < 3 ? 0 : (row[i - 3] as number))) & 255;
      const b = (value - (above[i] as number)) & 255;
      left += a < 128 ? a : 256 - a;
      up += b < 128 ? b : 256 - b;
    }
    const start = y * (stride + 1);
    const useUp = up < left;
    out[start] = useUp ? 2 : 1;
    for (let i = 0; i < stride; i++) {
      const before = useUp ? (above[i] as number) : i < 3 ? 0 : (row[i - 3] as number);
      out[start + 1 + i] = (row[i] as number) - before;
    }
    [above, row] = [row, above];
  }
  return out;
}

const number = (n: number) => String(Number(n.toFixed(3)));

/** Parts for a Blob, so that large images are not copied. */
export function buildPdf(images: readonly { image: PdfImage; layout: PageLayout }[]): Uint8Array[] {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  let length = 0;
  const write = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const offsets: number[] = [];
  const object = (id: number, body: string, stream?: Uint8Array) => {
    offsets[id] = length;
    write(`${id} 0 obj\n${body}\n`);
    if (stream) {
      write('stream\n');
      write(stream);
      write('\nendstream\n');
    }
    write('endobj\n');
  };

  // The comment holds bytes above 127, so that programs treat the file as binary.
  write('%PDF-1.7\n%');
  write(Uint8Array.of(0xe2, 0xe3, 0xcf, 0xd3, 0x0a));
  const pageId = (i: number) => 3 + i * 3;
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(
    2,
    `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => `${pageId(i)} 0 R`).join(' ')}] >>`,
  );
  images.forEach(({ image, layout }, i) => {
    const id = pageId(i);
    const { x, y, width, height } = layout.image;
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${number(layout.width)} ${number(layout.height)}] /Resources << /XObject << /Image ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`,
    );
    const content = encoder.encode(
      `q ${number(width)} 0 0 ${number(height)} ${number(x)} ${number(y)} cm /Image Do Q`,
    );
    object(id + 1, `<< /Length ${content.length} >>`, content);
    const coding =
      image.coding === 'jpeg'
        ? '/Filter /DCTDecode'
        : `/Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors ${image.components} /BitsPerComponent 8 /Columns ${image.width} >>`;
    object(
      id + 2,
      `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /${image.components === 1 ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 ${coding} /Length ${image.bytes.length} >>`,
      image.bytes,
    );
  });
  const start = length;
  const entries = offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('');
  write(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${entries}`);
  write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return parts;
}

const problem = (code: (typeof PDF_CODES)[number], message: string) => ({
  ok: false,
  diagnostics: [{ severity: 'error' as const, code, message, line: 1, column: 1, offset: 0 }],
});

/** `image=4032x3024 page=a4 margin=small` describes the page. */
export const engine: Engine<unknown> = (input) => {
  const o = parseDocConfigInput(input);
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number);
  if (!(width > 0 && height > 0))
    return problem('PDF_INVALID_SIZE', 'The size of the image is missing.');
  const options = {
    page: (o['page'] ?? 'a4') as PageSize,
    orientation: (o['orientation'] ?? 'auto') as Orientation,
    margin: (o['margin'] ?? 'none') as Margin,
  };
  if (
    !Object.hasOwn(PAGE_SIZES, options.page) ||
    !Object.hasOwn(ORIENTATIONS, options.orientation) ||
    !Object.hasOwn(MARGINS, options.margin)
  )
    return problem('PDF_UNKNOWN_PAGE', 'Choose a page size, orientation and margin from the list.');
  const page = layoutPage(width, height, options);
  const mm = (points: number) => Math.round(points / POINTS_PER_MM);
  return {
    ok: true,
    output: [
      `Page: ${mm(page.width)} × ${mm(page.height)} mm`,
      `Image: ${mm(page.image.width)} × ${mm(page.image.height)} mm`,
      `Print resolution: ${Math.round((width / page.image.width) * 72)} dpi`,
    ].join('\n'),
    diagnostics: [],
  };
};
