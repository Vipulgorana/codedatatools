/** Chooses the pages to turn. `pdf-document` stores the turn in the new file. */
import type { Engine } from '../../workspace/contracts';
import { answer, describePages, parsePages, pdfProblem, readSettings } from '../pdf-shared';

export const ROTATE_CODES = ['PDF_BAD_PAGES'] as const;

export const TURNS = {
  '90': 'Right (90°)',
  '270': 'Left (90°)',
  '180': 'Upside down (180°)',
} as const;
export const WHICH = {
  all: 'All pages',
  odd: 'Odd pages',
  even: 'Even pages',
  landscape: 'Wide pages',
  portrait: 'Tall pages',
  list: 'Only some pages',
} as const;
export type Which = keyof typeof WHICH;

export interface PageShape {
  width: number;
  height: number;
}
/** The pages to turn, counted from 1. A square page is neither wide nor tall. */
export function planRotation(
  shapes: readonly PageShape[],
  which: Which,
  typed: string,
): { ok: true; pages: number[] } | { ok: false; message: string } {
  if (which === 'list') {
    if (!typed.trim()) return { ok: false, message: 'Type the pages first, for example 2, 5-7.' };
    const list = parsePages(typed, shapes.length);
    return list.ok ? { ok: true, pages: [...new Set(list.pages)].sort((a, b) => a - b) } : list;
  }
  const fits = ({ width, height }: PageShape, page: number) =>
    which === 'all' ||
    (which === 'odd' && page % 2 === 1) ||
    (which === 'even' && page % 2 === 0) ||
    (which === 'landscape' && width > height) ||
    (which === 'portrait' && height > width);
  return {
    ok: true,
    pages: shapes.flatMap((shape, i) => (fits(shape, i + 1) ? [i + 1] : [])),
  };
}

/** `sheets=tall tall wide`, `which=landscape`, `pages=2` and `turn=90`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const shapes = (o['sheets'] ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => (name === 'wide' ? { width: 2, height: 1 } : { width: 1, height: 2 }));
  const plan = planRotation(shapes, (o['which'] ?? 'all') as Which, o['pages'] ?? '');
  if (!plan.ok) return pdfProblem('PDF_BAD_PAGES', plan.message);
  const turn = TURNS[(o['turn'] ?? '90') as keyof typeof TURNS];
  return answer(
    plan.pages.length ? `Turned: page ${describePages(plan.pages)}` : 'Turned: no page',
    `Direction: ${turn}`,
  );
};
