/** Changes the colors of pixels: gray, black and white, sepia, inverted. */
import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';

export const TONE_CODES = ['TONE_NOT_A_COLOR'] as const;

export const TONES = {
  gray: 'Shades of gray',
  bw: 'Only black and white',
  sepia: 'Sepia',
  invert: 'Inverted colors',
} as const;
export type Tone = keyof typeof TONES;
export interface ToneOptions {
  tone: Tone;
  /** From -100 to 100. */
  brightness: number;
  contrast: number;
  /** From 0 to 255: from which brightness on a pixel becomes white. */
  threshold: number;
}

/** How bright a color looks (Rec. 709). Green counts most. */
const light = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Changes `data`, four values for each pixel. The transparency stays. */
export function changeTone(
  data: Uint8ClampedArray,
  { tone, brightness, contrast, threshold }: ToneOptions,
): void {
  const factor = contrast >= 0 ? 1 + (contrast / 100) * 2 : 1 + contrast / 100;
  const shift = brightness * 1.28;
  const level = new Uint8ClampedArray(256).map((_, v) => (v - 128) * factor + 128 + shift);
  // A phone photo has 50 million pixels, so the loop creates nothing and counts in whole numbers
  // (65,536 stands for 1). `data` rounds and caps at 255 by itself.
  for (let i = 0; i < data.length; i += 4) {
    const r = level[data[i] as number] as number;
    const g = level[data[i + 1] as number] as number;
    const b = level[data[i + 2] as number] as number;
    if (tone === 'invert') {
      data[i] = 255 - r;
      data[i + 1] = 255 - g;
      data[i + 2] = 255 - b;
    } else if (tone === 'sepia') {
      data[i] = (25756 * r + 50397 * g + 12386 * b + 32768) >> 16;
      data[i + 1] = (22872 * r + 44958 * g + 11010 * b + 32768) >> 16;
      data[i + 2] = (17826 * r + 34996 * g + 8585 * b + 32768) >> 16;
    } else if (tone === 'gray') {
      data[i] = data[i + 1] = data[i + 2] = (13933 * r + 46871 * g + 4732 * b + 32768) >> 16;
    } else {
      data[i] = data[i + 1] = data[i + 2] = light(r, g, b) >= threshold ? 255 : 0;
    }
  }
}

/** The brightness that separates dark and light pixels best (Otsu's method). */
export function findThreshold(data: Uint8ClampedArray): number {
  const counts = new Float64Array(256);
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.round(
      light(data[i] as number, data[i + 1] as number, data[i + 2] as number),
    );
    counts[value] = (counts[value] as number) + 1;
  }
  const total = data.length / 4;
  const sum = counts.reduce((all, count, value) => all + count * value, 0);
  let [dark, darkSum, best] = [0, 0, -1];
  let [first, last] = [128, 128];
  for (let value = 0; value < 256; value++) {
    dark += counts[value] as number;
    darkSum += (counts[value] as number) * value;
    const bright = total - dark;
    if (dark === 0 || bright === 0) continue;
    const gap = darkSum / dark - (sum - darkSum) / bright;
    const spread = dark * bright * gap * gap;
    if (spread > best * 1.000001) [best, first, last] = [spread, value, value];
    else if (spread >= best * 0.999999) last = value;
  }
  // In the middle of an empty range between the two groups.
  return Math.round((first + last) / 2) + 1;
}

/** `color=#c8102e`, `tone=gray`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(o['color'] ?? '');
  if (!match) return problem('TONE_NOT_A_COLOR', 'Write the color as six digits, like #c8102e.');
  const data = new Uint8ClampedArray([
    ...match.slice(1).map((part) => Number.parseInt(part, 16)),
    255,
  ]);
  changeTone(data, {
    tone: (o['tone'] ?? 'gray') as Tone,
    brightness: Number(o['brightness'] ?? 0),
    contrast: Number(o['contrast'] ?? 0),
    threshold: Number(o['threshold'] ?? 128),
  });
  const hex = [...data.subarray(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
  return answer(`Becomes: #${hex}`);
};
