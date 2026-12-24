/** Several pages on one sheet of paper, or a booklet to fold. `apply.ts` draws them. */
import type { Engine } from '../../workspace/contracts';
import { answer, pdfProblem, plural, readSettings } from '../pdf-shared';

export const SHEET_CODES = ['PDF_UNKNOWN_SHEET'] as const;

const POINTS_PER_MM = 72 / 25.4;
export const SHEETS = {
  '2': '2 pages',
  '4': '4 pages',
  '6': '6 pages',
  '9': '9 pages',
  '16': '16 pages',
  booklet: 'Booklet to fold',
} as const;
export type SheetKind = keyof typeof SHEETS;
export const PAPERS = {
  a4: { label: 'A4', width: 210 * POINTS_PER_MM, height: 297 * POINTS_PER_MM },
  letter: { label: 'US Letter', width: 612, height: 792 },
  a3: { label: 'A3', width: 297 * POINTS_PER_MM, height: 420 * POINTS_PER_MM },
} as const;
export type Paper = keyof typeof PAPERS;

export interface SheetOptions {
  kind: SheetKind;
  paper: Paper;
  /** Down each column first, instead of along each row. */
  isDown: boolean;
  border: boolean;
}
const EDGE = 20;
const GAP = 10;
const SHAPES: Record<SheetKind, readonly (readonly [number, number])[]> = {
  '2': [
    [2, 1],
    [1, 2],
  ],
  '4': [[2, 2]],
  '6': [
    [3, 2],
    [2, 3],
  ],
  '9': [[3, 3]],
  '16': [[4, 4]],
  booklet: [[2, 1]],
};

/** Which page (from 1) stands where. A booklet is filled up with empty places, written as 0. */
export function planSheets(count: number, kind: SheetKind): number[][] {
  if (kind !== 'booklet') {
    const each = Number(kind);
    return Array.from({ length: Math.ceil(count / each) }, (_, i) =>
      Array.from({ length: Math.min(each, count - i * each) }, (_, k) => i * each + k + 1),
    );
  }
  const total = Math.ceil(count / 4) * 4;
  const real = (page: number) => (page <= count ? page : 0);
  return Array.from({ length: total / 2 }, (_, side) => {
    const [low, high] = [real(side + 1), real(total - side)];
    return side % 2 === 0 ? [high, low] : [low, high];
  });
}

export interface Cell {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface SheetLayout {
  width: number;
  height: number;
  cells: Cell[];
}
/** The direction of the paper in which a page like `page` comes out largest. */
export function layoutSheet(
  { kind, paper, isDown }: Pick<SheetOptions, 'kind' | 'paper' | 'isDown'>,
  page: { width: number; height: number },
): SheetLayout {
  const { width: short, height: long } = PAPERS[paper];
  const isBooklet = kind === 'booklet';
  let best: (SheetLayout & { scale: number }) | null = null;
  for (const [columns, rows] of SHAPES[kind])
    for (const [width, height] of isBooklet
      ? [[long, short] as const]
      : [[short, long] as const, [long, short] as const]) {
      // A booklet is folded in the middle, so each half is one page.
      const gap = isBooklet ? 2 * EDGE : GAP;
      const cell = {
        width: (width - 2 * EDGE - (columns - 1) * gap) / columns,
        height: (height - 2 * EDGE - (rows - 1) * gap) / rows,
      };
      const scale = Math.min(cell.width / page.width, cell.height / page.height);
      if (best && best.scale >= scale) continue;
      const cells = Array.from({ length: columns * rows }, (_, i) => {
        const [column, row] = isDown
          ? [Math.floor(i / rows), i % rows]
          : [i % columns, Math.floor(i / columns)];
        return {
          x: EDGE + column * (cell.width + gap),
          y: height - EDGE - (row + 1) * cell.height - row * gap,
          ...cell,
        };
      });
      best = { width, height, cells, scale };
    }
  const { width, height, cells } = best as SheetLayout;
  return { width, height, cells };
}

/** `count=10`, `sheet=booklet`, `paper=a4` and `page=210x297 mm`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const kind = o['sheet'] ?? '2';
  const paper = o['paper'] ?? 'a4';
  if (!Object.hasOwn(SHEETS, kind) || !Object.hasOwn(PAPERS, paper))
    return pdfProblem(
      'PDF_UNKNOWN_SHEET',
      'Choose one of the layouts and paper sizes in the list.',
    );
  const sheets = planSheets(Number(o['count'] ?? 0), kind as SheetKind);
  const isBooklet = kind === 'booklet';
  const name = (page: number) => (page ? String(page) : 'empty');
  return answer(
    ...sheets
      .slice(0, 6)
      .map((pages, i) =>
        isBooklet
          ? `Sheet ${Math.floor(i / 2) + 1}, ${i % 2 ? 'back' : 'front'}: ${pages.map(name).join(' | ')}`
          : `Sheet ${i + 1}: page ${pages.map(name).join(', ')}`,
      ),
    ...(sheets.length > 6 ? ['…'] : []),
    isBooklet
      ? `Paper: ${plural(sheets.length / 2, 'sheet')}, printed on both sides`
      : `Paper: ${plural(sheets.length, 'sheet')}`,
  );
};
