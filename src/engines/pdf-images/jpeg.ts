/** Decides if a JPEG can go into a PDF unchanged, and removes its photo details (ADR-063). */

export interface PlainJpeg {
  width: number;
  height: number;
  /** 1 for gray, 3 for color. */
  components: 1 | 3;
  /** The file without Exif, XMP, comments, thumbnails and other extras. */
  bytes: Uint8Array;
}

const ascii = (b: Uint8Array, from: number, length: number) =>
  String.fromCharCode(...b.subarray(from, from + length));

/** The Exif orientation, 1 to 8; 1 when there is none. `at` is the start of the segment's data. */
function orientationOf(b: Uint8Array, at: number, end: number): number {
  if (ascii(b, at, 6) !== 'Exif\0\0') return 1;
  const tiff = at + 6;
  const little = ascii(b, tiff, 2) === 'II';
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (tiff + 8 > end) return 1;
  const directory = tiff + view.getUint32(tiff + 4, little);
  if (directory + 2 > end) return 1;
  const entries = view.getUint16(directory, little);
  for (let i = 0; i < entries; i++) {
    const entry = directory + 2 + i * 12;
    if (entry + 12 > end) return 1;
    if (view.getUint16(entry, little) === 0x0112) return view.getUint16(entry + 8, little);
  }
  return 1;
}

/**
 * Null when the image has to be drawn again: it is rotated by a note in the file, has a color
 * profile other than sRGB, uses CMYK, or is of a kind that PDF readers do not know.
 */
export function plainJpeg(b: Uint8Array): PlainJpeg | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const kept: Uint8Array[] = [b.subarray(0, 2)];
  let frame: { width: number; height: number; components: number } | null = null;
  let at = 2;
  let isComplete = false;
  while (at + 2 <= b.length) {
    if (b[at] !== 0xff) return null;
    const marker = b[at + 1] as number;
    if (marker === 0xff) {
      at += 1; // fill byte
      continue;
    }
    if (marker === 0xd9) {
      // Phones append videos and second photos after the end, with details of their own.
      kept.push(b.subarray(at, at + 2));
      isComplete = true;
      break;
    }
    if (at + 4 > b.length) return null;
    const length = view.getUint16(at + 2);
    const [data, end] = [at + 4, at + 2 + length];
    if (length < 2 || end > b.length) return null;
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) {
      // Baseline, extended and progressive Huffman with 8 bits: what PDF readers support.
      if (marker > 0xc2 || b[data] !== 8 || length < 8) return null;
      frame = {
        height: view.getUint16(data + 1),
        width: view.getUint16(data + 3),
        components: b[data + 5] as number,
      };
    }
    if (marker === 0xe1 && orientationOf(b, data, end) !== 1) return null;
    if (marker === 0xe2 && ascii(b, data, 11) === 'ICC_PROFILE') {
      // The name of the profile is stored as UTF-16 or ASCII inside it.
      const name = ascii(b, data, Math.min(length - 2, 4096)).replaceAll('\0', '');
      if (!name.includes('sRGB')) return null;
    }
    // APP14 says how the colors are coded, so it has to stay. The other extras are not needed.
    const isExtra = (marker >= 0xe1 && marker <= 0xef && marker !== 0xee) || marker === 0xfe;
    if (marker === 0xda) {
      // The picture data runs to the next marker that is not a stuffed 0 or a restart marker.
      let to = end;
      while (
        to + 1 < b.length &&
        (b[to] !== 0xff || b[to + 1] === 0 || ((b[to + 1] as number) & 0xf8) === 0xd0)
      )
        to += 1;
      kept.push(b.subarray(at, to));
      at = to;
      continue;
    }
    if (!isExtra) kept.push(b.subarray(at, end));
    at = end;
  }
  if (
    !isComplete ||
    !frame?.width ||
    !frame.height ||
    (frame.components !== 1 && frame.components !== 3)
  )
    return null;
  const bytes = new Uint8Array(kept.reduce((sum, part) => sum + part.length, 0));
  let to = 0;
  for (const part of kept) {
    bytes.set(part, to);
    to += part.length;
  }
  return { width: frame.width, height: frame.height, components: frame.components, bytes };
}
