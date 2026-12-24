/** Which number goes on which page, and where. `apply.ts` writes them. */
import type { Engine } from '../../workspace/contracts';
import { answer, parsePages, pdfProblem, readSettings } from '../pdf-shared';

export const PAGE_NUMBER_CODES = ['PDF_BAD_PAGES'] as const;

export const FORMATS = {
  plain: '1',
  dashes: '- 1 -',
  page: 'Page 1',
  of: '1 / 9',
  pageOf: 'Page 1 of 9',
} as const;
export type NumberFormat = keyof typeof FORMATS;
export const POSITIONS = {
  'bottom-center': 'Bottom center',
  'bottom-right': 'Bottom right',
  'bottom-left': 'Bottom left',
  'bottom-outer': 'Bottom outer edge',
  'top-center': 'Top center',
  'top-right': 'Top right',
  'top-left': 'Top left',
  'top-outer': 'Top outer edge',
} as const;
export type NumberPosition = keyof typeof POSITIONS;

export interface NumberOptions {
  format: NumberFormat;
  position: NumberPosition;
  /** As typed, for example "2-". Empty numbers every page. */
  pages: string;
  /** The number on the first of these pages. */
  first: number;
  size: number;
  color: string;
}

export const writeNumber = (format: NumberFormat, number: number, last: number) =>
  ({
    plain: `${number}`,
    dashes: `- ${number} -`,
    page: `Page ${number}`,
    of: `${number} / ${last}`,
    pageOf: `Page ${number} of ${last}`,
  })[format];

export type NumberPlan =
  { ok: true; labels: ReadonlyMap<number, string> } | { ok: false; message: string };
/** The text for each page, by page number. */
export function planNumbers(
  count: number,
  { pages, first, format }: Pick<NumberOptions, 'pages' | 'first' | 'format'>,
): NumberPlan {
  const list = parsePages(pages, count);
  if (!list.ok) return list;
  const order = [...new Set(list.pages)].sort((a, b) => a - b);
  const last = first + order.length - 1;
  return {
    ok: true,
    labels: new Map(order.map((page, i) => [page, writeNumber(format, first + i, last)])),
  };
}

/** In points, from the edge to the text. */
export const EDGE = 28;

/** The left end of the baseline. In a book, page 2 lies left, so its outer edge is the left one. */
export function placeNumber(
  position: NumberPosition,
  page: number,
  frame: { width: number; height: number },
  textWidth: number,
  size: number,
): { x: number; y: number } {
  const [edge, side] = position.split('-') as ['top' | 'bottom', string];
  const at = side === 'outer' ? (page % 2 === 0 ? 'left' : 'right') : side;
  return {
    x:
      at === 'left'
        ? EDGE
        : at === 'right'
          ? frame.width - EDGE - textWidth
          : (frame.width - textWidth) / 2,
    y: edge === 'top' ? frame.height - EDGE - size * 0.72 : EDGE,
  };
}

/** `count=5`, `pages=2-`, `first=1` and `format=of`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const count = Number(o['count'] ?? 0);
  const plan = planNumbers(count, {
    pages: o['pages'] ?? '',
    first: Number(o['first'] ?? 1),
    format: (o['format'] ?? 'plain') as NumberFormat,
  });
  if (!plan.ok) return pdfProblem('PDF_BAD_PAGES', plan.message);
  return answer(
    ...Array.from({ length: count }, (_, i) => `Sheet ${i + 1}: ${plan.labels.get(i + 1) ?? '–'}`),
  );
};
