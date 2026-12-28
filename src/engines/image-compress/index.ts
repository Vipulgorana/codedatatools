/** Finds the settings that bring an image under a chosen file size. Encoding is passed in. */
import type { Engine } from '../../workspace/contracts';
import { parseDocConfigInput } from '../random-shared';

export const COMPRESS_CODES = ['COMPRESS_INVALID_SIZE'] as const;

export const STRENGTHS = {
  light: { label: 'Light', quality: 0.85 },
  medium: { label: 'Medium', quality: 0.7 },
  strong: { label: 'Strong', quality: 0.5 },
} as const;
export type Strength = keyof typeof STRENGTHS;

/** Below this, blocks and smears are easy to see, so the image is made smaller instead. */
export const MIN_QUALITY = 0.3;
const MAX_QUALITY = 0.92;
/** Quality while the pixel size is being lowered. */
const SCALED_QUALITY = 0.6;

/** 1 KB is 1,000 bytes: an upload form that says "max 200 KB" then accepts the file either way. */
export const KILOBYTE = 1000;

/** PNG has no quality setting, only a number of colors. */
export const colorsForQuality = (quality: number) =>
  Math.min(256, Math.round(2 ** (4 + 4.75 * quality)));

export interface Attempt<T> {
  result: T;
  size: number;
  quality: number;
  scale: number;
}

/**
 * The best result of at most `target` bytes. First searches the quality at full size, then lowers
 * the pixel size. `encode` runs at most 14 times. Returns null when even the smallest is too large.
 */
export async function fitToSize<T>(
  target: number,
  encode: (quality: number, scale: number) => Promise<{ result: T; size: number }>,
): Promise<Attempt<T> | null> {
  const attempt = async (quality: number, scale: number): Promise<Attempt<T>> => ({
    ...(await encode(quality, scale)),
    quality,
    scale,
  });

  const high = await attempt(MAX_QUALITY, 1);
  if (high.size <= target) return high;
  const low = await attempt(MIN_QUALITY, 1);
  if (low.size <= target) {
    let best = low;
    let [from, to] = [MIN_QUALITY, MAX_QUALITY];
    for (let i = 0; i < 6; i++) {
      const middle = await attempt((from + to) / 2, 1);
      if (middle.size <= target) [best, from] = [middle, middle.quality];
      else to = middle.quality;
    }
    return best;
  }
  let scale = 1;
  let size = low.size;
  for (let i = 0; i < 6; i++) {
    // File size grows roughly with the number of pixels, so the square root gives the next guess.
    scale *= Math.min(0.9, Math.sqrt(target / size) * 0.97);
    const smaller = await attempt(SCALED_QUALITY, scale);
    if (smaller.size <= target) return smaller;
    size = smaller.size;
  }
  return null;
}

/**
 * The limits of a form in bytes. A form counts a KB as 1,000 or as 1,024 bytes, so the smallest size
 * uses 1,024 where the two limits leave room for it. `null` when no file can meet both.
 */
export function sizeRange(minKb: number, maxKb: number): { min: number; max: number } | null {
  if (minKb > maxKb) return null;
  const max = maxKb * KILOBYTE;
  return { min: minKb * 1024 < max ? minKb * 1024 : minKb * KILOBYTE, max };
}

/** Enlarging further than this only makes a blurred image. */
const MAX_ENLARGE = 8;

/**
 * The best result between `min` and `max` bytes. Where `fitToSize` lands below `min`, the quality goes
 * up to the highest first, and then the image gets more pixels, up to `maxScale` times the width.
 * `encode` runs at most 32 times.
 */
export async function fitToRange<T>(
  min: number,
  max: number,
  encode: (quality: number, scale: number) => Promise<{ result: T; size: number }>,
  maxScale = MAX_ENLARGE,
): Promise<{ found: Attempt<T> } | { problem: 'too-small' | 'too-large' | 'no-match' }> {
  const best = await fitToSize(max, encode);
  if (!best) return { problem: 'too-large' };
  if (best.size >= min) return { found: best };

  let { quality } = best;
  if (best.scale === 1 && quality === MAX_QUALITY) {
    let [from, to] = [MAX_QUALITY, 1];
    let next = 1;
    for (let i = 0; i < 4; i++) {
      const { result, size } = await encode(next, 1);
      if (size >= min && size <= max) return { found: { result, size, quality: next, scale: 1 } };
      if (size < min) from = next;
      else to = next;
      if (from === 1) break;
      next = (from + to) / 2;
    }
    quality = from;
  }

  let [low, high] = [best.scale, Infinity];
  let size = best.size;
  let scale = best.scale;
  const middle = Math.sqrt(min * max);
  const limit = Math.min(maxScale, MAX_ENLARGE);
  for (let i = 0; i < 14; i++) {
    // The file grows roughly with the number of pixels. Between two known sizes, half way is safe.
    const guess = scale * Math.sqrt(middle / size);
    scale = guess > low && guess < high ? guess : high === Infinity ? low * 1.2 : (low + high) / 2;
    if (scale > limit) {
      if (low >= limit) return { problem: 'too-small' };
      scale = limit;
    }
    const made = await encode(quality, scale);
    size = made.size;
    if (size >= min && size <= max) return { found: { ...made, quality, scale } };
    if (size < min) low = scale;
    else high = scale;
  }
  return { problem: low >= limit ? 'too-small' : 'no-match' };
}

/** `image=4000x3000 target=200` gives the space for each pixel at 200 KB. */
export const engine: Engine<unknown> = (input) => {
  const o = parseDocConfigInput(input);
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number);
  const bits = (Number(o['target'] ?? 0) * KILOBYTE * 8) / (width * height);
  if (!Number.isFinite(bits) || bits <= 0)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'COMPRESS_INVALID_SIZE',
          message: 'Enter an image size and a target above 0 KB.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  return {
    ok: true,
    output: `${((width * height) / 1e6).toFixed(1)} million pixels in ${o['target']} KB: ${bits.toFixed(2)} bits for each pixel`,
    diagnostics: [],
  };
};
