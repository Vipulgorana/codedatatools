/**
 * What a photo file says about itself (camera, date, place), and the same file without it. The
 * picture data is copied byte for byte.
 */
import type { Engine } from '../../workspace/contracts';
import { jpegParts } from '../image-density';
import { answer, problem, readSettings } from '../settings-shared';
import { crc32 } from '../zip-store';

export const METADATA_CODES = ['METADATA_NOT_A_PLACE'] as const;

export interface Found {
  label: string;
  value: string;
}
export interface Cleaned {
  found: Found[];
  /** The same file without them. */
  bytes: Uint8Array<ArrayBuffer>;
}

const ascii = (bytes: Uint8Array, at: number, length: number) =>
  String.fromCharCode(...bytes.subarray(at, at + length));
const viewOf = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const join = (parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};

/** Degrees, minutes and seconds as one number, south and west below zero. */
export function toDegrees([d = 0, m = 0, s = 0]: readonly number[], ref: string): number {
  return (d + m / 60 + s / 3600) * (ref === 'S' || ref === 'W' ? -1 : 1);
}
export const placeText = (latitude: number, longitude: number) =>
  `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

const SIZES: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

/** One list of tags of a TIFF block, which is what EXIF is. Damaged entries are left out. */
function readList(tiff: Uint8Array, at: number, isLittle: boolean) {
  const view = viewOf(tiff);
  const tags = new Map<number, { text: string; numbers: number[] }>();
  if (at < 8 || at + 2 > tiff.length) return tags;
  const count = view.getUint16(at, isLittle);
  for (let i = 0; i < count; i++) {
    const entry = at + 2 + i * 12;
    if (entry + 12 > tiff.length) break;
    const type = view.getUint16(entry + 2, isLittle);
    const many = view.getUint32(entry + 4, isLittle);
    const length = (SIZES[type] ?? 0) * many;
    if (!length || length > 2000) continue;
    const start = length > 4 ? view.getUint32(entry + 8, isLittle) : entry + 8;
    if (start + length > tiff.length) continue;
    const numbers: number[] = [];
    let text = '';
    if (type === 2)
      text = new TextDecoder().decode(tiff.subarray(start, start + length)).split('\0')[0] ?? '';
    else
      for (let n = 0; n < Math.min(many, 4); n++) {
        if (type === 3) numbers.push(view.getUint16(start + n * 2, isLittle));
        else if (type === 4) numbers.push(view.getUint32(start + n * 4, isLittle));
        else if (type === 5 || type === 10) {
          const below = view.getUint32(start + n * 8 + 4, isLittle);
          numbers.push(below ? view.getUint32(start + n * 8, isLittle) / below : 0);
        }
      }
    tags.set(view.getUint16(entry, isLittle), { text: text.trim(), numbers });
  }
  return tags;
}

export function readExif(tiff: Uint8Array): { found: Found[]; orientation: number } {
  const found: Found[] = [];
  const order = ascii(tiff, 0, 2);
  if (tiff.length < 8 || (order !== 'II' && order !== 'MM')) return { found, orientation: 1 };
  const isLittle = order === 'II';
  const main = readList(tiff, viewOf(tiff).getUint32(4, isLittle), isLittle);
  const sub = (tag: number) => {
    const at = main.get(tag)?.numbers[0];
    return at ? readList(tiff, at, isLittle) : new Map<number, never>();
  };
  const camera = sub(0x8769);
  const gps = sub(0x8825);
  const add = (label: string, value: string | undefined) => {
    if (value) found.push({ label, value });
  };
  const latitude = gps.get(2)?.numbers;
  const longitude = gps.get(4)?.numbers;
  if (latitude?.length === 3 && longitude?.length === 3)
    add(
      'Place (GPS)',
      placeText(
        toDegrees(latitude, gps.get(1)?.text ?? 'N'),
        toDegrees(longitude, gps.get(3)?.text ?? 'E'),
      ),
    );
  else if (gps.size > 0) add('GPS data', 'yes');
  const make = main.get(0x010f)?.text ?? '';
  const model = main.get(0x0110)?.text ?? '';
  add('Camera', model.startsWith(make) ? model : `${make} ${model}`.trim());
  add('Lens', camera.get(0xa434)?.text);
  add('Serial number', camera.get(0xa431)?.text);
  const taken = camera.get(0x9003)?.text || main.get(0x0132)?.text;
  add('Date', taken?.replace(/^(\d{4}):(\d\d):(\d\d)/, '$1-$2-$3'));
  add('Software', main.get(0x0131)?.text);
  add('Author', main.get(0x013b)?.text);
  add('Copyright', main.get(0x8298)?.text);
  const orientation = main.get(0x0112)?.numbers[0] ?? 1;
  return { found, orientation: orientation >= 1 && orientation <= 8 ? orientation : 1 };
}

/** A TIFF block that says only how the picture has to be turned. */
function onlyOrientation(orientation: number): Uint8Array {
  return new Uint8Array([
    ...[0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1],
    ...[0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0],
    ...[0, 0, 0, 0],
  ]);
}

/** Where the picture ends. What follows is often a video or a second picture. */
function jpegEnd(bytes: Uint8Array, from: number): number {
  let at = from;
  while (at + 1 < bytes.length) {
    const marker = bytes[at + 1] as number;
    if (bytes[at] !== 0xff || marker === 0 || marker === 0xff || (marker & 0xf8) === 0xd0) at++;
    else if (marker === 0xd9) return at + 2;
    else if (at + 4 <= bytes.length) at += 2 + viewOf(bytes).getUint16(at + 2);
    else break;
  }
  return bytes.length;
}

function cleanJpeg(bytes: Uint8Array): Cleaned {
  const found: Found[] = [];
  const kept: Uint8Array[] = [];
  let orientation = 1;
  let end = 2;
  for (const { marker, start, end: next } of jpegParts(bytes)) {
    const name = ascii(bytes, start + 4, 28);
    const isApp = marker >= 0xe0 && marker <= 0xef;
    const isNeeded =
      (!isApp && marker !== 0xfe) ||
      marker === 0xee ||
      (marker === 0xe0 && name.startsWith('JFIF\0')) ||
      (marker === 0xe2 && name.startsWith('ICC_PROFILE'));
    if (isNeeded) kept.push(bytes.subarray(start, next));
    else if (marker === 0xe1 && name.startsWith('Exif')) {
      const exif = readExif(bytes.subarray(start + 10, next));
      found.push(...exif.found);
      orientation = exif.orientation;
    } else if (marker === 0xe1) found.push({ label: 'XMP data', value: 'yes' });
    else if (marker === 0xed) found.push({ label: 'Captions and keywords (IPTC)', value: 'yes' });
    else if (marker === 0xfe) found.push({ label: 'Comment', value: 'yes' });
    else found.push({ label: 'Other data of the camera or app', value: 'yes' });
    end = next;
  }
  const rest = bytes.subarray(end, jpegEnd(bytes, end));
  if (end + rest.length < bytes.length)
    found.push({ label: 'Data after the picture', value: 'yes' });
  if (orientation !== 1) {
    const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, ...onlyOrientation(orientation)];
    const part = new Uint8Array([0xff, 0xe1, 0, exif.length + 2, ...exif]);
    // After JFIF, which has to stay first.
    kept.splice(kept[0]?.[1] === 0xe0 ? 1 : 0, 0, part);
  }
  return { found: unique(found), bytes: join([bytes.subarray(0, 2), ...kept, rest]) };
}

const unique = (found: Found[]) =>
  found.filter((f, i) => found.findIndex((o) => o.label === f.label) === i);

const PNG_TEXT = ['tEXt', 'zTXt', 'iTXt'];
function cleanPng(bytes: Uint8Array): Cleaned {
  const found: Found[] = [];
  const kept = [bytes.subarray(0, 8)];
  const view = viewOf(bytes);
  for (let at = 8; at + 12 <= bytes.length;) {
    const end = at + 12 + view.getUint32(at);
    if (end > bytes.length) break;
    const name = ascii(bytes, at + 4, 4);
    if (name === 'eXIf') {
      const exif = readExif(bytes.subarray(at + 8, end - 4));
      found.push(...exif.found);
      if (exif.orientation !== 1) kept.push(chunk('eXIf', onlyOrientation(exif.orientation)));
    } else if (PNG_TEXT.includes(name)) {
      const key = ascii(bytes, at + 8, Math.min(79, end - at - 12)).split('\0')[0] ?? '';
      found.push({ label: `Text: ${key || 'without a name'}`, value: 'yes' });
    } else if (name === 'tIME') found.push({ label: 'Time of the last change', value: 'yes' });
    else kept.push(bytes.subarray(at, end));
    at = end;
    if (name === 'IEND') {
      if (end < bytes.length) found.push({ label: 'Data after the picture', value: 'yes' });
      break;
    }
  }
  return { found: unique(found), bytes: join(kept) };
}

function riff(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(8 + body.length + (body.length % 2));
  out.set(new TextEncoder().encode(type));
  viewOf(out).setUint32(4, body.length, true);
  out.set(body, 8);
  return out;
}
function cleanWebp(bytes: Uint8Array): Cleaned {
  const found: Found[] = [];
  const kept: Uint8Array[] = [];
  const view = viewOf(bytes);
  let orientation = 1;
  for (let at = 12; at + 8 <= bytes.length;) {
    const length = view.getUint32(at + 4, true);
    if (at + 8 + length > bytes.length) break;
    const name = ascii(bytes, at, 4);
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (name === 'EXIF') {
      const exif = readExif(ascii(body, 0, 4) === 'Exif' ? body.subarray(6) : body);
      found.push(...exif.found);
      orientation = exif.orientation;
    } else if (name === 'XMP ') found.push({ label: 'XMP data', value: 'yes' });
    else kept.push(riff(name, body));
    at += 8 + length + (length % 2);
  }
  if (orientation !== 1) kept.push(riff('EXIF', onlyOrientation(orientation)));
  const first = kept[0];
  // The first part lists what the file has: 8 stands for EXIF, 4 for XMP.
  if (first && ascii(first, 0, 4) === 'VP8X')
    first[8] = ((first[8] as number) & ~0x0c) | (orientation !== 1 ? 0x08 : 0);
  const body = join([new TextEncoder().encode('WEBP'), ...kept]);
  return { found: unique(found), bytes: join([riff('RIFF', body)]) };
}

function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(body.length + 12);
  const view = viewOf(out);
  view.setUint32(0, body.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(body, 8);
  view.setUint32(body.length + 8, crc32(out.subarray(4, body.length + 8)));
  return out;
}

/** Null for formats other than JPEG, PNG and WebP. */
export function removeMetadata(bytes: Uint8Array): Cleaned | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return cleanJpeg(bytes);
  if (bytes[0] === 0x89 && ascii(bytes, 1, 3) === 'PNG') return cleanPng(bytes);
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') return cleanWebp(bytes);
  return null;
}

/** `latitude=48 51 30 N`, `longitude=2 17 40 E`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const read = (text: string) => {
    const parts = text.trim().split(/\s+/);
    const ref = (parts.pop() ?? '').toUpperCase();
    const numbers = parts.map(Number);
    return 'NSEW'.includes(ref) && ref && numbers.length === 3 && numbers.every(Number.isFinite)
      ? toDegrees(numbers, ref)
      : null;
  };
  const latitude = read(o['latitude'] ?? '');
  const longitude = read(o['longitude'] ?? '');
  if (latitude === null || longitude === null)
    return problem(
      'METADATA_NOT_A_PLACE',
      'Write degrees, minutes, seconds and a letter, like 48 51 30 N.',
    );
  return answer(`As one number each: ${placeText(latitude, longitude)}`);
};
