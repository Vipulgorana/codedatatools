/** Where each picture goes when several become one. */
import type { Engine } from '../../workspace/contracts';
import { MAX_OUTPUT_PIXELS, MAX_OUTPUT_SIDE } from '../image-output';
import { answer, problem, readSettings } from '../settings-shared';

export const JOIN_CODES = ['JOIN_TOO_FEW', 'JOIN_TOO_LARGE'] as const;

export const DIRECTIONS = {
  down: 'One below the other',
  across: 'Side by side',
  grid: 'In a grid',
} as const;
export type Direction = keyof typeof DIRECTIONS;

export interface Size {
  width: number;
  height: number;
}
export interface Placed extends Size {
  x: number;
  y: number;
}
export interface JoinPlan extends Size {
  places: Placed[];
}

/**
 * With `isMatched`, pictures get the width of the narrowest one (or the height, side by side), so
 * that edges line up. Pictures only ever get smaller.
 */
export function planJoin(
  sizes: readonly Size[],
  o: { direction: Direction; columns: number; gap: number; isMatched: boolean },
): JoinPlan | null {
  const columns =
    o.direction === 'down'
      ? 1
      : o.direction === 'across'
        ? sizes.length
        : Math.max(1, Math.min(sizes.length, Math.round(o.columns) || 1));
  const gap = Math.max(0, Math.round(o.gap) || 0);
  const side = o.direction === 'across' ? 'height' : 'width';
  const to = Math.min(...sizes.map((s) => s[side]));
  const scaled = sizes.map(({ width, height }) => {
    const scale = o.isMatched ? to / (side === 'width' ? width : height) : 1;
    return {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
    };
  });
  const rows = Math.ceil(scaled.length / columns);
  const widths = Array.from({ length: columns }, (_, c) =>
    Math.max(0, ...scaled.filter((_, i) => i % columns === c).map((s) => s.width)),
  );
  const heights = Array.from({ length: rows }, (_, r) =>
    Math.max(0, ...scaled.slice(r * columns, (r + 1) * columns).map((s) => s.height)),
  );
  const before = (list: readonly number[], n: number) =>
    list.slice(0, n).reduce((sum, v) => sum + v + gap, 0);
  const width = before(widths, columns) - gap;
  const height = before(heights, rows) - gap;
  if (width > MAX_OUTPUT_SIDE || height > MAX_OUTPUT_SIDE || width * height > MAX_OUTPUT_PIXELS)
    return null;
  const places = scaled.map((size, i) => {
    const [c, r] = [i % columns, Math.floor(i / columns)];
    return {
      ...size,
      x: before(widths, c) + Math.floor(((widths[c] as number) - size.width) / 2),
      y: before(heights, r) + Math.floor(((heights[r] as number) - size.height) / 2),
    };
  });
  return { width, height, places };
}

/** `images=1200x800 600x400`, `direction=down`, `gap=0`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const sizes = [...(o['images'] ?? '').matchAll(/(\d+)x(\d+)/g)].map((m) => ({
    width: Number(m[1]),
    height: Number(m[2]),
  }));
  if (sizes.length < 2) return problem('JOIN_TOO_FEW', 'Add at least two images.');
  const plan = planJoin(sizes, {
    direction: (o['direction'] ?? 'down') as Direction,
    columns: Number(o['columns'] ?? 2),
    gap: Number(o['gap'] ?? 0),
    isMatched: o['match'] !== 'no',
  });
  if (!plan) return problem('JOIN_TOO_LARGE', 'The joined image would be too large for a browser.');
  return answer(`Result: ${plan.width} × ${plan.height} px`);
};
