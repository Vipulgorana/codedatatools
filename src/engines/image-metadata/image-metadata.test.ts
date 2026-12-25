import { describe, expect, it } from 'vitest';
import { engine, readExif, removeMetadata, toDegrees } from '.';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const chars = (text: string) => [...text].map((c) => c.charCodeAt(0));
const be = (value: number, size: number) =>
  Array.from({ length: size }, (_, i) => (value >>> ((size - 1 - i) * 8)) & 255);
const entry = (tag: number, type: number, count: number, value: number[]) => [
  ...be(tag, 2),
  ...be(type, 2),
  ...be(count, 4),
  ...value,
  ...Array.from({ length: 4 - value.length }, () => 0),
];
const rationals = (...values: number[]) => values.flatMap((v) => [...be(v, 4), ...be(1, 4)]);

/** A camera name, a turn and a place in Paris. */
function tiff(orientation: number) {
  const main = 8;
  const name = main + 2 + 3 * 12 + 4;
  const gps = name + 6;
  const lat = gps + 2 + 4 * 12 + 4;
  return [
    ...[0x4d, 0x4d, 0, 42, ...be(main, 4)],
    ...be(3, 2),
    ...entry(0x0110, 2, 6, be(name, 4)),
    ...entry(0x0112, 3, 1, be(orientation, 2)),
    ...entry(0x8825, 4, 1, be(gps, 4)),
    ...be(0, 4),
    ...chars('Pixel\0'),
    ...be(4, 2),
    ...entry(1, 2, 2, chars('N\0')),
    ...entry(2, 5, 3, be(lat, 4)),
    ...entry(3, 2, 2, chars('E\0')),
    ...entry(4, 5, 3, be(lat + 24, 4)),
    ...be(0, 4),
    ...rationals(48, 51, 30),
    ...rationals(2, 17, 40),
  ];
}
const segment = (marker: number, body: number[]) => [
  0xff,
  marker,
  ...be(body.length + 2, 2),
  ...body,
];
const scan = [...segment(0xda, [1, 2]), 0x12, 0xff, 0x00, 0xff, 0xd9];
const photo = (orientation: number, after: number[] = []) =>
  new Uint8Array([
    0xff,
    0xd8,
    ...segment(0xe0, [...chars('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...segment(0xe1, [...chars('Exif\0\0'), ...tiff(orientation)]),
    ...segment(0xfe, chars('hello')),
    ...segment(0xdb, [0, 1, 2]),
    ...scan,
    ...after,
  ]);
const holds = (bytes: Uint8Array, text: string) => String.fromCharCode(...bytes).includes(text);

describe('image-metadata', () => {
  it('reads camera and place', () => {
    expect(readExif(new Uint8Array(tiff(6)))).toEqual({
      orientation: 6,
      found: [
        { label: 'Place (GPS)', value: '48.85833, 2.29444' },
        { label: 'Camera', value: 'Pixel' },
      ],
    });
    expect(toDegrees([33, 30, 0], 'S')).toBe(-33.5);
  });
  it('takes them out of a JPEG and leaves the picture as it was', () => {
    const made = removeMetadata(photo(1, chars('MOVIE')));
    expect(made?.found.map((f) => f.label)).toEqual([
      'Place (GPS)',
      'Camera',
      'Comment',
      'Data after the picture',
    ]);
    const bytes = made?.bytes ?? new Uint8Array();
    for (const text of ['Pixel', 'hello', 'Exif', 'MOVIE']) expect(holds(bytes, text)).toBe(false);
    expect([...bytes.subarray(-scan.length)]).toEqual(scan);
    expect(removeMetadata(bytes)?.found).toEqual([]);
  });
  it('keeps the note that turns the picture', () => {
    const made = removeMetadata(photo(6))?.bytes ?? new Uint8Array();
    const at = made.indexOf(0xe1);
    expect(readExif(made.subarray(at + 9))).toEqual({ orientation: 6, found: [] });
    expect(holds(made, 'Pixel')).toBe(false);
  });
  it('takes text and EXIF out of a PNG and a WebP', () => {
    const part = (type: string, body: number[]) => [
      ...be(body.length, 4),
      ...chars(type),
      ...body,
      0,
      0,
      0,
      0,
    ];
    const png = new Uint8Array([
      ...[0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10],
      ...part('IHDR', [1]),
      ...part('tEXt', chars('Author\0Ana')),
      ...part('eXIf', tiff(1)),
      ...part('IDAT', [7]),
      ...part('IEND', []),
    ]);
    const cleanPng = removeMetadata(png);
    expect(cleanPng?.found.map((f) => f.label)).toEqual(['Text: Author', 'Place (GPS)', 'Camera']);
    expect(holds(cleanPng?.bytes ?? png, 'Ana')).toBe(false);
    const le = (v: number) => be(v, 4).reverse();
    const riff = (type: string, body: number[]) => [
      ...chars(type),
      ...le(body.length),
      ...body,
      ...(body.length % 2 ? [0] : []),
    ];
    const inner = [
      ...chars('WEBP'),
      ...riff('VP8X', [0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ...riff('VP8 ', [1, 2, 3]),
      ...riff('EXIF', tiff(1)),
      ...riff('XMP ', chars('<x/>')),
    ];
    const cleanWebp = removeMetadata(new Uint8Array(riff('RIFF', inner)));
    const webp = cleanWebp?.bytes ?? new Uint8Array();
    expect(webp[20]).toBe(0);
    expect(webp.length).toBe(8 + 4 + 18 + 12);
    expect(new DataView(webp.buffer).getUint32(4, true)).toBe(webp.length - 8);
  });
  it('survives files cut off at any byte and refuses other formats', () => {
    const file = photo(6);
    for (let end = 2; end < file.length; end++)
      expect(() => removeMetadata(file.slice(0, end))).not.toThrow();
    expect(removeMetadata(new Uint8Array([0x47, 0x49, 0x46]))).toBeNull();
  });
  it('answers in words', () => {
    expect(run('latitude=48 51 30 N\nlongitude=2 17 40 E')).toMatchObject({
      output: 'As one number each: 48.85833, 2.29444',
    });
    expect(run('latitude=x')).toMatchObject({ diagnostics: [{ code: 'METADATA_NOT_A_PLACE' }] });
  });
});
