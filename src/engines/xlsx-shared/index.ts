/** Pieces of the .xlsx format (ECMA-376) that reading and writing share: dates and column names. */
import { crc32 } from '../zip-store';
import { deflateRaw } from './deflate';

/** Excel's own limits per sheet and cell. */
export const MAX_ROWS = 1_048_576;
export const MAX_COLUMNS = 16_384;
export const MAX_CELL_CHARS = 32_767;

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** 0 is A, 26 is AA. */
export function columnName(index: number): string {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

export function columnIndex(name: string): number {
  let index = 0;
  for (const letter of name) index = index * 26 + letter.charCodeAt(0) - 64;
  return index - 1;
}

const DAY = 86_400_000;
/** Day 0. Excel counts a 29 February 1900 that never was, so this holds from 1 March 1900 on. */
const EPOCH = Date.UTC(1899, 11, 30);
export const FIRST_SAFE_SERIAL = 61;

export const dateToSerial = (utc: number) => (utc - EPOCH) / DAY;
export const serialToDate = (serial: number) =>
  new Date(EPOCH + Math.round(serial * 86_400) * 1000);

const XML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

/** Excel writes characters that XML does not allow as _xHHHH_, and such text itself as _x005F_xHHHH_. */
export function escapeXmlText(text: string): string {
  return (
    text
      .replace(/_(?=x[0-9A-Fa-f]{4}_)/g, '_x005F_')
      // eslint-disable-next-line no-control-regex
      .replace(/[\0-\x08\x0b\x0c\x0d\x0e-\x1f\ufffe\uffff]/g, (c) => {
        return `_x${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}_`;
      })
      .replace(/[&<>"]/g, (c) => XML_ESCAPES[c] ?? c)
  );
}

/** A compressed ZIP file, for .xlsx files and the tools that hand out several files. */
export function zipDeflated(files: readonly { name: string; bytes: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  const record = (size: number, fill: (view: DataView) => void) => {
    const bytes = new Uint8Array(size);
    fill(new DataView(bytes.buffer));
    return bytes;
  };
  for (const { name, bytes } of files) {
    const label = encoder.encode(name);
    const packed = deflateRaw(bytes);
    const crc = crc32(bytes);
    const shared = (view: DataView, at: number) => {
      view.setUint16(at, 20, true); // version needed
      view.setUint16(at + 2, 0x0800, true); // names are UTF-8
      view.setUint16(at + 4, 8, true); // DEFLATE
      view.setUint16(at + 8, 0x21, true); // 1 January 1980, the earliest date ZIP can hold
      view.setUint32(at + 10, crc, true);
      view.setUint32(at + 14, packed.length, true);
      view.setUint32(at + 18, bytes.length, true);
      view.setUint16(at + 22, label.length, true);
    };
    const header = record(30, (view) => {
      view.setUint32(0, 0x04034b50, true);
      shared(view, 4);
    });
    const start = offset;
    parts.push(header, label, packed);
    offset += header.length + label.length + packed.length;
    directory.push(
      record(46, (view) => {
        view.setUint32(0, 0x02014b50, true);
        view.setUint16(4, 20, true);
        shared(view, 6);
        view.setUint32(42, start, true);
      }),
      label,
    );
  }
  const directorySize = directory.reduce((sum, part) => sum + part.length, 0);
  const end = record(22, (view) => {
    view.setUint32(0, 0x06054b50, true);
    view.setUint16(8, files.length, true);
    view.setUint16(10, files.length, true);
    view.setUint32(12, directorySize, true);
    view.setUint32(16, offset, true);
  });
  const all = [...parts, ...directory, end];
  const result = new Uint8Array(offset + directorySize + end.length);
  let at = 0;
  for (const part of all) {
    result.set(part, at);
    at += part.length;
  }
  return result;
}
