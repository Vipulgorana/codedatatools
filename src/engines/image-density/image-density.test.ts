import { describe, expect, it } from 'vitest';
import { chunk } from '../png-palette';
import { engine, readDensity, writeDensity } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const bytes = (...parts: (readonly number[] | Uint8Array)[]) =>
  new Uint8Array(parts.flatMap((part) => [...part]));
const written = (file: Uint8Array, dpi: number) => {
  const made = writeDensity(file, dpi);
  if (!made) throw new Error('Not written');
  return made;
};
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const png = bytes(
  PNG,
  chunk('IHDR', new Uint8Array(13)),
  chunk('IDAT', new Uint8Array([1, 2, 3])),
  chunk('IEND', new Uint8Array(0)),
);
const pixels = [0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9];
const jfif = (unit: number, value: number) => [
  ...[0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, unit],
  ...[value >> 8, value & 255, value >> 8, value & 255, 0, 0],
];
/** EXIF, big endian, with XResolution 180/1 and pixels per inch. */
const exif = [
  ...[0xff, 0xe1, 0, 2 + 6 + 8 + 2 + 24 + 4 + 8, 0x45, 0x78, 0x69, 0x66, 0, 0],
  ...[0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 2],
  ...[0x01, 0x1a, 0, 5, 0, 0, 0, 1, 0, 0, 0, 38],
  ...[0x01, 0x28, 0, 3, 0, 0, 0, 1, 0, 2, 0, 0],
  ...[0, 0, 0, 0, 0, 0, 0, 180, 0, 0, 0, 1],
];

describe('image-density', () => {
  it('writes one pHYs part into a PNG and leaves the rest alone', () => {
    expect(readDensity(png)).toBeNull();
    const first = written(png, 300);
    expect(readDensity(first)).toBeCloseTo(300, 1);
    const second = written(first, 72);
    expect(second.length).toBe(first.length);
    expect(readDensity(second)).toBeCloseTo(72, 1);
    expect([...second.subarray(-27)]).toEqual([...png.subarray(-27)]);
  });
  it('changes both places in a JPEG', () => {
    const file = bytes([0xff, 0xd8], jfif(1, 96), exif, pixels);
    expect(readDensity(file)).toBe(96);
    const made = written(file, 300);
    expect(made.length).toBe(file.length);
    expect(readDensity(made)).toBe(300);
    expect(readDensity(bytes([0xff, 0xd8], made.subarray(20)))).toBe(300);
    expect([...made.subarray(-pixels.length)]).toEqual(pixels);
  });
  it('reads EXIF and pixels per centimeter, and adds the note when a JPEG has none', () => {
    expect(readDensity(bytes([0xff, 0xd8], exif, pixels))).toBe(180);
    expect(readDensity(bytes([0xff, 0xd8], jfif(2, 100), pixels))).toBe(254);
    expect(readDensity(bytes([0xff, 0xd8], jfif(0, 1), pixels))).toBeNull();
    const plain = bytes([0xff, 0xd8], pixels);
    expect(readDensity(plain)).toBeNull();
    expect(readDensity(written(plain, 600))).toBe(600);
  });
  it('survives cut off files and other formats', () => {
    const file = bytes([0xff, 0xd8], jfif(1, 96), exif);
    for (let end = 2; end < file.length; end++)
      expect(() => writeDensity(file.slice(0, end), 300)).not.toThrow();
    expect(writeDensity(new Uint8Array([1, 2, 3]), 300)).toBeNull();
  });
  it('answers in words', () => {
    expect(run('image=3000x2000\ndpi=300')).toMatchObject({
      ok: true,
      output: 'Printed at 100%: 254 × 169 mm (10.0 × 6.7 in)',
    });
    expect(run('image=3000x2000\ndpi=x')).toMatchObject({
      diagnostics: [{ code: 'DENSITY_NO_NUMBER' }],
    });
  });
});
