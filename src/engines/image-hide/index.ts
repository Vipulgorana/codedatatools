/** Makes a part of an image unreadable: blurred, in large squares, or covered. */
import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';

export const HIDE_CODES = ['HIDE_NO_SIZE'] as const;

export const HIDE_WAYS = {
  blur: 'Blur',
  pixels: 'Large squares',
  black: 'Black box',
} as const;
export type HideWay = keyof typeof HIDE_WAYS;

/** `strength` from 1 to 100 gives blocks in relation to the hidden part, so letters vanish. */
export function blockSize(width: number, height: number, strength: number): number {
  const share = 0.04 + (Math.max(1, Math.min(100, strength)) / 100) * 0.3;
  return Math.max(2, Math.round(Math.min(width, height) * share));
}

/** Gives every square of `block` pixels its average color. */
export function pixelate(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  block: number,
): void {
  for (let top = 0; top < height; top += block)
    for (let left = 0; left < width; left += block) {
      const [right, bottom] = [Math.min(width, left + block), Math.min(height, top + block)];
      const sum = [0, 0, 0, 0];
      for (let y = top; y < bottom; y++)
        for (let x = left; x < right; x++)
          for (let c = 0; c < 4; c++)
            sum[c] = (sum[c] as number) + (data[(y * width + x) * 4 + c] as number);
      const count = (right - left) * (bottom - top);
      const color = sum.map((s) => s / count);
      for (let y = top; y < bottom; y++)
        for (let x = left; x < right; x++) data.set(color, (y * width + x) * 4);
    }
}

/** A running average along rows or columns, so that the radius does not cost time. */
function smooth(
  data: Uint8ClampedArray,
  lines: number,
  length: number,
  step: number,
  next: number,
  radius: number,
): void {
  const line = new Uint8ClampedArray(length * 4);
  for (let n = 0; n < lines; n++) {
    const start = n * next;
    for (let i = 0; i < length; i++)
      line.set(data.subarray((start + i * step) * 4, (start + i * step) * 4 + 4), i * 4);
    for (let c = 0; c < 4; c++) {
      const at = (i: number) => line[Math.max(0, Math.min(length - 1, i)) * 4 + c] as number;
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += at(i);
      for (let i = 0; i < length; i++) {
        data[(start + i * step) * 4 + c] = sum / (2 * radius + 1);
        sum += at(i + radius + 1) - at(i - radius);
      }
    }
  }
}

/**
 * Large squares first and then three box blurs, which come close to a Gaussian one. A blur alone
 * can partly be undone; after the squares the letters are gone.
 */
export function blur(data: Uint8ClampedArray, width: number, height: number, block: number): void {
  const half = Math.max(1, Math.round(block / 2));
  pixelate(data, width, height, block);
  for (let pass = 0; pass < 3; pass++) {
    smooth(data, height, width, 1, width, half);
    smooth(data, width, height, width, 1, half);
  }
}

/** Changes the pixels of the hidden part. */
export function hide(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  way: HideWay,
  strength: number,
): void {
  if (way === 'black') {
    for (let i = 0; i < data.length; i += 4) data.set([0, 0, 0, 255], i);
    return;
  }
  const block = blockSize(width, height, strength);
  if (way === 'pixels') pixelate(data, width, height, block);
  else blur(data, width, height, block);
}

/** `part=300x40`, `strength=50`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 0, height = 0] = (o['part'] ?? '').split('x').map(Number.parseFloat);
  if (!(width >= 1 && height >= 1))
    return problem('HIDE_NO_SIZE', 'Draw a box over the part to hide.');
  return answer(`Squares of ${blockSize(width, height, Number(o['strength'] ?? 50))} px`);
};
