/** The size and position of an image after it was turned or mirrored. */
import type { Engine } from '../../workspace/contracts';
import { MAX_OUTPUT_PIXELS, MAX_OUTPUT_SIDE } from '../image-output';
import { answer, problem, readSettings } from '../settings-shared';

export const ROTATE_IMAGE_CODES = ['ROTATE_TOO_LARGE'] as const;

export const CORNERS = {
  transparent: 'Transparent',
  '#ffffff': 'White',
  '#000000': 'Black',
  cut: 'Cut off',
} as const;
export type Corners = keyof typeof CORNERS;
export const FLIPS = {
  none: 'No',
  horizontal: 'Left to right',
  vertical: 'Top to bottom',
} as const;
export type Flip = keyof typeof FLIPS;

export interface RotatePlan {
  width: number;
  height: number;
  /** For a canvas: where the pixels of the image go. */
  matrix: [number, number, number, number, number, number];
}

/** The largest upright rectangle without empty corners in the middle of a turned one. */
export function innerSize(width: number, height: number, angle: number) {
  const [sin, cos] = [Math.abs(Math.sin(angle)), Math.abs(Math.cos(angle))];
  const [long, short] = [Math.max(width, height), Math.min(width, height)];
  // Either two corners of the result touch the long sides, or all four touch a side each.
  if (short <= 2 * sin * cos * long || Math.abs(sin - cos) < 1e-10) {
    const half = short / 2;
    return width >= height
      ? { width: half / sin, height: half / cos }
      : { width: half / cos, height: half / sin };
  }
  const double = cos * cos - sin * sin;
  return {
    width: (width * cos - height * sin) / double,
    height: (height * cos - width * sin) / double,
  };
}

/** `degrees` clockwise. Mirroring comes first, so "left to right" is meant as the image is seen. */
export function planRotation(
  width: number,
  height: number,
  { degrees, flip, isCut }: { degrees: number; flip: Flip; isCut: boolean },
): RotatePlan | null {
  const turn = ((degrees % 360) + 360) % 360;
  const angle = (turn * Math.PI) / 180;
  const isRight = turn % 90 === 0;
  // Quarter turns are exact, so that no pixel is mixed with its neighbour.
  const [cos, sin] = isRight
    ? [[1, 0, -1, 0][turn / 90] as number, [0, 1, 0, -1][turn / 90] as number]
    : [Math.cos(angle), Math.sin(angle)];
  const box = {
    width: Math.abs(width * cos) + Math.abs(height * sin),
    height: Math.abs(width * sin) + Math.abs(height * cos),
  };
  const size = isCut && !isRight ? innerSize(width, height, angle) : box;
  const [w, h] = [Math.max(1, Math.round(size.width)), Math.max(1, Math.round(size.height))];
  if (w > MAX_OUTPUT_SIDE || h > MAX_OUTPUT_SIDE || w * h > MAX_OUTPUT_PIXELS) return null;
  const [fx, fy] = [flip === 'horizontal' ? -1 : 1, flip === 'vertical' ? -1 : 1];
  const [a, b, c, d] = [cos * fx, sin * fx, -sin * fy, cos * fy];
  return {
    width: w,
    height: h,
    matrix: [
      ...([a, b, c, d] as const),
      w / 2 - (a * width + c * height) / 2,
      h / 2 - (b * width + d * height) / 2,
    ],
  };
}

/** `image=4000x3000`, `degrees=90`, `corners=cut`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number.parseFloat);
  const degrees = Number.parseFloat(o['degrees'] ?? '90');
  const plan = planRotation(width, height, {
    degrees,
    flip: (o['flip'] ?? 'none') as Flip,
    isCut: o['corners'] === 'cut',
  });
  if (!plan)
    return problem('ROTATE_TOO_LARGE', 'The turned image would be too large for a browser.');
  return answer(`Result: ${plan.width} × ${plan.height} px`);
};
