/** Rounded corners and circles. */
import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';

export const SHAPE_CODES = ['SHAPE_NO_RADIUS'] as const;

export const SHAPES = {
  rounded: 'Rounded corners',
  circle: 'Circle',
  oval: 'Oval',
} as const;
export type Shape = keyof typeof SHAPES;

export interface ShapePlan {
  /** The part of the image that is used. */
  crop: { x: number; y: number; width: number; height: number };
  radiusX: number;
  radiusY: number;
}
/** `percent` of the shorter side, up to 50. A circle takes the largest square in the middle. */
export function planShape(width: number, height: number, shape: Shape, percent: number): ShapePlan {
  const whole = { x: 0, y: 0, width, height };
  if (shape === 'circle') {
    const side = Math.min(width, height);
    return {
      crop: {
        x: Math.floor((width - side) / 2),
        y: Math.floor((height - side) / 2),
        width: side,
        height: side,
      },
      radiusX: side / 2,
      radiusY: side / 2,
    };
  }
  if (shape === 'oval') return { crop: whole, radiusX: width / 2, radiusY: height / 2 };
  const radius = (Math.min(width, height) * Math.max(0, Math.min(50, percent))) / 100;
  return { crop: whole, radiusX: radius, radiusY: radius };
}

/** `image=1200x800`, `shape=rounded`, `radius=10`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number.parseFloat);
  const shape = (o['shape'] ?? 'rounded') as Shape;
  const radius = Number(o['radius'] ?? 10);
  if (shape === 'rounded' && !(radius > 0))
    return problem('SHAPE_NO_RADIUS', 'With a radius of 0, the corners stay as they are.');
  const plan = planShape(width, height, shape, radius);
  return answer(
    `Result: ${plan.crop.width} × ${plan.crop.height} px`,
    ...(shape === 'rounded' ? [`Radius: ${Math.round(plan.radiusX)} px`] : []),
  );
};
