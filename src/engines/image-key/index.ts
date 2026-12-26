/** Makes one plain color of an image see-through. */
import type { Engine } from '../../workspace/contracts';
import { hexColor } from '../image-border';
import { answer, problem, readSettings } from '../settings-shared';

export const IMAGE_KEY_CODES = ['KEY_BAD_COLOR', 'KEY_NOTHING_FOUND'] as const;

export const KEY_COLORS = {
  corner: 'The color in the corners',
  '#ffffff': 'White',
  '#000000': 'Black',
  '#00ff00': 'Green screen',
  custom: 'Other color',
} as const;

type Color = [number, number, number];
export const rgb = (hex: string): Color => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];

/** The color that most of the four corners share. */
export function cornerColor(data: Uint8ClampedArray, width: number, height: number): Color {
  const corners = [0, width - 1, width * (height - 1), width * height - 1].map((p): Color => [
    data[p * 4] ?? 0,
    data[p * 4 + 1] ?? 0,
    data[p * 4 + 2] ?? 0,
  ]);
  const near = (a: Color, b: Color) => a.every((v, i) => Math.abs(v - (b[i] ?? 0)) <= 16);
  const votes = corners.map((c) => corners.filter((d) => near(c, d)).length);
  return corners[votes.indexOf(Math.max(...votes))] as Color;
}

/**
 * Changes `data` (RGBA) in place and returns how many pixels became see-through. Without
 * `everywhere`, only areas that reach the edge of the image are removed. Kept pixels beside a
 * removed one that are close to the color become half see-through, which smooths the outline.
 */
export function removeColor(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  { color, tolerance, everywhere }: { color: Color; tolerance: number; everywhere: boolean },
): number {
  const limit = (Math.max(0, Math.min(100, tolerance)) * 255) / 100;
  const distance = (p: number) =>
    Math.max(
      Math.abs((data[p * 4] as number) - color[0]),
      Math.abs((data[p * 4 + 1] as number) - color[1]),
      Math.abs((data[p * 4 + 2] as number) - color[2]),
    );
  const matches = (p: number) => data[p * 4 + 3] === 0 || distance(p) <= limit;
  const size = width * height;
  const gone = new Uint8Array(size);
  let count = 0;
  const take = (p: number) => {
    gone[p] = 1;
    count++;
  };
  if (everywhere) {
    for (let p = 0; p < size; p++) if (matches(p)) take(p);
  } else {
    const open: number[] = [];
    const visit = (p: number) => {
      if (gone[p] || !matches(p)) return;
      take(p);
      open.push(p);
    };
    for (let x = 0; x < width; x++) {
      visit(x);
      visit(size - width + x);
    }
    for (let y = 0; y < height; y++) {
      visit(y * width);
      visit(y * width + width - 1);
    }
    while (open.length) {
      const p = open.pop() as number;
      const x = p % width;
      if (x > 0) visit(p - 1);
      if (x < width - 1) visit(p + 1);
      if (p >= width) visit(p - width);
      if (p < size - width) visit(p + width);
    }
  }
  for (let p = 0; p < size; p++) {
    if (gone[p]) data[p * 4 + 3] = 0;
    else if (
      limit > 0 &&
      ((p % width > 0 && gone[p - 1]) ||
        (p % width < width - 1 && gone[p + 1]) ||
        gone[p - width] ||
        gone[p + width])
    ) {
      const share = (distance(p) - limit) / limit;
      if (share < 1) data[p * 4 + 3] = Math.round((data[p * 4 + 3] as number) * share);
    }
  }
  return count;
}

/** `color=#ffffff`, `tolerance=10`, `found=yes`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const color = hexColor(o['color'] ?? '#ffffff');
  if (!color)
    return problem('KEY_BAD_COLOR', 'Write the color as a hex code, for example #00ff00.');
  if (o['found'] === 'no')
    return problem('KEY_NOTHING_FOUND', 'No part of the image has this color.');
  const reach = Math.round((Math.max(0, Math.min(100, Number(o['tolerance'] ?? 10))) * 255) / 100);
  return answer(
    `Removed: ${color}`,
    `Also removed: shades that differ by up to ${reach} of 255 in red, green and blue`,
  );
};
