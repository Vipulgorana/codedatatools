import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';

export const COLLAGE_CODES = ['COLLAGE_TOO_FEW'] as const;

export const SHAPES = {
  square: { label: 'Square (1:1)', width: 2000, height: 2000 },
  portrait: { label: 'Portrait (4:5)', width: 1600, height: 2000 },
  story: { label: 'Story (9:16)', width: 1080, height: 1920 },
  wide: { label: 'Wide (16:9)', width: 1920, height: 1080 },
} as const;
export type Shape = keyof typeof SHAPES;

export interface Cell {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Splits the picture into rows that hold the photos. A row with fewer photos gives each one more
 * width, so no cell stays empty.
 */
export function planCollage(
  count: number,
  o: { shape: Shape; columns: number; gap: number },
): { width: number; height: number; cells: Cell[] } {
  const { width, height } = SHAPES[o.shape];
  const auto = Math.round(Math.sqrt((count * width) / height));
  const columns = Math.max(1, Math.min(count, Math.round(o.columns) || auto || 1));
  const gap = Math.max(0, Math.min(100, Math.round(o.gap) || 0));
  const rows = Math.ceil(count / columns);
  const edge = (size: number, parts: number, i: number) =>
    Math.round(gap + (i * (size - gap)) / parts);
  const cells: Cell[] = [];
  for (let row = 0; row < rows; row++) {
    const inRow = Math.floor(count / rows) + (row < count % rows ? 1 : 0);
    const y = edge(height, rows, row);
    for (let i = 0; i < inRow; i++) {
      const x = edge(width, inRow, i);
      cells.push({
        x,
        y,
        width: edge(width, inRow, i + 1) - gap - x,
        height: edge(height, rows, row + 1) - gap - y,
      });
    }
  }
  return { width, height, cells };
}

/** `photos=4`, `shape=square`, `gap=20`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const count = Math.round(Number(o['photos']));
  if (!(count >= 2)) return problem('COLLAGE_TOO_FEW', 'Add at least two photos.');
  const shape = Object.hasOwn(SHAPES, o['shape'] ?? '') ? (o['shape'] as Shape) : 'square';
  const plan = planCollage(Math.min(count, 30), {
    shape,
    columns: Number(o['columns'] ?? 0),
    gap: Number(o['gap'] ?? 20),
  });
  return answer(`Collage of ${plan.cells.length} photos, ${plan.width} × ${plan.height} px`);
};
