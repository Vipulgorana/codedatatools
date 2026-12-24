/**
 * /tools filter: text and favorites-only, over the complete static list (no URL parameters, so no
 * indexable variants). Uses the same matching as the palette (src/lib/search.ts).
 */
import { prepare, search, type SearchRecord } from '../lib/search';
import { readFavorites } from '../lib/prefs';
import { onPrefsChanged, storage } from './dom';

interface Row extends SearchRecord {
  li: HTMLLIElement;
}

export function initDirectory(root: HTMLElement): void {
  const filter = root.querySelector<HTMLInputElement>('[data-dir-filter]');
  const favOnly = root.querySelector<HTMLInputElement>('[data-dir-favorites]');
  const count = root.querySelector<HTMLElement>('[data-dir-count]');
  const empty = root.querySelector<HTMLElement>('[data-dir-empty]');
  if (!filter || !favOnly || !count || !empty) return;

  const rows: Row[] = [...root.querySelectorAll<HTMLLIElement>('li[data-dir-tool]')].map((li) => ({
    li,
    id: li.dataset['dirTool'] ?? '',
    name: li.dataset['name'] ?? '',
    path: '',
    description: li.dataset['description'] ?? '',
    aliases: (li.dataset['aliases'] ?? '').split('|').filter(Boolean),
    categories: (li.dataset['categories'] ?? '').split('|').filter(Boolean),
  }));
  const prepared = prepare(rows);
  const sections = [...root.querySelectorAll<HTMLElement>('section[data-dir-section]')];

  const apply = () => {
    const query = filter.value.trim();
    const favorites = new Set(readFavorites(storage()));
    const found = new Set<Row>(query ? search(prepared, query).map((h) => h.record) : rows);
    let shown = 0;
    for (const row of rows) {
      row.li.hidden = !found.has(row) || (favOnly.checked && !favorites.has(row.id));
      if (!row.li.hidden) shown += 1;
    }
    for (const s of sections) s.hidden = !s.querySelector('li[data-dir-tool]:not([hidden])');
    const filtered = query !== '' || favOnly.checked;
    count.textContent = filtered && shown > 0 ? `${shown} of ${rows.length}` : '';
    empty.hidden = shown > 0;
    empty.textContent = shown
      ? ''
      : query
        ? `Nothing matches “${query}”. Try a shorter word, such as “json” or “image”.`
        : 'You have no favorites yet. Select the star next to a tool to add it.';
  };

  filter.addEventListener('input', apply);
  favOnly.addEventListener('change', apply);
  onPrefsChanged(() => {
    if (favOnly.checked) apply();
  });
}
