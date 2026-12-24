import { deflateSync, inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { crc32 } from '../zip-store';
import { encodePalettePng, quantize } from './index';

const deflate = (data: Uint8Array) => Promise.resolve(new Uint8Array(deflateSync(data)));

/** Reads a palette PNG back to RGBA, straight from the specification and without the engine. */
function decode(file: Uint8Array) {
  const buffer = Buffer.from(file);
  const chunks: Record<string, Buffer> = {};
  for (let at = 8; at < buffer.length;) {
    const length = buffer.readUInt32BE(at);
    const type = buffer.toString('latin1', at + 4, at + 8);
    expect(buffer.readUInt32BE(at + 8 + length), type).toBe(
      crc32(buffer.subarray(at + 4, at + 8 + length)),
    );
    chunks[type] = buffer.subarray(at + 8, at + 8 + length);
    at += length + 12;
  }
  const [header, colors, rows] = [chunks['IHDR'], chunks['PLTE'], chunks['IDAT']];
  if (!header || !colors || !rows) throw new Error('chunk missing');
  const [width, height, depth] = [header.readUInt32BE(0), header.readUInt32BE(4), header[8] ?? 0];
  const raw = inflateSync(rows);
  const stride = Math.ceil((width * depth) / 8) + 1;
  const pixels: number[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const byte = raw[y * stride + 1 + ((x * depth) >> 3)] ?? 0;
      const index = (byte >> (8 - depth - ((x * depth) & 7))) & ((1 << depth) - 1);
      pixels.push(...colors.subarray(index * 3, index * 3 + 3), chunks['tRNS']?.[index] ?? 255);
    }
  return { width, height, depth, pixels, chunks };
}

const gradient = (width: number, height: number) =>
  Uint8Array.from({ length: width * height * 4 }, (_, i) => {
    const [x, y] = [(i >> 2) % width, Math.floor((i >> 2) / width)];
    return [(x * 255) / width, (y * 255) / height, 128, 255][i % 4] ?? 0;
  });

describe('few colors stay exact', () => {
  it.each([
    [2, 1],
    [3, 2],
    [4, 2],
    [5, 4],
    [16, 4],
    [17, 8],
    [256, 8],
  ])('%i colors use %i bits', async (count, depth) => {
    const [width, height] = [33, 11];
    const data = Uint8Array.from({ length: width * height * 4 }, (_, i) => {
      const color = (i >> 2) % count;
      return [color, 255 - color, (color * 7) & 255, color % 3 ? 255 : 100][i % 4] ?? 0;
    });
    const result = quantize(data, width, 256);
    expect(result.reduced).toBe(false);
    const png = decode(await encodePalettePng(width, height, result, deflate));
    expect(png).toMatchObject({ width, height, depth });
    expect(png.pixels).toEqual([...data]);
  });
  it('leaves tRNS out when nothing is transparent', async () => {
    const result = quantize(Uint8Array.of(1, 2, 3, 255), 1, 256);
    const png = decode(await encodePalettePng(1, 1, result, deflate));
    expect(png.chunks['tRNS']).toBeUndefined();
  });
});

describe('many colors are reduced', () => {
  it.each([16, 81, 256])('to at most %i, close to the original on average', (max) => {
    const data = gradient(128, 128);
    const { indices, palette, reduced } = quantize(data, 128, max);
    expect(reduced).toBe(true);
    expect(palette.length / 4).toBeLessThanOrEqual(max);
    expect(new Set(indices).size).toBeGreaterThan(max * 0.8);
    // Dithering keeps the average of an area, so compare blocks of 8 by 8 pixels.
    let worst = 0;
    for (let by = 0; by < 128; by += 8)
      for (let bx = 0; bx < 128; bx += 8)
        for (let c = 0; c < 3; c++) {
          let difference = 0;
          for (let y = by; y < by + 8; y++)
            for (let x = bx; x < bx + 8; x++) {
              const i = y * 128 + x;
              difference += (data[i * 4 + c] ?? 0) - (palette[(indices[i] ?? 0) * 4 + c] ?? 0);
            }
          worst = Math.max(worst, Math.abs(difference / 64));
        }
    expect(worst).toBeLessThan(max === 16 ? 40 : 14);
  });
  it('keeps transparent pixels transparent and solid ones solid', () => {
    const data = gradient(64, 64);
    for (let i = 0; i < 64 * 32; i++) data[i * 4 + 3] = 0;
    const { indices, palette } = quantize(data, 64, 32);
    for (let i = 0; i < 64 * 64; i++)
      expect(palette[(indices[i] ?? 0) * 4 + 3]).toBe(i < 64 * 32 ? 0 : 255);
  });
  it('keeps a large flat area exact beside a photo', () => {
    const data = gradient(64, 64);
    for (let i = 0; i < 64 * 40; i++) data.set([250, 250, 252, 255], i * 4);
    const { indices, palette } = quantize(data, 64, 64);
    const at = (indices[70] ?? 0) * 4;
    expect([...palette.subarray(at, at + 3)]).toEqual([250, 250, 252]);
  });
});
