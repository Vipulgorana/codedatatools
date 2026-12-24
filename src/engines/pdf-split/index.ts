/** Works out which pages go into which new file. `pdf-document` writes the files. */
import type { Engine } from '../../workspace/contracts';
import { answer, describePages, parsePages, pdfProblem, plural, readSettings } from '../pdf-shared';

export const SPLIT_CODES = ['PDF_BAD_PAGES', 'PDF_UNKNOWN_SPLIT'] as const;

export const SPLITS = {
  extract: 'Pick pages, one file',
  ranges: 'One file per range',
  every: 'Every few pages',
  single: 'Every page on its own',
} as const;
export type SplitMode = keyof typeof SPLITS;
export const MAX_PARTS = 500;

export type SplitPlan = { ok: true; parts: number[][] } | { ok: false; message: string };

/** The page numbers of each new file, counted from 1. */
export function planSplit(
  count: number,
  mode: SplitMode,
  options: { pages: string; every: number },
): SplitPlan {
  let parts: number[][];
  if (mode === 'extract' || mode === 'ranges') {
    if (!options.pages.trim())
      return { ok: false, message: 'Type the pages you want, for example 1-3, 5.' };
    const all = parsePages(options.pages, count);
    if (!all.ok) return all;
    parts =
      mode === 'extract'
        ? [all.pages]
        : options.pages
            .replace(/\s*[-–—]\s*/g, '-')
            .split(/[,;\s]+/)
            .filter(Boolean)
            .flatMap((range) => {
              const list = parsePages(range, count);
              return list.ok ? [list.pages] : [];
            });
  } else {
    const size = mode === 'single' ? 1 : Math.max(1, Math.round(options.every));
    parts = [];
    for (let first = 1; first <= count; first += size)
      parts.push(Array.from({ length: Math.min(size, count - first + 1) }, (_, i) => first + i));
  }
  return parts.length > MAX_PARTS
    ? { ok: false, message: `That would be ${parts.length} files. The limit is ${MAX_PARTS}.` }
    : { ok: true, parts };
}

/** `report-pages-1-3.pdf`. Numbers get leading zeros, so that files sort in the order of the pages. */
export function partName(base: string, pages: readonly number[], count: number): string {
  const width = String(count).length;
  const [first = 1, last = 1] = [pages[0], pages.at(-1)];
  const pad = (page: number) => String(page).padStart(width, '0');
  if (pages.length === 1) return `${base}-page-${pad(first)}.pdf`;
  const isRun = pages.every((page, i) => page === first + i);
  return isRun ? `${base}-pages-${pad(first)}-${pad(last)}.pdf` : `${base}-selected-pages.pdf`;
}

/** `pages=12`, `split=ranges` and `ranges=1-4, 5-12`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const mode = o['split'] ?? 'extract';
  if (!Object.hasOwn(SPLITS, mode))
    return pdfProblem('PDF_UNKNOWN_SPLIT', 'Choose one of the ways to split from the list.');
  const count = Number(o['pages'] ?? 0);
  const plan = planSplit(count, mode as SplitMode, {
    pages: o['ranges'] ?? '',
    every: Number(o['every'] ?? 1),
  });
  if (!plan.ok) return pdfProblem('PDF_BAD_PAGES', plan.message);
  return answer(
    ...plan.parts.map(
      (pages) => `${partName(o['file'] ?? 'document', pages, count)}: page ${describePages(pages)}`,
    ),
    plural(plan.parts.length, 'file'),
  );
};
