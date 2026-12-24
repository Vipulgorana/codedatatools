import { describe, expect, it } from 'vitest';
import { colorsForQuality, engine, fitToSize, MIN_QUALITY, STRENGTHS } from './index';

/** An encoder whose file size grows with quality and with the number of pixels. */
function fakeEncoder(fullSize: number) {
  const calls: [number, number][] = [];
  const encode = (quality: number, scale: number) => {
    calls.push([quality, scale]);
    return Promise.resolve({
      result: 'image',
      size: Math.round(fullSize * quality ** 2 * scale ** 2),
    });
  };
  return { calls, encode };
}

describe('fitToSize', () => {
  it('uses high quality when that is small enough', async () => {
    const { calls, encode } = fakeEncoder(1000);
    expect(await fitToSize(5000, encode)).toMatchObject({ quality: 0.92, scale: 1 });
    expect(calls).toHaveLength(1);
  });
  it('comes close to the target without going over it', async () => {
    for (const target of [100_000, 200_000, 500_000, 800_000]) {
      const { calls, encode } = fakeEncoder(1_000_000);
      const best = await fitToSize(target, encode);
      expect(best?.scale).toBe(1);
      expect(best?.size).toBeLessThanOrEqual(target);
      expect(best?.size).toBeGreaterThan(target * 0.9);
      expect(calls.length).toBeLessThanOrEqual(14);
    }
  });
  it('makes the image smaller when the lowest quality is not enough', async () => {
    const { calls, encode } = fakeEncoder(1_000_000);
    const best = await fitToSize(20_000, encode);
    expect(best?.quality).toBeGreaterThan(MIN_QUALITY);
    expect(best?.scale).toBeLessThan(1);
    expect(best?.size).toBeLessThanOrEqual(20_000);
    expect(calls.length).toBeLessThanOrEqual(14);
  });
  it('gives up when the file cannot get small enough', async () => {
    let calls = 0;
    const encode = () => Promise.resolve({ result: ++calls, size: 900 });
    expect(await fitToSize(100, encode)).toBeNull();
    expect(calls).toBeLessThanOrEqual(14);
  });
});

it('maps every strength to a sensible number of PNG colors', () => {
  expect(colorsForQuality(STRENGTHS.light.quality)).toBe(256);
  const counts = [0.3, 0.5, 0.7, 0.85, 0.92].map(colorsForQuality);
  expect(counts).toEqual([...counts].sort((a, b) => a - b));
  expect(Math.min(...counts)).toBeGreaterThan(16);
});

it('works out the space for each pixel', () => {
  const run = (input: string) => engine(input, undefined, { progress: () => undefined });
  expect(run('image=4000x3000 target=200').output).toBe(
    '12.0 million pixels in 200 KB: 0.13 bits for each pixel',
  );
  expect(run('image=0x0 target=200').diagnostics[0]?.code).toBe('COMPRESS_INVALID_SIZE');
  expect(run('target=x').diagnostics[0]?.code).toBe('COMPRESS_INVALID_SIZE');
});
