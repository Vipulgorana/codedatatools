/** Size and place of a text across a page. `apply.ts` writes it. */
import type { Engine } from '../../workspace/contracts';
import { answer, parsePages, pdfProblem, plural, readSettings } from '../pdf-shared';

export const WATERMARK_CODES = ['PDF_NO_TEXT', 'PDF_BAD_PAGES'] as const;

export const LAYOUTS = {
  diagonal: 'Diagonal',
  middle: 'Straight',
  tiles: 'Repeated',
} as const;
export type WatermarkLayout = keyof typeof LAYOUTS;
export const SIZES = { small: 'Small', medium: 'Medium', large: 'Large' } as const;
export type WatermarkSize = keyof typeof SIZES;
const SHARE = { small: 0.4, medium: 0.65, large: 0.88 } as const;
export const MAX_WATERMARK_LENGTH = 120;

export interface WatermarkOptions {
  text: string;
  layout: WatermarkLayout;
  size: WatermarkSize;
  /** From 5 to 100. */
  opacity: number;
  color: string;
  pages: string;
}
type Matrix = [number, number, number, number, number, number];

/**
 * One matrix for each time the text appears. `textWidth` is the width at size 1. The text is never
 * wider than its share of the line it stands on, so short and long texts fit any page.
 */
export function placeWatermark(
  { layout, size }: Pick<WatermarkOptions, 'layout' | 'size'>,
  { width, height }: { width: number; height: number },
  textWidth: number,
): { fontSize: number; matrices: Matrix[] } {
  const at = (fontSize: number, angle: number, x: number, y: number): Matrix => {
    const [cos, sin] = [Math.cos(angle) * fontSize, Math.sin(angle) * fontSize];
    // The middle of the letters lies on x, y.
    const [dx, dy] = [textWidth / 2, 0.35];
    return [cos, sin, -sin, cos, x - cos * dx + sin * dy, y - sin * dx - cos * dy];
  };
  if (layout === 'tiles') {
    const step = Math.min(width, height) * { small: 0.28, medium: 0.4, large: 0.6 }[size];
    const fontSize = Math.min((step * 0.75) / textWidth, step * 0.22);
    const matrices: Matrix[] = [];
    const columns = Math.ceil(width / step) + 1;
    const rows = Math.ceil(height / (step * 0.6)) + 1;
    for (let row = 0; row < rows; row++)
      for (let column = 0; column < columns; column++)
        matrices.push(
          at(fontSize, Math.PI / 6, (column + (row % 2 ? 0 : 0.5)) * step, row * step * 0.6),
        );
    return { fontSize, matrices };
  }
  const angle = layout === 'diagonal' ? Math.atan2(height, width) : 0;
  const line = layout === 'diagonal' ? Math.hypot(width, height) * 0.85 : width;
  const fontSize = Math.min((line * SHARE[size]) / textWidth, Math.min(width, height) * 0.3);
  return { fontSize, matrices: [at(fontSize, angle, width / 2, height / 2)] };
}

export function watermarkProblem(
  text: string,
  pages: string,
  count: number,
): { code: (typeof WATERMARK_CODES)[number]; message: string } | null {
  if (!text.trim())
    return { code: 'PDF_NO_TEXT', message: 'Type the text of the watermark first.' };
  const list = parsePages(pages, count);
  return list.ok ? null : { code: 'PDF_BAD_PAGES', message: list.message };
}

/** `text=DRAFT`, `layout=diagonal`, `size=medium`, `page=210x297 mm`, `count=3`, `pages=1`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const count = Number(o['count'] ?? 1);
  const text = o['text'] ?? '';
  const problem = watermarkProblem(text, o['pages'] ?? '', count);
  if (problem) return pdfProblem(problem.code, problem.message);
  const [width = 210, height = 297] = (o['page'] ?? '210x297')
    .split('x')
    .map((side) => (Number.parseFloat(side) * 72) / 25.4);
  const list = parsePages(o['pages'] ?? '', count);
  // Capital letters of Helvetica are about 0.7 wide on average.
  const { fontSize, matrices } = placeWatermark(
    {
      layout: (o['layout'] ?? 'diagonal') as WatermarkLayout,
      size: (o['size'] ?? 'medium') as WatermarkSize,
    },
    { width, height },
    text.length * 0.7,
  );
  return answer(
    `Text size: about ${Math.round(fontSize)} pt`,
    `On each page: ${plural(matrices.length, 'time')}`,
    `Pages: ${list.ok ? list.pages.length : 0} of ${count}`,
  );
};
