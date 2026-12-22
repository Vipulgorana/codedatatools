/**
 * Image recognition from file bytes: format and pixel size. Reads headers only and never decodes
 * pixels. The size decides whether a preview is safe to draw (ADR-051).
 */
export type ImageFormat = 'png' | 'jpeg' | 'gif' | 'webp' | 'bmp' | 'ico' | 'avif' | 'svg';

export interface ImageInfo {
  format: ImageFormat;
  label: string;
  mime: string;
  extension: string;
  /** null when the header has no readable size (always for SVG, which scales). */
  width: number | null;
  height: number | null;
}

type Size = readonly [width: number, height: number];

const FORMATS: Record<ImageFormat, Pick<ImageInfo, 'label' | 'mime' | 'extension'>> = {
  png: { label: 'PNG', mime: 'image/png', extension: 'png' },
  jpeg: { label: 'JPEG', mime: 'image/jpeg', extension: 'jpg' },
  gif: { label: 'GIF', mime: 'image/gif', extension: 'gif' },
  webp: { label: 'WebP', mime: 'image/webp', extension: 'webp' },
  bmp: { label: 'BMP', mime: 'image/bmp', extension: 'bmp' },
  ico: { label: 'ICO', mime: 'image/x-icon', extension: 'ico' },
  avif: { label: 'AVIF', mime: 'image/avif', extension: 'avif' },
  svg: { label: 'SVG', mime: 'image/svg+xml', extension: 'svg' },
};

export const SUPPORTED_IMAGES = 'PNG, JPEG, GIF, WebP, AVIF, BMP, ICO or SVG';

/** A small file can declare a huge canvas, so larger images are offered as a download only. */
export const MAX_PREVIEW_PIXELS = 50_000_000;

/** How far to look for a header that has no fixed position. */
const SCAN_BYTES = 64 * 1024;

const ascii = (b: Uint8Array, from: number, length: number): string =>
  String.fromCharCode(...b.subarray(from, from + length));

const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

function pngSize(b: Uint8Array, at = 0): Size | null {
  if (b.length < at + 24 || ascii(b, at + 12, 4) !== 'IHDR') return null;
  return [view(b).getUint32(at + 16), view(b).getUint32(at + 20)];
}

const isPng = (b: Uint8Array, at = 0): boolean =>
  b[at] === 0x89 && ascii(b, at + 1, 7) === 'PNG\r\n\x1a\n';

/** Walks the JPEG segments to the frame header (SOF), which holds the size. */
function jpegSize(b: Uint8Array): Size | null {
  let i = 2;
  while (i + 9 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1] as number;
    if (marker === 0xff) {
      i += 1; // fill byte
    } else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      i += 2; // marker without a segment
    } else if (marker === 0xd9 || marker === 0xda) {
      return null;
    } else if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return [view(b).getUint16(i + 7), view(b).getUint16(i + 5)];
    } else {
      i += 2 + Math.max(2, view(b).getUint16(i + 2));
    }
  }
  return null;
}

function webpSize(b: Uint8Array): Size | null {
  if (b.length < 30) return null;
  const v = view(b);
  const uint24 = (at: number) => v.getUint16(at, true) | ((b[at + 2] as number) << 16);
  switch (ascii(b, 12, 4)) {
    case 'VP8X':
      return [uint24(24) + 1, uint24(27) + 1];
    case 'VP8L': {
      const bits = v.getUint32(21, true);
      return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
    case 'VP8 ':
      return [v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff];
    default:
      return null;
  }
}

/** An ICO holds several images; the largest one counts. PNG entries carry their own size. */
function icoSize(b: Uint8Array): Size | null {
  const v = view(b);
  const count = v.getUint16(4, true);
  let best: Size | null = null;
  for (let n = 0; n < count; n++) {
    const entry = 6 + n * 16;
    if (entry + 16 > b.length) return null;
    const at = v.getUint32(entry + 12, true);
    const size: Size | null = isPng(b, at)
      ? pngSize(b, at)
      : [b[entry] || 256, b[entry + 1] || 256];
    if (!size) return null;
    if (!best || size[0] * size[1] > best[0] * best[1]) best = size;
  }
  return best;
}

/** AVIF sizes are in `ispe` boxes. A tiled image has one per part, so the largest one counts. */
function avifSize(b: Uint8Array): Size | null {
  const v = view(b);
  let best: Size | null = null;
  const end = Math.min(b.length, SCAN_BYTES) - 16;
  for (let i = 0; i <= end; i++) {
    if (b[i] !== 0x69 || ascii(b, i, 4) !== 'ispe') continue;
    const size: Size = [v.getUint32(i + 8), v.getUint32(i + 12)];
    if (!best || size[0] * size[1] > best[0] * best[1]) best = size;
  }
  return best;
}

function isAvif(b: Uint8Array): boolean {
  if (b.length < 16 || ascii(b, 4, 4) !== 'ftyp') return false;
  const boxEnd = Math.min(view(b).getUint32(0), b.length, 256);
  for (let i = 8; i + 4 <= boxEnd; i += 4)
    if (i !== 12 && /^avi[fs]$/.test(ascii(b, i, 4))) return true;
  return false;
}

/** True when the first element is <svg>, after an optional declaration, comments and doctype. */
function isSvg(b: Uint8Array): boolean {
  const text = new TextDecoder().decode(b.subarray(0, SCAN_BYTES));
  let i = 0;
  for (;;) {
    while (/\s/.test(text.charAt(i))) i++;
    let end: number;
    if (text.startsWith('<?', i)) end = text.indexOf('?>', i) + 1;
    else if (text.startsWith('<!--', i)) end = text.indexOf('-->', i + 4) + 2;
    else if (/^<!doctype/i.test(text.slice(i, i + 9))) {
      const subset = text.indexOf('[', i);
      end = text.indexOf('>', i);
      if (subset >= 0 && subset < end) end = text.indexOf('>', text.indexOf(']', subset));
    } else return /^<(?:[\w-]{1,32}:)?svg[\s/>]/.test(text.slice(i, i + 48));
    if (end <= i) return false; // never closed
    i = end + 1;
  }
}

function recognise(b: Uint8Array): { format: ImageFormat; size: Size | null } | null {
  if (isPng(b)) return { format: 'png', size: pngSize(b) };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { format: 'jpeg', size: jpegSize(b) };
  if (/^GIF8[79]a$/.test(ascii(b, 0, 6)))
    return {
      format: 'gif',
      size: b.length < 10 ? null : [view(b).getUint16(6, true), view(b).getUint16(8, true)],
    };
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP')
    return { format: 'webp', size: webpSize(b) };
  if (isAvif(b)) return { format: 'avif', size: avifSize(b) };
  if (ascii(b, 0, 2) === 'BM' && b.length >= 26) {
    const header = view(b).getUint32(14, true);
    if (header === 12)
      return { format: 'bmp', size: [view(b).getUint16(18, true), view(b).getUint16(20, true)] };
    if (header >= 40 && header <= 124)
      return {
        format: 'bmp',
        // A negative height only means that rows are stored from top to bottom.
        size: [view(b).getInt32(18, true), Math.abs(view(b).getInt32(22, true))],
      };
  }
  if (
    b.length >= 22 &&
    view(b).getUint32(0) === 0x00000100 &&
    view(b).getUint16(4, true) > 0 &&
    b[9] === 0
  )
    return { format: 'ico', size: icoSize(b) };
  if (isSvg(b)) return { format: 'svg', size: null };
  return null;
}

/** Recognises an image from its bytes. File names and declared types are not trusted. */
export function detectImage(bytes: Uint8Array): ImageInfo | null {
  const found = recognise(bytes);
  if (!found) return null;
  const [width, height] = found.size ?? [null, null];
  return { format: found.format, ...FORMATS[found.format], width, height };
}

export type PreviewVerdict = 'ok' | 'too-large' | 'unknown-size';

export function previewVerdict(info: ImageInfo): PreviewVerdict {
  if (info.format === 'svg') return 'ok';
  if (!info.width || !info.height || info.width < 0) return 'unknown-size';
  return info.width * info.height > MAX_PREVIEW_PIXELS ? 'too-large' : 'ok';
}

/** For example "PNG image, 640 × 480 px". */
export function describeImage(info: ImageInfo): string {
  return info.width && info.height
    ? `${info.label} image, ${info.width.toLocaleString('en-US')} × ${info.height.toLocaleString('en-US')} px`
    : `${info.label} image`;
}
