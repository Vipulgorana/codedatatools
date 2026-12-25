/** Which part of a page stays visible. `apply.ts` writes it. */
import type { Engine } from '../../workspace/contracts';
import type { Box } from '../../workspace/boxes';
import { answer, pdfProblem, readSettings } from '../pdf-shared';

export const CROP_CODES = ['PDF_NOTHING_LEFT'] as const;

/** Millimetres to take away on each side. */
export interface Margins {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export const MM = 72 / 25.4;
/** At least this much of a page has to stay, in millimetres. */
const LEAST = 5;

export const marginsOf = (box: Box, width: number, height: number): Margins => ({
  left: (box.x * width) / MM,
  top: (box.y * height) / MM,
  right: ((1 - box.x - box.width) * width) / MM,
  bottom: ((1 - box.y - box.height) * height) / MM,
});

/** Null when nothing would be left. The size is in points. */
export function boxOf({ left, top, right, bottom }: Margins, width: number, height: number) {
  const [w, h] = [width / MM, height / MM];
  const side = (value: number) => Math.max(0, value || 0);
  const box: Box = {
    x: side(left) / w,
    y: side(top) / h,
    width: (w - side(left) - side(right)) / w,
    height: (h - side(top) - side(bottom)) / h,
  };
  return box.width * w < LEAST || box.height * h < LEAST ? null : box;
}

export const CROP_PAGES = {
  all: 'All pages',
  this: 'Only this page',
  odd: 'Odd pages',
  even: 'Even pages',
} as const;
export type CropPages = keyof typeof CROP_PAGES;
export const pagesToCrop = (which: CropPages, current: number, count: number): number[] =>
  Array.from({ length: count }, (_, i) => i + 1).filter(
    (page) =>
      which === 'all' ||
      (which === 'this' && page === current) ||
      (which === 'odd' && page % 2 === 1) ||
      (which === 'even' && page % 2 === 0),
  );

/** `page=210x297 mm` and `left`, `top`, `right`, `bottom` in millimetres. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 210, height = 297] = (o['page'] ?? '210x297').split('x').map(Number.parseFloat);
  const side = (name: string) => Number.parseFloat(o[name] ?? '0');
  const margins = {
    left: side('left'),
    top: side('top'),
    right: side('right'),
    bottom: side('bottom'),
  };
  const box = boxOf(margins, width * MM, height * MM);
  if (!box) return pdfProblem('PDF_NOTHING_LEFT', 'Nothing of the page would be left.');
  const mm = (value: number) => String(Math.round(value * 10) / 10);
  return answer(`New page: ${mm(box.width * width)} × ${mm(box.height * height)} mm`);
};
