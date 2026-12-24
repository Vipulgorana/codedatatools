import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from '@cantoo/pdf-lib';
import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { openPdf, savePdf } from '../pdf-document';
import { shrinkImages, tidy, withoutNotes, type EncodeImage, type ImageSource } from './apply';
import { engine, LADDER, LEVELS, PAGE_LADDER, PDF_COMPRESS_CODES, targetSize } from './index';
import { undoPredictor } from './pixels';

const n = (name: string) => PDFName.of(name);

/** A page of 720 × 720 points (10 inches) with one image that fills it. */
async function pageWith(entries: Record<string, unknown>, data: Uint8Array) {
  const document = await PDFDocument.create();
  const page = document.addPage([720, 720]);
  const { context } = document;
  const image = context.stream(data, {
    Type: 'XObject',
    Subtype: 'Image',
    BitsPerComponent: 8,
    ...entries,
  } as Parameters<typeof context.stream>[1]);
  const ref = context.register(image);
  page.node.setXObject(n('Im'), ref);
  return { document: await openPdf(await document.save()) };
}
function imageIn(document: PDFDocument) {
  const images = document.context
    .enumerateIndirectObjects()
    .map(([, object]) => object)
    .filter((o): o is PDFRawStream => o instanceof PDFRawStream)
    .filter((o) => o.dict.lookup(n('Subtype')) === n('Image'));
  const [image] = images;
  if (!image) throw new Error('no image');
  const number = (key: string) => {
    const value = image.dict.lookup(n(key));
    return value instanceof PDFNumber ? value.asNumber() : null;
  };
  return {
    count: images.length,
    size: [number('Width'), number('Height')],
    filter: image.dict.lookup(n('Filter'))?.toString(),
    space: image.dict.lookup(n('ColorSpace'))?.toString(),
    bytes: image.getContents(),
  };
}
/** Stands in for the canvas of the worker and notes what it was given. */
function recorder() {
  const seen: { source: ImageSource; size: { width: number; height: number }; quality: number }[] =
    [];
  const encode: EncodeImage = (source, size, quality) => {
    seen.push({ source, size, quality });
    return Promise.resolve(new Uint8Array([0xff, 0xd8, 1, 2, 3]));
  };
  return { seen, encode };
}
/** Bytes that hardly compress, the same in every run. */
function noise(length: number): Uint8Array {
  let state = 42;
  return Uint8Array.from({ length }, () => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return state >>> 24;
  });
}

const run = (input: string) => engine(input, undefined, { progress: () => undefined });

describe('pdf-compress', () => {
  it('reduces an image to the pixels that its page needs', async () => {
    const { document } = await pageWith(
      { Width: 2000, Height: 100, ColorSpace: 'DeviceRGB', Filter: 'FlateDecode' },
      deflateSync(noise(600_000)),
    );
    const { seen, encode } = recorder();
    expect(await shrinkImages(document, LEVELS.medium, encode)).toEqual({ images: 1, changed: 1 });
    expect(seen).toMatchObject([
      { source: { kind: 'pixels', width: 2000, height: 100 }, quality: LEVELS.medium.quality },
    ]);
    expect(seen[0]?.size).toEqual({ width: 1500, height: 75 });
    const { source } = seen[0] as (typeof seen)[number];
    if (source.kind !== 'pixels') throw new Error('expected pixels');
    expect([...source.data.subarray(0, 8)]).toEqual([
      ...noise(3),
      255,
      ...noise(6).subarray(3),
      255,
    ]);
    const after = imageIn(await openPdf(await savePdf(document)));
    expect(after).toMatchObject({ size: [1500, 75], filter: '/DCTDecode', space: '/DeviceRGB' });
    expect([...after.bytes]).toEqual([0xff, 0xd8, 1, 2, 3]);
  });

  it('expands gray and palette images', async () => {
    const gray = await pageWith(
      { Width: 100, Height: 100, ColorSpace: 'DeviceGray', Filter: 'FlateDecode' },
      deflateSync(noise(10_000)),
    );
    const first = recorder();
    await shrinkImages(gray.document, LEVELS.light, first.encode);
    expect(first.seen[0]?.source).toMatchObject({ kind: 'pixels', width: 100, height: 100 });
    const pixels = (first.seen[0]?.source as { data: Uint8ClampedArray }).data;
    expect([...pixels.subarray(4, 8)]).toEqual([noise(2)[1], noise(2)[1], noise(2)[1], 255]);
  });

  it('leaves images alone that would not come out right', async () => {
    const data = deflateSync(noise(40_000));
    const base = { Width: 100, Height: 100, ColorSpace: 'DeviceCMYK', Filter: 'FlateDecode' };
    for (const entries of [
      base,
      { ...base, ColorSpace: 'DeviceRGB', Mask: [0, 0, 0, 0, 0, 0] },
      { ...base, ColorSpace: 'DeviceGray', Decode: [1, 0] },
      { ...base, ColorSpace: 'DeviceRGB', Filter: 'JBIG2Decode' },
      { ...base, ColorSpace: 'DeviceRGB', Width: 20, Height: 20 },
    ]) {
      const { document } = await pageWith(entries, data);
      const { seen, encode } = recorder();
      expect(await shrinkImages(document, LEVELS.strong, encode)).toEqual({
        images: 1,
        changed: 0,
      });
      expect(seen, JSON.stringify(entries)).toEqual([]);
    }
  });

  it('keeps an image when the new one is not smaller', async () => {
    const { document } = await pageWith(
      { Width: 100, Height: 100, ColorSpace: 'DeviceRGB', Filter: 'FlateDecode' },
      deflateSync(noise(30_000)),
    );
    const before = imageIn(document);
    const same: EncodeImage = () => Promise.resolve(before.bytes.slice());
    expect((await shrinkImages(document, LEVELS.light, same)).changed).toBe(0);
    expect(imageIn(document)).toEqual(before);
  });

  it('stores equal data once and packs what was plain', async () => {
    const document = await PDFDocument.create();
    const { context } = document;
    for (let i = 0; i < 3; i++) {
      const page = document.addPage([200, 200]);
      const image = context.stream(new Uint8Array([...noise(15_000), ...noise(15_000)]), {
        Type: 'XObject',
        Subtype: 'Image',
        Width: 100,
        Height: 100,
        BitsPerComponent: 8,
        ColorSpace: 'DeviceRGB',
      });
      page.node.setXObject(n('Im'), context.register(image));
    }
    const before = (await savePdf(document)).length;
    await tidy(document);
    const refs = document
      .getPages()
      .map((p) => p.node.Resources()?.lookup(n('XObject'))?.toString());
    expect(new Set(refs).size).toBe(1);
    expect(before).toBeGreaterThan(90_000);
    expect(imageIn(document).filter).toBe('/FlateDecode');
  });

  it('undoes PNG and TIFF rows', () => {
    // Two rows of three bytes each: "Sub" and "Up".
    const png = new Uint8Array([1, 10, 5, 5, 2, 1, 1, 1]);
    expect([...(undoPredictor(png, { predictor: 15, colors: 1, columns: 3 }) ?? [])]) //
      .toEqual([10, 15, 20, 11, 16, 21]);
    const tiff = new Uint8Array([10, 5, 5]);
    expect([...(undoPredictor(tiff, { predictor: 2, colors: 1, columns: 3 }) ?? [])]) //
      .toEqual([10, 15, 20]);
  });

  it('removes notes from a JPEG but not how its colors are coded', () => {
    const jpeg = [
      ...[0xff, 0xd8, 0xff, 0xe1, 0, 4, 65, 66],
      ...[0xff, 0xee, 0, 4, 1, 2, 0xff, 0xda, 0, 2, 9, 9],
    ];
    expect([...withoutNotes(new Uint8Array(jpeg))]).toEqual([
      ...[0xff, 0xd8, 0xff, 0xee, 0, 4, 1, 2, 0xff, 0xda, 0, 2, 9, 9],
    ]);
  });

  it('gets stronger with every step', () => {
    for (const ladder of [LADDER, PAGE_LADDER])
      for (const [i, step] of ladder.entries()) {
        const last = ladder[i - 1];
        if (last) expect(step.dpi).toBeLessThan(last.dpi);
        if (last) expect(step.quality).toBeLessThan(last.quality);
      }
    expect(targetSize(100, 50, 720, 96)).toEqual({ width: 100, height: 50 });
  });

  it('answers for the examples of the page and documents every code', () => {
    expect(run('image=4000x3000\npage=297 mm\nlevel=medium')).toMatchObject({
      ok: true,
      output: 'Image: 1754 × 1315 px\nPixels kept: 19%\nJPEG quality: 70',
    });
    const result = run('level=max');
    expect(result.diagnostics[0]?.code).toBe(PDF_COMPRESS_CODES[0]);
  });
});
