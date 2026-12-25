/**
 * Recently used and favorite tools in extension storage, in the site's own format (src/lib/prefs.ts).
 * Only tool IDs and visit times are kept here, never selected text.
 */
import {
  FAVORITES_KEY,
  FAVORITES_LIMIT,
  RECENT_KEY,
  clearRecent,
  recordVisit,
} from '../../src/lib/prefs';
import type { StorageLike } from '../../src/lib/theme';

/** A synchronous copy, because the shared functions expect localStorage. */
export async function openPrefs(): Promise<StorageLike> {
  const values = new Map(
    Object.entries(await chrome.storage.local.get([FAVORITES_KEY, RECENT_KEY])),
  );
  return {
    getItem: (key) => {
      const value = values.get(key);
      return typeof value === 'string' ? value : null;
    },
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

export async function rememberTool(id: string): Promise<void> {
  const prefs = await openPrefs();
  recordVisit(prefs, id, Date.now());
  await chrome.storage.local.set({ [RECENT_KEY]: prefs.getItem(RECENT_KEY) });
}

export async function forgetTools(prefs?: StorageLike): Promise<void> {
  clearRecent(prefs);
  await chrome.storage.local.remove(RECENT_KEY);
}

/** Takes over the list of the site. Reading it drops everything that is not a tool ID. */
export async function saveFavorites(ids: unknown): Promise<void> {
  if (!Array.isArray(ids)) return;
  const list = (ids as unknown[]).slice(0, FAVORITES_LIMIT);
  await chrome.storage.local.set({ [FAVORITES_KEY]: JSON.stringify({ v: 1, ids: list }) });
}
