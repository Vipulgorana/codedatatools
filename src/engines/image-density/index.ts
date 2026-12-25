/** The note in a JPEG or PNG file that says how many pixels go on one inch. Pixels stay as they are. */
import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';
import { chunk } from '../png-palette';

export const DENSITY_CODES = ['DENSITY_NO_NUMBER'] as const;

const ascii = (bytes: Uint8Array, at: number, length: number) =>
  String.fromCharCode(...bytes.subarray(at, at + length));
const viewOf = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const join = (...parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};

interface PngPart {
  name: string;
  start: number;
  end: number;
}
function* pngParts(bytes: Uint8Array): Generator<PngPart> {
  const view = viewOf(bytes);
  for (let at = 8; at + 12 <= bytes.length;) {
    const end = at + 12 + view.getUint32(at);
    if (end > bytes.length) return;
    yield { name: ascii(bytes, at + 4, 4), start: at, end };
    at = end;
  }
}

/** The segments of a JPEG before its pixels. */
export function* jpegParts(bytes: Uint8Array) {
  for (let at = 2; at + 4 <= bytes.length && bytes[at] === 0xff;) {
    const marker = bytes[at + 1] as number;
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return;
    const end = at + 2 + viewOf(bytes).getUint16(at + 2);
    if (end > bytes.length) return;
    yield { marker, start: at, end };
    at = end;
  }
}

/** Where EXIF keeps XResolution, YResolution and their unit. */
function exifEntries(bytes: Uint8Array, start: number, end: number) {
  const base = start + 10;
  const part = bytes.subarray(base, end);
  if (ascii(bytes, start + 4, 4) !== 'Exif' || part.length < 14) return null;
  const view = viewOf(part);
  const isLittle = ascii(part, 0, 2) === 'II';
  const list = view.getUint32(4, isLittle);
  if (list + 2 > part.length) return null;
  const found: Record<number, number> = {};
  for (let i = 0; i < view.getUint16(list, isLittle); i++) {
    const at = list + 2 + i * 12;
    if (at + 12 > part.length) return null;
    const tag = view.getUint16(at, isLittle);
    if (tag === 0x011a || tag === 0x011b) {
      const place = view.getUint32(at + 8, isLittle);
      if (place + 8 <= part.length) found[tag] = base + place;
    } else if (tag === 0x0128) found[tag] = base + at + 8;
  }
  return { found, isLittle };
}

/** Pixels per inch as the file says it. Null when it says nothing. */
export function readDensity(bytes: Uint8Array): number | null {
  const view = viewOf(bytes);
  if (bytes[0] === 0x89) {
    for (const { name, start } of pngParts(bytes))
      if (name === 'pHYs')
        return bytes[start + 16] === 1 ? view.getUint32(start + 8) * 0.0254 : null;
    return null;
  }
  let own: number | null = null;
  for (const { marker, start, end } of jpegParts(bytes)) {
    if (marker === 0xe0 && ascii(bytes, start + 4, 4) === 'JFIF') {
      const unit = bytes[start + 11];
      const value = view.getUint16(start + 12);
      if (unit === 1) own = value;
      if (unit === 2) own = value * 2.54;
    }
    if (marker === 0xe1) {
      const exif = exifEntries(bytes, start, end);
      const at = exif?.found[0x011a];
      if (!exif || at === undefined) continue;
      const value = view.getUint32(at, exif.isLittle) / view.getUint32(at + 4, exif.isLittle);
      const unit = exif.found[0x0128];
      const isMetric = unit !== undefined && view.getUint16(unit, exif.isLittle) === 3;
      if (Number.isFinite(value)) own ??= isMetric ? value * 2.54 : value;
    }
  }
  return own;
}

/** The same file with another density. Null for formats other than JPEG and PNG. */
export function writeDensity(bytes: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> | null {
  const value = Math.max(1, Math.min(65_535, Math.round(dpi)));
  if (bytes[0] === 0x89 && ascii(bytes, 1, 3) === 'PNG') {
    const data = new Uint8Array(9);
    const meter = Math.round(value / 0.0254);
    viewOf(data).setUint32(0, meter);
    viewOf(data).setUint32(4, meter);
    data[8] = 1;
    const parts = [bytes.subarray(0, 8)];
    let end = 8;
    for (const part of pngParts(bytes)) {
      if (part.name !== 'pHYs') parts.push(bytes.subarray(part.start, part.end));
      if (part.name === 'IHDR') parts.push(chunk('pHYs', data));
      end = part.end;
    }
    return join(...parts, bytes.subarray(end));
  }
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  // Some programs read the first place, some the second, so both have to say the same.
  const out = join(bytes);
  const view = viewOf(out);
  let hasJfif = false;
  for (const { marker, start, end } of jpegParts(out)) {
    if (marker === 0xe0 && ascii(out, start + 4, 4) === 'JFIF') {
      hasJfif = true;
      out[start + 11] = 1;
      view.setUint16(start + 12, value);
      view.setUint16(start + 14, value);
    }
    if (marker !== 0xe1) continue;
    const exif = exifEntries(out, start, end);
    if (!exif) continue;
    for (const tag of [0x011a, 0x011b]) {
      const at = exif.found[tag];
      if (at === undefined) continue;
      view.setUint32(at, value, exif.isLittle);
      view.setUint32(at + 4, 1, exif.isLittle);
    }
    const unit = exif.found[0x0128];
    if (unit !== undefined) view.setUint16(unit, 2, exif.isLittle);
  }
  if (hasJfif) return out;
  const jfif = new Uint8Array([
    ...[0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1],
    ...[value >> 8, value & 255, value >> 8, value & 255, 0, 0],
  ]);
  return join(out.subarray(0, 2), jfif, out.subarray(2));
}

/** The size on paper, in millimeters. */
export const printSize = (width: number, height: number, dpi: number) =>
  [width, height].map((side) => Math.round((side / dpi) * 25.4)) as [number, number];

/** `image=3000x2000`, `dpi=300`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number.parseFloat);
  const dpi = Number(o['dpi']);
  if (!(dpi >= 1)) return problem('DENSITY_NO_NUMBER', 'Type how many pixels go on one inch.');
  const [w, h] = printSize(width, height, dpi);
  return answer(
    `Printed at 100%: ${w} × ${h} mm (${(width / dpi).toFixed(1)} × ${(height / dpi).toFixed(1)} in)`,
  );
};
