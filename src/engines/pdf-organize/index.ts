/** Moves, turns and removes entries in a list of pages. The page grid and the examples use it. */
import type { Engine } from '../../workspace/contracts';
import { answer, parsePages, pdfProblem, readSettings } from '../pdf-shared';

export const ORGANIZE_CODES = ['PDF_BAD_PAGES', 'PDF_NO_PAGES_LEFT'] as const;

/** Takes the chosen entries out and puts them in front of the entry that was at `before`. */
export function moveItems<T>(list: readonly T[], chosen: ReadonlySet<T>, before: number): T[] {
  const moved = list.filter((item) => chosen.has(item));
  const head = list.slice(0, before).filter((item) => !chosen.has(item));
  const tail = list.slice(before).filter((item) => !chosen.has(item));
  return [...head, ...moved, ...tail];
}

/** One step earlier or later for every chosen entry, which stay in their order. */
export function stepItems<T>(list: readonly T[], chosen: ReadonlySet<T>, by: -1 | 1): T[] {
  const result = [...list];
  const order = by < 0 ? [...result.keys()] : [...result.keys()].reverse();
  for (const i of order) {
    const [item, other] = [result[i] as T, result[i + by] as T];
    if (i + by < 0 || i + by >= result.length || !chosen.has(item) || chosen.has(other)) continue;
    [result[i], result[i + by]] = [other, item];
  }
  return result;
}

export const turned = (rotation: number, by: number) => (((rotation + by) % 360) + 360) % 360;

/** `pages=6`, `delete=2`, `rotate=3 by 90` and `move=6 to 1`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const count = Number(o['pages'] ?? 0);
  let pages = Array.from({ length: count }, (_, i) => ({ page: i + 1, rotation: 0 }));
  const pick = (text: string) => {
    const list = parsePages(text, count);
    return list.ok ? new Set(pages.filter((p) => list.pages.includes(p.page))) : list.message;
  };
  const [turnPages = '', by = '90'] = (o['rotate'] ?? '').split(/\s+by\s+/);
  const [movePages = '', to = '1'] = (o['move'] ?? '').split(/\s+to\s+/);
  for (const [text, act] of [
    [
      turnPages,
      (set: Set<(typeof pages)[number]>) =>
        set.forEach((p) => (p.rotation = turned(p.rotation, Number(by)))),
    ],
    [
      movePages,
      (set: Set<(typeof pages)[number]>) => (pages = moveItems(pages, set, Number(to) - 1)),
    ],
    [
      o['delete'] ?? '',
      (set: Set<(typeof pages)[number]>) => (pages = pages.filter((p) => !set.has(p))),
    ],
  ] as const) {
    if (!text) continue;
    const chosen = pick(text);
    if (typeof chosen === 'string') return pdfProblem('PDF_BAD_PAGES', chosen);
    act(chosen);
  }
  if (pages.length === 0) return pdfProblem('PDF_NO_PAGES_LEFT', 'A PDF needs at least one page.');
  return answer(
    ...pages.map(
      (p, i) => `${i + 1}. Old page ${p.page}${p.rotation ? `, turned ${p.rotation}°` : ''}`,
    ),
  );
};
