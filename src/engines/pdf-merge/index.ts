/** Works out what a merged PDF contains. `pdf-document` puts the pages together. */
import type { Engine } from '../../workspace/contracts';
import type { PagePick } from '../pdf-document';
import { answer, describePages, parsePages, pdfProblem, plural, readSettings } from '../pdf-shared';

export const MERGE_CODES = ['PDF_NO_FILES', 'PDF_BAD_PAGES'] as const;
export const MAX_MERGE_FILES = 50;

export interface MergePart {
  name: string;
  count: number;
  /** As typed, for example "1-3". Empty takes every page. */
  pages: string;
}
export type MergePlan =
  { ok: true; picks: PagePick[]; starts: number[] } | { ok: false; part: number; message: string };

/** Every page of the new file in order, and the page on which each part starts. */
export function planMerge(parts: readonly MergePart[]): MergePlan {
  const picks: PagePick[] = [];
  const starts: number[] = [];
  for (const [source, part] of parts.entries()) {
    const list = parsePages(part.pages, part.count);
    if (!list.ok) return { ok: false, part: source, message: list.message };
    starts.push(picks.length + 1);
    for (const page of list.pages) picks.push({ source, page: page - 1 });
  }
  return { ok: true, picks, starts };
}

/** One file per line: `report.pdf=12 pages 1-3`. */
export const engine: Engine<unknown> = (input) => {
  const parts = Object.entries(readSettings(input)).map(([name, value]) => {
    const [, count = '0', pages = ''] = /^(\d+)(?:\s+pages\s+(.*))?$/.exec(value) ?? [];
    return { name, count: Number(count), pages };
  });
  if (parts.length === 0) return pdfProblem('PDF_NO_FILES', 'Add at least one PDF.');
  const plan = planMerge(parts);
  if (!plan.ok) return pdfProblem('PDF_BAD_PAGES', `${parts[plan.part]?.name}: ${plan.message}`);
  return answer(
    ...parts.map((part, i) => {
      const last = (plan.starts[i + 1] ?? plan.picks.length + 1) - 1;
      const own = plan.picks.filter((p) => p.source === i).map((p) => p.page + 1);
      return `Page ${describePages(Array.from({ length: last - (plan.starts[i] ?? 1) + 1 }, (_, k) => (plan.starts[i] ?? 1) + k))}: ${part.name}, page ${describePages(own)}`;
    }),
    `Total: ${plural(plan.picks.length, 'page')}`,
  );
};
