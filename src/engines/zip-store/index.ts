/**
 * A ZIP file from several files. Images and the like are stored as they are, because they are
 * compressed already; a file that comes with smaller DEFLATE data uses that. Format: PKWARE APPNOTE 6.3.10, sections 4.3 and 4.4.
 */
const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let bit = 0; bit < 8; bit++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(...parts: readonly Uint8Array[]): number {
  let crc = 0xffffffff;
  for (const part of parts)
    for (let i = 0; i < part.length; i++)
      crc = (CRC_TABLE[(crc ^ (part[i] as number)) & 255] as number) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Field sizes in bytes and values, little-endian. */
function record(...fields: readonly (readonly [size: 2 | 4, value: number])[]): Uint8Array {
  const bytes = new Uint8Array(fields.reduce((sum, [size]) => sum + size, 0));
  const view = new DataView(bytes.buffer);
  let at = 0;
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  }
  return bytes;
}

export interface ZipEntry {
  name: string;
  bytes: Uint8Array;
  /** The same content as raw DEFLATE data, used when it is smaller. */
  packed?: Uint8Array;
}

/** Without ZIP64, offsets end at 4 GB. */
const MAX_ZIP_BYTES = 0xffffffff;
const UTF8_NAME = 0x0800;

/** Parts for a Blob, so the images are not copied. `modified` is local time, as ZIP expects. */
export function buildZip(entries: readonly ZipEntry[], modified: Date): Uint8Array[] {
  const time =
    (modified.getHours() << 11) | (modified.getMinutes() << 5) | (modified.getSeconds() >> 1);
  const date =
    ((modified.getFullYear() - 1980) << 9) | ((modified.getMonth() + 1) << 5) | modified.getDate();
  const files: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  let directorySize = 0;
  for (const { name, bytes, packed } of entries) {
    const body = packed && packed.length < bytes.length ? packed : bytes;
    const label = new TextEncoder().encode(name);
    const shared = [
      [2, 20], // version needed
      [2, UTF8_NAME],
      [2, body === bytes ? 0 : 8], // stored or DEFLATE
      [2, time],
      [2, date],
      [4, crc32(bytes)],
      [4, body.length],
      [4, bytes.length],
      [2, label.length],
      [2, 0], // extra field
    ] as const;
    const header = record([4, 0x04034b50], ...shared);
    const central = record(
      [4, 0x02014b50],
      [2, 20], // version made by
      ...shared,
      [2, 0], // comment
      [2, 0], // disk
      [2, 0], // internal attributes
      [4, 0], // external attributes
      [4, offset],
    );
    files.push(header, label, body);
    directory.push(central, label);
    offset += header.length + label.length + body.length;
    directorySize += central.length + label.length;
  }
  if (offset + directorySize > MAX_ZIP_BYTES)
    throw new RangeError('The ZIP file would exceed 4 GB.');
  const end = record(
    [4, 0x06054b50],
    [2, 0],
    [2, 0],
    [2, entries.length],
    [2, entries.length],
    [4, directorySize],
    [4, offset],
    [2, 0],
  );
  return [...files, ...directory, end];
}
