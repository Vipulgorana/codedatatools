/** Cuts an image into a grid of pieces. */
import type { Engine } from '../../workspace/contracts';
import { answer, plural, problem, readSettings } from '../settings-shared';

export const SPLIT_CODES = ['SPLIT_NOTHING_TO_CUT'] as const;

export const MAX_PIECES = 100;

export interface Piece {
  row: number;
  column: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Row by row. No pixel is lost or used twice, so sizes can differ by one. */
export function gridPieces(width: number, height: number, columns: number, rows: number): Piece[] {
  const whole = (n: number, most: number) => Math.max(1, Math.min(most, Math.round(n) || 1));
  const [across, down] = [whole(columns, width), whole(rows, height)];
  const pieces: Piece[] = [];
  for (let row = 0; row < down; row++)
    for (let column = 0; column < across; column++) {
      const x = Math.round((column * width) / across);
      const y = Math.round((row * height) / down);
      pieces.push({
        row: row + 1,
        column: column + 1,
        x,
        y,
        width: Math.round(((column + 1) * width) / across) - x,
        height: Math.round(((row + 1) * height) / down) - y,
      });
    }
  return pieces;
}

/** `image=3240x1080`, `columns=3`, `rows=1`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number.parseFloat);
  const pieces = gridPieces(width, height, Number(o['columns'] ?? 2), Number(o['rows'] ?? 1));
  const [first] = pieces;
  if (pieces.length < 2 || !first || pieces.length > MAX_PIECES)
    return problem('SPLIT_NOTHING_TO_CUT', `Choose between 2 and ${MAX_PIECES} pieces.`);
  return answer(`${plural(pieces.length, 'piece')} of about ${first.width} × ${first.height} px`);
};
