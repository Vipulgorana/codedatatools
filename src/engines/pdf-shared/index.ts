/** Page lists such as "1-3, 5, 8-", shared by the PDF tools. No PDF library here, so pages stay small. */
import type { EngineResult } from '../../workspace/contracts';

export const MAX_PDF_BYTES = 100_000_000;
/** More pages than this in one grid would make most phones run out of memory. */
export const MAX_PDF_PAGES = 1_000;

export type PageList = { ok: true; pages: number[] } | { ok: false; message: string };

/**
 * Pages in the order they are written, counted from 1. `8-` runs to the end and `5-1` counts down.
 * An empty text means every page.
 */
export function parsePages(text: string, count: number): PageList {
  const parts = text.split(/[,;\s]+/).filter(Boolean);
  // "1 - 3" has spaces around the dash.
  const joined = parts.join(',').replace(/,*[-–—],*(?=\d)/g, '-');
  if (!joined) return { ok: true, pages: Array.from({ length: count }, (_, i) => i + 1) };
  const pages: number[] = [];
  for (const part of joined.split(',')) {
    const match = /^(\d{1,6})?(?:([-–—])(\d{1,6})?)?$/.exec(part);
    if (!match || (!match[1] && !match[3]))
      return { ok: false, message: `“${part}” is not a page or a range such as 2-5.` };
    const from = match[1] ? Number(match[1]) : 1;
    const to = match[3] ? Number(match[3]) : match[2] ? count : from;
    const outside = [from, to].find((page) => page < 1 || page > count);
    if (outside !== undefined)
      return {
        ok: false,
        message: `There is no page ${outside}. The PDF has ${count} ${count === 1 ? 'page' : 'pages'}.`,
      };
    const step = from <= to ? 1 : -1;
    for (let page = from; page !== to + step; page += step) pages.push(page);
  }
  return { ok: true, pages };
}

/** The shortest text for a list of pages: 1, 2, 3, 7 becomes "1-3, 7". */
export function describePages(pages: readonly number[]): string {
  const parts: string[] = [];
  for (let i = 0; i < pages.length;) {
    let end = i;
    while (pages[end + 1] === (pages[end] as number) + 1) end++;
    parts.push(end === i ? `${pages[i]}` : `${pages[i]}-${pages[end]}`);
    i = end + 1;
  }
  return parts.join(', ');
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

/** The name of the source without its ending, for the names of new files. */
export const baseName = (name: string) => name.replace(/\.pdf$/i, '') || 'document';

export const pdfProblem = (code: string, message: string): EngineResult => ({
  ok: false,
  diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
});
export const answer = (...lines: string[]): EngineResult => ({
  ok: true,
  output: lines.join('\n'),
  diagnostics: [],
});

/** Settings in the examples: one `name=value` per line, because values can hold spaces. */
export function readSettings(input: string): Record<string, string> {
  return Object.fromEntries(
    input
      .split('\n')
      .map((line) => line.split('='))
      .filter((pair) => pair.length > 1)
      .map(([name = '', ...value]) => [name.trim(), value.join('=').trim()]),
  );
}
