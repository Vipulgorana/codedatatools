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
 * Ties: featured tools first, then the shorter name, then alphabetical (en). No typo tolerance (not justified yet).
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
}

export interface SearchHit<T extends SearchRecord = SearchRecord> {
  record: T;
  score: number;
  /** Alias that matched (shown as "Alias: …" like the Stitch palette), if the match came from one. */
  alias?: string | undefined;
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

export function search<T extends SearchRecord>(
  prepared: readonly Prepared<T>[],
  query: string,
  limit = Infinity,
): SearchHit<T>[] {
  const qs = terms(query);
  if (qs.length === 0) return [];
  const q = qs.join(' ');
  const hits: SearchHit<T>[] = [];
  for (const p of prepared) {
    const h = scoreOne(p, q, qs);
    if (h) hits.push(h);
  }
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
