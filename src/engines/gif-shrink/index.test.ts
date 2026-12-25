import { describe, expect, it } from 'vitest';
import { encodeGif } from '../gif-encode';
import { decodeGif, engine, shrinkGif } from './index';

const ctx = { progress: () => undefined };

/** Two frames with many colors, so that the code table grows and resets. */
function animation() {
  const frames = [0, 1].map((n) => {
    const data = new Uint8ClampedArray(90 * 90 * 4);
    for (let i = 0; i < 90 * 90; i++)
      data.set([((i * 7 + n) % 6) * 40, (Math.floor(i / 90) % 6) * 40, (i % 5) * 50, 255], i * 4);
    return { data };
  });
  return { frames, bytes: encodeGif(frames, { width: 90, height: 90, delay: 200, repeat: 0 }) };
}

describe('gif compressor', () => {
  it('reads back the pixels that were written', () => {
    const { frames, bytes } = animation();
    const read = decodeGif(bytes);
    expect(read).toMatchObject({ width: 90, height: 90, repeat: 0 });
    expect(read.frames.map((f) => f.delay)).toEqual([200, 200]);
    expect(read.frames[1]?.data).toEqual(frames[1]?.data);
  });
  it('halves the size, drops frames and keeps the time', () => {
    const made = shrinkGif(animation().bytes, { scale: 0.5, colors: 64, every: 2, tolerance: 0 });
    expect(made).toMatchObject({ width: 45, height: 45, frames: 1, from: 2 });
    expect(decodeGif(made.bytes).frames[0]?.delay).toBe(400);
  });
  it('shows the same pictures when unchanged pixels are left out', () => {
    const { frames, bytes } = animation();
    const made = shrinkGif(bytes, { scale: 1, colors: 256, every: 1, tolerance: 0 });
    expect(decodeGif(made.bytes).frames[1]?.data).toEqual(frames[1]?.data);
  });
  it('refuses other files', () => {
    expect(() => decodeGif(new Uint8Array([1, 2, 3]))).toThrow('GIFSHRINK_NOT_GIF');
    expect(engine('', undefined, ctx).diagnostics[0]?.code).toBe('GIFSHRINK_NOT_GIF');
  });
});
