import { crc32 as nodeCrc32 } from 'node:zlib';
import { expect, it } from 'vitest';
import { buildZip, crc32 } from './index';

const bytes = (text: string) => new TextEncoder().encode(text);
const join = (parts: Uint8Array[]) => Buffer.concat(parts);

it('computes the same checksum as zlib, also over several parts', () => {
  expect(crc32(bytes('123456789'))).toBe(0xcbf43926);
  const data = Uint8Array.from({ length: 5000 }, (_, i) => (i * 7919) & 255);
  expect(crc32(data)).toBe(nodeCrc32(data));
  expect(crc32(data.subarray(0, 99), data.subarray(99))).toBe(nodeCrc32(data));
});

it('writes entries that can be found from the directory at the end', () => {
  const entries = [
    { name: 'a.jpg', bytes: bytes('first') },
    { name: 'größe (2).png', bytes: bytes('') },
  ];
  const zip = join(buildZip(entries, new Date(2026, 11, 24, 13, 5, 30)));
  const end = zip.length - 22;
  expect(zip.readUInt32LE(end)).toBe(0x06054b50);
  expect(zip.readUInt16LE(end + 10)).toBe(2);
  let at = zip.readUInt32LE(end + 16);
  expect(at + zip.readUInt32LE(end + 12)).toBe(end);
  for (const entry of entries) {
    expect(zip.readUInt32LE(at)).toBe(0x02014b50);
    const nameLength = zip.readUInt16LE(at + 28);
    expect(zip.subarray(at + 46, at + 46 + nameLength).toString()).toBe(entry.name);
    const local = zip.readUInt32LE(at + 42);
    expect(zip.readUInt32LE(local)).toBe(0x04034b50);
    expect(zip.readUInt32LE(local + 14)).toBe(nodeCrc32(entry.bytes));
    const start = local + 30 + zip.readUInt16LE(local + 26);
    expect(zip.subarray(start, start + zip.readUInt32LE(local + 18))).toEqual(
      Buffer.from(entry.bytes),
    );
    // 24 December 2026, 13:05:30
    expect(zip.readUInt16LE(local + 12)).toBe((46 << 9) | (12 << 5) | 24);
    expect(zip.readUInt16LE(local + 10)).toBe((13 << 11) | (5 << 5) | 15);
    at += 46 + nameLength;
  }
});
