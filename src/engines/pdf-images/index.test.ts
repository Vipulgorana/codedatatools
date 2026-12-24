import { inflateSync, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { IMAGES } from '../../../tests/fixtures/images';
import { buildPdf, engine, filterRows, layoutPage, type PageOptions, type PdfImage } from './index';
import { plainJpeg } from './jpeg';

const jpeg = new Uint8Array(
  Buffer.from(IMAGES.find((i) => i.format === 'jpeg')?.base64 ?? '', 'base64'),
);
const options = (o: Partial<PageOptions> = {}): PageOptions => ({
  page: 'a4',
  orientation: 'auto',
  margin: 'none',
  ...o,
});
const segment = (marker: number, body: Buffer) =>
  Buffer.concat([
    Buffer.from([0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255]),
    body,
  ]);
const withSegment = (marker: number, body: Buffer) =>
  new Uint8Array(Buffer.concat([jpeg.subarray(0, 2), segment(marker, body), jpeg.subarray(2)]));

describe('layoutPage', () => {
  it('turns the page for a wide image and centers it', () => {
    const page = layoutPage(4000, 2000, options());
    expect([page.width, page.height].map(Math.round)).toEqual([842, 595]);
    expect(page.image.x).toBeCloseTo(0);
    expect(page.image.y).toBeCloseTo((page.height - page.image.height) / 2);
    expect(page.image.width / page.image.height).toBeCloseTo(2);
  });
  it('keeps the margin on every side', () => {
    for (const margin of ['none', 'small', 'large'] as const)
      for (const [w, h] of [
        [100, 3000],
        [3000, 100],
        [500, 500],
      ] as const) {
        const page = layoutPage(w, h, options({ margin, orientation: 'portrait', page: 'letter' }));
        const least = { none: 0, small: 28.3, large: 56.6 }[margin];
        expect([page.width, page.height]).toEqual([612, 792]);
        expect(Math.min(page.image.x, page.image.y)).toBeGreaterThanOrEqual(least - 0.001);
        expect(page.image.x + page.image.width).toBeLessThanOrEqual(612 - least + 0.001);
        expect(page.image.y + page.image.height).toBeLessThanOrEqual(792 - least + 0.001);
      }
  });
  it('makes a page in the size of the image, within the limit of readers', () => {
    expect(layoutPage(960, 480, options({ page: 'image' }))).toMatchObject({
      width: 720,
      height: 360,
    });
    expect(layoutPage(50_000, 100, options({ page: 'image' })).width).toBeCloseTo(14_400);
  });
});

describe('plainJpeg', () => {
  it('keeps the picture data and drops the extras', () => {
    const photo = withSegment(0xe1, Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\0SECRET'));
    const plain = plainJpeg(photo);
    expect(plain).toMatchObject({ width: 7, height: 5, components: 3 });
    expect(Buffer.from(plain?.bytes ?? []).includes('SECRET')).toBe(false);
    expect(plain?.bytes).toEqual(plainJpeg(jpeg)?.bytes);
    expect(plain?.bytes.at(-1)).toBe(0xd9);
  });
  it('drops what a phone appends after the picture, and refuses a picture without an end', () => {
    const motion = new Uint8Array(Buffer.concat([jpeg, Buffer.from('MotionPhoto SECRET')]));
    expect(plainJpeg(motion)?.bytes).toEqual(plainJpeg(jpeg)?.bytes);
    expect(plainJpeg(jpeg.slice(0, -2))).toBeNull();
  });
  it('keeps the segment that says how colors are coded', () => {
    const adobe = Buffer.from('Adobe\0d\0\0\0\0\x01');
    expect(Buffer.from(plainJpeg(withSegment(0xee, adobe))?.bytes ?? []).includes('Adobe')).toBe(
      true,
    );
  });
  it.each([
    [
      'rotated',
      withSegment(
        0xe1,
        Buffer.concat([
          Buffer.from('Exif\0\0'),
          Buffer.from('4d4d002a00000008000101120003000000010006000000000000', 'hex'),
        ]),
      ),
    ],
    [
      'rotated, little-endian',
      withSegment(
        0xe1,
        Buffer.concat([
          Buffer.from('Exif\0\0'),
          Buffer.from('49492a0008000000010012010300010000000800000000000000', 'hex'),
        ]),
      ),
    ],
    [
      'with another color profile',
      withSegment(0xe2, Buffer.from('ICC_PROFILE\0\x01\x01 Display P3')),
    ],
    ['cut off', jpeg.slice(0, 40)],
    ['a PNG', Uint8Array.of(0x89, 0x50, 0x4e, 0x47)],
  ])('refuses a file that is %s', (_, bytes) => expect(plainJpeg(bytes)).toBeNull());
  it('accepts an sRGB profile, whose name is UTF-16', () => {
    const profile = Buffer.concat([
      Buffer.from('ICC_PROFILE\0\x01\x01'),
      Buffer.from('sRGB IEC61966-2.1', 'utf16le').swap16(),
    ]);
    expect(plainJpeg(withSegment(0xe2, profile))).not.toBeNull();
  });
  it('refuses CMYK', () => {
    const cmyk = jpeg.slice();
    const at = cmyk.findIndex((v, i) => v === 0xff && cmyk[i + 1] === 0xc0);
    cmyk[at + 9] = 4;
    expect(plainJpeg(cmyk)).toBeNull();
  });
});

it('filters rows so that the PNG rules restore them', () => {
  const [width, height] = [37, 9];
  const data = Uint8Array.from({ length: width * height * 4 }, (_, i) =>
    i % 4 === 3 ? 255 : ((i * i) >> 3) & 255,
  );
  const rows = filterRows(data, width);
  const stride = width * 3 + 1;
  const pixels = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++)
    for (let i = 0; i < stride - 1; i++) {
      const at = y * (stride - 1) + i;
      const before =
        rows[y * stride] === 2 ? (y > 0 ? pixels[at - stride + 1] : 0) : i > 2 ? pixels[at - 3] : 0;
      pixels[at] = (rows[y * stride + 1 + i] ?? 0) + (before ?? 0);
    }
  expect([...pixels]).toEqual([...data.filter((_, i) => i % 4 !== 3)]);
});

it('writes objects where the cross-reference table says, with the right lengths', () => {
  const rows = filterRows(new Uint8Array(4 * 3 * 4).fill(200), 4);
  const images: PdfImage[] = [
    { ...(plainJpeg(jpeg) as NonNullable<ReturnType<typeof plainJpeg>>), coding: 'jpeg' },
    {
      width: 4,
      height: 3,
      components: 3,
      coding: 'zlib',
      bytes: new Uint8Array(deflateSync(rows)),
    },
  ];
  const pdf = Buffer.concat(
    buildPdf(
      images.map((image) => ({ image, layout: layoutPage(image.width, image.height, options()) })),
    ),
  );
  const text = pdf.toString('latin1');
  expect(text).toMatch(/^%PDF-1\.7\n/);
  expect(text).toMatch(/%%EOF\n$/);
  const table = Number(/startxref\n(\d+)\n/.exec(text)?.[1]);
  const lines = text.slice(table).split('\n');
  expect(lines[0]).toBe('xref');
  expect(lines[1]).toBe('0 9');
  expect(lines[2]).toBe('0000000000 65535 f ');
  for (let id = 1; id < 9; id++) {
    const entry = lines[2 + id] ?? '';
    expect(entry).toHaveLength(19); // 20 bytes with the line break
    expect(text.slice(Number(entry.slice(0, 10))).startsWith(`${id} 0 obj\n`)).toBe(true);
  }
  expect(text).toContain('/Kids [3 0 R 6 0 R] ');
  const streams = [...text.matchAll(/\/Length (\d+) >>\nstream\n/g)].map((m) => {
    const start = m.index + m[0].length;
    const end = start + Number(m[1]);
    expect(text.slice(end, end + 11)).toBe('\nendstream\n');
    return pdf.subarray(start, end);
  });
  expect(streams[1]).toEqual(Buffer.from(images[0]?.bytes ?? []));
  expect(new Uint8Array(inflateSync(streams[3] ?? new Uint8Array()))).toEqual(rows);
});

it('describes a page for documentation examples', () => {
  const run = (input: string) => engine(input, undefined, { progress: () => undefined });
  expect(run('image=4032x3024 page=a4 margin=small').output).toBe(
    'Page: 297 × 210 mm\nImage: 253 × 190 mm\nPrint resolution: 404 dpi',
  );
  expect(run('page=a4').diagnostics[0]?.code).toBe('PDF_INVALID_SIZE');
  for (const page of ['a5', 'constructor'])
    expect(run(`image=10x10 page=${page}`).diagnostics[0]?.code).toBe('PDF_UNKNOWN_PAGE');
});
