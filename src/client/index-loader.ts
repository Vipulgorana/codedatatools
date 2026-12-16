/**
 * Lazily fetches the published search index once per page (same origin; CSP connect-src 'self').
 * Dev fixture pages point <html data-search-index> at the fixture index.
 */
import type { SearchIndex } from '../search/index-data';

let pending: Promise<SearchIndex> | undefined;

export function loadIndex(): Promise<SearchIndex> {
  const url = document.documentElement.dataset['searchIndex'] ?? '/search-index.json';
  pending ??= fetch(url, { credentials: 'same-origin' }).then((r) => {
    if (!r.ok) throw new Error(`search index ${r.status}`);
    return r.json() as Promise<SearchIndex>;
  });
  pending.catch(() => {
    pending = undefined; // allow a retry on the next open
  });
  return pending;
}
