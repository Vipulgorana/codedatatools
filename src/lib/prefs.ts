/**
 * Local preferences (ARCHITECTURE.md §6, SECURITY.md §2). Versioned JSON in localStorage holding
 * ONLY tool identifiers, visit timestamps and view settings — never tool input or output.
 *
 *   cdt:favorites  {"v":1,"ids":["json-minifier", …]}            ≤ 100, unique, insertion order
 *   cdt:recent     {"v":1,"items":[{"id":"…","t":1765800000000}]} ≤ 10, most recent first, unique
 *   cdt:directory  {"v":1,"view":"grid"|"list"}
 *
 * Every reader tolerates missing/corrupt/foreign data (returns the empty value); writers report
 * failure (quota, disabled storage) instead of throwing. Callers pass the set of currently
 * published tool IDs so obsolete or draft IDs are never shown.
 */
import type { StorageLike } from './theme';

export const FAVORITES_KEY = 'cdt:favorites';
export const RECENT_KEY = 'cdt:recent';
export const DIRECTORY_KEY = 'cdt:directory';
export const FAVORITES_LIMIT = 100;
export const RECENT_LIMIT = 10;

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface RecentItem {
  id: string;
  t: number;
}
export type DirectoryView = 'grid' | 'list';

function readJson(storage: StorageLike | undefined, key: string): unknown {
  try {
    const raw = storage?.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : undefined;
  } catch {
    return undefined;
  }
}

function writeJson(storage: StorageLike | undefined, key: string, value: unknown): boolean {
  try {
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // quota exceeded, storage disabled, …
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const keep = (id: string, valid?: ReadonlySet<string>) => ID.test(id) && (!valid || valid.has(id));

// ---- favorites --------------------------------------------------------------------------------

export function readFavorites(
  storage: StorageLike | undefined,
  valid?: ReadonlySet<string>,
): string[] {
  const data = readJson(storage, FAVORITES_KEY);
  if (!isRecord(data) || data['v'] !== 1 || !Array.isArray(data['ids'])) return [];
  const ids = data['ids'].filter((x): x is string => typeof x === 'string' && keep(x, valid));
  return [...new Set(ids)].slice(0, FAVORITES_LIMIT);
}

export function isFavorite(storage: StorageLike | undefined, id: string): boolean {
  return readFavorites(storage).includes(id);
}

/** Adds or removes `id`; returns the new list and whether it was persisted. */
export function toggleFavorite(
  storage: StorageLike | undefined,
  id: string,
): { ids: string[]; favorite: boolean; persisted: boolean } {
  if (!ID.test(id)) return { ids: readFavorites(storage), favorite: false, persisted: false };
  const current = readFavorites(storage);
  const favorite = !current.includes(id);
  const ids = favorite ? [...current, id].slice(-FAVORITES_LIMIT) : current.filter((x) => x !== id);
  return { ids, favorite, persisted: writeJson(storage, FAVORITES_KEY, { v: 1, ids }) };
}

export function clearFavorites(storage: StorageLike | undefined): boolean {
  try {
    storage?.removeItem(FAVORITES_KEY);
    return !!storage;
  } catch {
    return false;
  }
}

// ---- recently used ----------------------------------------------------------------------------

export function readRecent(
  storage: StorageLike | undefined,
  valid?: ReadonlySet<string>,
): RecentItem[] {
  const data = readJson(storage, RECENT_KEY);
  if (!isRecord(data) || data['v'] !== 1 || !Array.isArray(data['items'])) return [];
  const seen = new Set<string>();
  const items: RecentItem[] = [];
  for (const it of data['items']) {
    if (!isRecord(it)) continue;
    const id = it['id'];
    const t = it['t'];
    if (typeof id !== 'string' || typeof t !== 'number' || !Number.isFinite(t)) continue;
    if (!keep(id, valid) || seen.has(id)) continue;
    seen.add(id);
    items.push({ id, t });
  }
  return items.sort((a, b) => b.t - a.t).slice(0, RECENT_LIMIT);
}

/** Records a real tool-page visit: moves/inserts `id` at the front, keeps ≤ RECENT_LIMIT. */
export function recordVisit(
  storage: StorageLike | undefined,
  id: string,
  now: number,
): { items: RecentItem[]; persisted: boolean } {
  if (!ID.test(id)) return { items: readRecent(storage), persisted: false };
  const items = [{ id, t: now }, ...readRecent(storage).filter((i) => i.id !== id)].slice(
    0,
    RECENT_LIMIT,
  );
  return { items, persisted: writeJson(storage, RECENT_KEY, { v: 1, items }) };
}

export function clearRecent(storage: StorageLike | undefined): boolean {
  try {
    storage?.removeItem(RECENT_KEY);
    return !!storage;
  } catch {
    return false;
  }
}

/** "now", "5m", "3h", "2d" — derived from the stored visit time (never invented). */
export function relativeTime(t: number, now: number): string {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

// ---- directory view -----------------------------------------------------------------------------

export function readDirectoryView(storage: StorageLike | undefined): DirectoryView {
  const data = readJson(storage, DIRECTORY_KEY);
  return isRecord(data) && data['v'] === 1 && data['view'] === 'list' ? 'list' : 'grid';
}

export function writeDirectoryView(storage: StorageLike | undefined, view: DirectoryView): boolean {
  return writeJson(storage, DIRECTORY_KEY, { v: 1, view });
}

/** Keys whose changes (other tabs via `storage`, this tab via the custom event) affect the UI. */
export const PREF_KEYS = [FAVORITES_KEY, RECENT_KEY] as const;
export const PREFS_EVENT = 'cdt:prefs-changed';
/** Sent after "Clear stored data" on the Privacy Policy; analytics then stops too (ADR-066). */
export const CLEARED_EVENT = 'cdt:storage-changed';
