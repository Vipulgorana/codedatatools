import { describe, expect, it } from 'vitest';
import {
  colorsForQuality,
  engine,
  fitToRange,
  fitToSize,
  MIN_QUALITY,
  sizeRange,
  STRENGTHS,
} from './index';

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

describe('fitToRange', () => {
  it('changes nothing when the best result under the limit is large enough', async () => {
    const { calls, encode } = fakeEncoder(1_000_000);
    expect(await fitToRange(20_000, 200_000, encode)).toEqual({
      found: await fitToSize(200_000, fakeEncoder(1_000_000).encode),
    });
    expect(calls.length).toBeLessThanOrEqual(14);
  });
  it('raises the quality before it adds pixels', async () => {
    // 85 KB at the usual highest quality, 100 KB at the very highest.
    const made = await fitToRange(90_000, 120_000, fakeEncoder(100_000).encode);
    expect(made).toMatchObject({ found: { quality: 1, scale: 1, size: 100_000 } });
  });
  it('enlarges a small image until it is inside both limits', async () => {
    for (const [min, max] of [
      [10_240, 20_000],
      [20_480, 50_000],
      [49_000, 50_000],
    ] as const) {
      const { calls, encode } = fakeEncoder(7000);
      const made = await fitToRange(min, max, encode);
      if (!('found' in made)) throw new Error(made.problem);
      expect(made.found.scale).toBeGreaterThan(1);
      expect(made.found.size).toBeGreaterThanOrEqual(min);
      expect(made.found.size).toBeLessThanOrEqual(max);
      expect(calls.length).toBeLessThanOrEqual(32);
    }
  });
  it('finds a narrow range between two steps of quality', async () => {
    // Like PNG: the size jumps with the quality and moves smoothly with the pixels only.
    const encode = (quality: number, scale: number) =>
      Promise.resolve({
        result: 'image',
        size: Math.round(100_000 * (quality > 0.6 ? 1 : 0.4) * scale ** 2),
      });
    const made = await fitToRange(60_000, 65_000, encode);
    expect('found' in made && made.found.size).toBeGreaterThanOrEqual(60_000);
    expect('found' in made && made.found.size).toBeLessThanOrEqual(65_000);
  });
  it('says which limit cannot be met', async () => {
    const tiny = fakeEncoder(100);
    expect(await fitToRange(500_000, 600_000, tiny.encode)).toEqual({ problem: 'too-small' });
    expect(tiny.calls.length).toBeLessThanOrEqual(32);
    expect(Math.max(...tiny.calls.map(([, scale]) => scale))).toBeLessThanOrEqual(8);
    const fixed = () => Promise.resolve({ result: 'image', size: 900 });
    expect(await fitToRange(50, 100, fixed)).toEqual({ problem: 'too-large' });
    const { calls, encode } = fakeEncoder(7000);
    expect(await fitToRange(20_000, 50_000, encode, 1.2)).toEqual({ problem: 'too-small' });
    expect(Math.max(...calls.map(([, scale]) => scale))).toBeLessThanOrEqual(1.2);
  });
});

it('reads KB so that both ways of counting accept the file', () => {
  expect(sizeRange(20, 50)).toEqual({ min: 20_480, max: 50_000 });
  expect(sizeRange(0, 200)).toEqual({ min: 0, max: 200_000 });
  // 49 x 1,024 is above 50 x 1,000, so only 1,000 leaves room here.
  expect(sizeRange(49, 50)).toEqual({ min: 49_000, max: 50_000 });
  expect(sizeRange(60, 50)).toBeNull();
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
