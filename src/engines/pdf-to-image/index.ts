/** How large the pictures of PDF pages are. The browser draws them (ADR-078). */
import type { Engine } from '../../workspace/contracts';
import { MAX_OUTPUT_PIXELS, MAX_OUTPUT_SIDE } from '../image-output';
import { answer, parsePages, pdfProblem, plural, readSettings } from '../pdf-shared';

export const PDF_IMAGE_CODES = ['PDF_BAD_PAGES', 'PDF_BAD_RESOLUTION'] as const;

export const RESOLUTIONS = {
  '96': '96 dpi, for a screen',
  '150': '150 dpi, for reading',
  '300': '300 dpi, for print',
} as const;

/** Pixels for a page in points (1/72 inch). Very large pages are drawn as large as a browser can. */
export function pageSize(width: number, height: number, dpi: number) {
  const wanted = dpi / 72;
  const scale = Math.min(
    wanted,
    MAX_OUTPUT_SIDE / Math.max(width, height),
    Math.sqrt(MAX_OUTPUT_PIXELS / (width * height)),
  );
  return {
    scale,
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    isReduced: scale < wanted,
  };
}

export const imageName = (base: string, page: number, count: number, extension: string) =>
  `${base}-page-${String(page).padStart(String(count).length, '0')}.${extension}`;

/** `page=210x297 mm`, `dpi=150`, `count=12` and `pages=1-3`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 0, height = 0] = (o['page'] ?? '210x297').split('x').map(Number.parseFloat);
  const dpi = Number(o['dpi'] ?? 150);
  if (!(dpi >= 36 && dpi <= 600))
    return pdfProblem('PDF_BAD_RESOLUTION', 'The resolution has to be between 36 and 600 dpi.');
  const list = parsePages(o['pages'] ?? '', Number(o['count'] ?? 1));
  if (!list.ok) return pdfProblem('PDF_BAD_PAGES', list.message);
  const size = pageSize((width * 72) / 25.4, (height * 72) / 25.4, dpi);
  return answer(
    `Images: ${plural(list.pages.length, 'file')}`,
    `Size: ${size.width.toLocaleString('en-US')} × ${size.height.toLocaleString('en-US')} px each`,
  );
};
