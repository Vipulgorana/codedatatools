/**
 * Deterministic tool search (ADR-006 — no fuzzy library). Pure functions, shared by the command
 * palette and the /tools filter.
 *
 * Normalisation: Unicode NFKD, diacritics removed, lower-case, every non-alphanumeric run → one
 * space. Multi-term queries are AND: every term must match the record somewhere (term = prefix of
 * a word). The record's score is the best tier that the WHOLE query satisfies:
 *   100 exact name · 90 name prefix · 80 exact alias · 75 alias prefix · 70 all terms prefix name
 *   words · 60 all terms prefix alias words · 40 all terms in name+category words
 *   · 30 all terms anywhere (name, aliases, categories, description)
 * Ties: featured tools first, then the shorter name, then alphabetical (en).
 *
 * Only when that finds nothing, two wider steps follow (ADR-101): first the same search without
 * filler words ("format json online"), then one that forgives misspellings and misplaced spaces
 * ("jason formater", "base 64"). Hits of the last step are marked `loose`.
 */

export interface SearchRecord {
  id: string;
  name: string;
  path: string;
  description: string;
  aliases: readonly string[];
  categories: readonly string[];
  /** Left out unless true. Featured tools win a tie, so "json" lists the main JSON tools first. */
  featured?: boolean;
  /** Everyday words for the job, each with the tool's place among those that do it (ADR-128). */
  tasks?: readonly { phrase: string; place: number }[];
}

export interface SearchHit<T extends SearchRecord = SearchRecord> {
  record: T;
  score: number;
  /** Alias that matched (shown as "Alias: …" like the Stitch palette), if the match came from one. */
  alias?: string | undefined;
  /** Found only by forgiving a misspelling or a misplaced space. */
  loose?: boolean;
}

const DIACRITICS = /[̀-ͯ]/g;

export function normalize(text: string): string {
  return text
    .normalize('NFKD')
    .replace(DIACRITICS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function terms(query: string): string[] {
  const n = normalize(query);
  return n ? n.split(' ') : [];
}

const words = (text: string) => normalize(text).split(' ').filter(Boolean);
const allPrefix = (qs: readonly string[], ws: readonly string[]) =>
  qs.every((q) => ws.some((w) => w.startsWith(q)));

interface Prepared<T extends SearchRecord> {
  record: T;
  name: string;
  nameWords: string[];
  aliases: { raw: string; norm: string; words: string[] }[];
  categoryWords: string[];
  allWords: string[];
}

/** Precompute normalised fields once per index (cheap to re-run per keystroke afterwards). */
export function prepare<T extends SearchRecord>(records: readonly T[]): Prepared<T>[] {
  return records.map((record) => {
    const aliases = record.aliases.map((raw) => ({ raw, norm: normalize(raw), words: words(raw) }));
    const nameWords = words(record.name);
    const categoryWords = record.categories.flatMap(words);
    return {
      record,
      name: normalize(record.name),
      nameWords,
      aliases,
      categoryWords,
      allWords: [
        ...nameWords,
        ...aliases.flatMap((a) => a.words),
        ...categoryWords,
        ...words(record.description),
      ],
    };
  });
}

function scoreOne<T extends SearchRecord>(
  p: Prepared<T>,
  q: string,
  qs: string[],
): SearchHit<T> | null {
  const hit = (score: number, alias?: string): SearchHit<T> => ({ record: p.record, score, alias });
  if (p.name === q) return hit(100);
  if (p.name.startsWith(q)) return hit(90);
  const exactAlias = p.aliases.find((a) => a.norm === q);
  if (exactAlias) return hit(80, exactAlias.raw);
  const prefixAlias = p.aliases.find((a) => a.norm.startsWith(q));
  if (prefixAlias) return hit(75, prefixAlias.raw);
  if (allPrefix(qs, p.nameWords)) return hit(70);
  const wordAlias = p.aliases.find((a) => allPrefix(qs, a.words));
  if (wordAlias) return hit(60, wordAlias.raw);
  if (allPrefix(qs, [...p.nameWords, ...p.categoryWords])) return hit(40);
  if (allPrefix(qs, p.allWords)) return hit(30);
  return null;
}

/** Words people add around a task. They are dropped only when the full query finds nothing. */
const FILLER = new Set(
  (
    'a an the my your this to from into in of for with and or by how do does can i is it me what ' +
    'online free tool tools app website site best simple quick easy fast convert change make ' +
    'two between file files'
  ).split(' '),
);
/** "50kb": a limit is a setting of the tool, not part of its name. */
const AMOUNT = /^\d+(kb|mb|gb|px|dpi|cm|mm)$/;

/** Wrong letters forgiven in a word of this length. Short words are too alike to forgive any. */
const allowance = (length: number): number => (length < 4 ? 0 : length < 8 ? 1 : 2);

/**
 * Fewest edits (insert, delete, replace, swap two neighbours) that turn `typed` into `word` or into
 * the beginning of `word`, or Infinity when that takes more than `max`.
 */
function prefixDistance(typed: string, word: string, max: number): number {
  if (word.length < typed.length - max) return Infinity;
  const target = word.slice(0, typed.length + max);
  let before: number[] = [];
  let last = Array.from({ length: target.length + 1 }, (_, i) => i);
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    for (let j = 1; j <= target.length; j++) {
      const same = typed[i - 1] === target[j - 1];
      let cost = Math.min(
        (last[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (last[j - 1] ?? 0) + (same ? 0 : 1),
      );
      if (i > 1 && j > 1 && typed[i - 1] === target[j - 2] && typed[i - 2] === target[j - 1])
        cost = Math.min(cost, (before[j - 2] ?? 0) + 1);
      row.push(cost);
    }
    before = last;
    last = row;
  }
  const best = Math.min(...last);
  return best <= max ? best : Infinity;
}

/** Edits needed for every term to begin some word of one text, or Infinity. */
function looseDistance(qs: readonly string[], ws: readonly string[]): number {
  let total = 0;
  for (const q of qs) {
    const max = allowance(q.length);
    let best = Infinity;
    for (const w of ws) {
      if (w.startsWith(q)) best = 0;
      else if (max > 0 && best > 0) best = Math.min(best, prefixDistance(q, w, max));
      if (best === 0) break;
    }
    total += best;
    if (total === Infinity) return total;
  }
  return total;
}

/** Name before alias, fewer edits first. Scores stay below every tier of the strict search. */
function scoreLoose<T extends SearchRecord>(
  p: Prepared<T>,
  qs: string[],
): SearchHit<T> | undefined {
  const joined = qs.join('');
  const spaced = (norm: string) => norm.replaceAll(' ', '').startsWith(joined);
  if (spaced(p.name)) return { record: p.record, score: 29, loose: true };
  const spacedAlias = p.aliases.find((a) => spaced(a.norm));
  if (spacedAlias) return { record: p.record, score: 28, alias: spacedAlias.raw, loose: true };
  let best: SearchHit<T> | undefined;
  const offer = (distance: number, base: number, alias?: string) => {
    const score = base - 2 * distance;
    if (distance !== Infinity && score > (best?.score ?? 0))
      best = { record: p.record, score, alias, loose: true };
  };
  offer(looseDistance(qs, p.nameWords), 27);
  for (const a of p.aliases) offer(looseDistance(qs, a.words), 26, a.raw);
  return best;
}

/** A job in everyday words. It ranks below every match of the name and above a category match. */
function scoreTask<T extends SearchRecord>(
  p: Prepared<T>,
  qs: readonly string[],
): SearchHit<T> | null {
  // "a" and "50kb" are left out; two words at least, or "json" would count as a job.
  const kept = qs.filter((t) => !FILLER.has(t) && !AMOUNT.test(t));
  const asked = kept.length >= 2 ? kept : qs;
  if (asked.length < 2) return null;
  const places = (p.record.tasks ?? [])
    .filter((task) => allPrefix(asked, words(task.phrase)))
    .map((task) => task.place);
  return places.length ? { record: p.record, score: 65 - Math.min(...places) } : null;
}

/** "Excel to JSON" asks for one direction; a name with the other one goes last. */
function isBackwards(name: string, query: string): boolean {
  const asked = /(?:^| )([a-z0-9]+) to ([a-z0-9]+)(?: |$)/.exec(query);
  const [, from, to] = asked ?? [];
  return from !== to && from !== undefined && ` ${name} `.includes(` ${to} to ${from} `);
}

export function search<T extends SearchRecord>(
  prepared: readonly Prepared<T>[],
  query: string,
  limit = Infinity,
): SearchHit<T>[] {
  const all = terms(query);
  if (all.length === 0) return [];
  const collect = (score: (p: Prepared<T>) => SearchHit<T> | null | undefined) =>
    prepared.flatMap((p) => score(p) ?? []);

  const whole = all.join(' ');
  let hits = collect((p) => {
    const named = scoreOne(p, whole, all);
    const task = scoreTask(p, all);
    const hit = task && task.score > (named?.score ?? 0) ? task : named;
    return hit && isBackwards(p.name, whole) ? { ...hit, score: 1 } : hit;
  });
  const kept = all.filter((t) => !FILLER.has(t) && !AMOUNT.test(t));
  if (hits.length === 0 && kept.length > 0 && kept.length < all.length)
    hits = collect((p) => scoreOne(p, kept.join(' '), kept));
  if (hits.length === 0) hits = collect((p) => scoreLoose(p, all));
  if (hits.length === 0 && kept.length > 0 && kept.length < all.length)
    hits = collect((p) => scoreLoose(p, kept));
  hits.sort(
    (a, b) =>
      b.score - a.score ||
      Number(b.record.featured ?? false) - Number(a.record.featured ?? false) ||
      a.record.name.length - b.record.name.length ||
      a.record.name.localeCompare(b.record.name, 'en', { sensitivity: 'base' }),
  );
  return hits.slice(0, limit);
}

/**
 * Character ranges in `text` to highlight for the query: words that start with a query term.
 * Works on the original text (case/diacritic-insensitive), so it is safe to render with <mark>
 * via DOM text nodes.
 */
export function highlightRanges(text: string, query: string): [number, number][] {
  const qs = terms(query);
  if (!qs.length) return [];
  const ranges: [number, number][] = [];
  const re = /[\p{L}\p{N}]+/gu;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const word = normalize(m[0]);
    const term = qs.filter((t) => word.startsWith(t)).sort((a, b) => b.length - a.length)[0];
    if (term) ranges.push([m.index, m.index + Math.min(term.length, m[0].length)]);
  }
  return ranges;
}
