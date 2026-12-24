/**
 * /tools controls (Stitch screen 4): text filter, category filter, sort, favorites-only and
 * grid/list view — progressive enhancement over the complete static list (no URL parameters, so
 * no indexable variants). Uses the same ranking as the palette (src/lib/search.ts).
 */
import { prepare, search, type SearchRecord } from '../lib/search';
import {
  readDirectoryView,
  readFavorites,
  writeDirectoryView,
  type DirectoryView,
} from '../lib/prefs';
import { onPrefsChanged, storage } from './dom';

interface Card extends SearchRecord {
  li: HTMLLIElement;
  home: HTMLElement;
  memberOf: string[];
}

export function initDirectory(root: HTMLElement): void {
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel);
  const filter = q<HTMLInputElement>('[data-dir-filter]');
  const category = q<HTMLSelectElement>('[data-dir-category]');
  const sort = q<HTMLSelectElement>('[data-dir-sort]');
  const favOnly = q<HTMLInputElement>('[data-dir-favorites]');
  const status = q<HTMLElement>('[data-dir-status]');
  const results = q<HTMLElement>('[data-dir-results]');
  const count = q<HTMLElement>('[data-dir-count]');
  const flat = q<HTMLUListElement>('[data-dir-flat]');
  const reset = q<HTMLButtonElement>('[data-dir-reset]');
  const empty = q<HTMLElement>('[data-dir-empty]');
  const jump = q<HTMLElement>('[data-dir-jump]');
  if (!filter || !category || !sort || !favOnly || !status || !results || !count) return;
  if (!flat || !reset || !empty) return;

  const cards: Card[] = [...root.querySelectorAll<HTMLLIElement>('li[data-dir-tool]')].map(
    (li) => ({
      li,
      home: li.parentElement as HTMLElement,
      id: li.dataset['dirTool'] ?? '',
      name: li.dataset['name'] ?? '',
      path: '',
      description: li.dataset['description'] ?? '',
      aliases: (li.dataset['aliases'] ?? '').split('|').filter(Boolean),
      categories: (li.dataset['categories'] ?? '').split('|').filter(Boolean),
      memberOf: (li.dataset['memberOf'] ?? '').split('|').filter(Boolean),
    }),
  );
  const prepared = prepare(cards);
  const sections = [...root.querySelectorAll<HTMLElement>('section[data-dir-section]')];

  const setView = (view: DirectoryView) => {
    root.dataset['view'] = view;
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-dir-view]'))
      b.setAttribute('aria-pressed', String(b.dataset['dirView'] === view));
  };

  const apply = (announce = true) => {
    const query = filter.value.trim();
    const favs = new Set(readFavorites(storage()));
    let matches: Card[] = query ? search(prepared, query).map((h) => h.record) : [...cards];
    if (category.value) matches = matches.filter((c) => c.memberOf.includes(category.value));
    if (favOnly.checked) matches = matches.filter((c) => favs.has(c.id));
    const visible = new Set(matches);

    const order = sort.value;
    if (order === 'grouped') {
      // Move cards back to their category sections in original (alphabetical) order.
      for (const c of cards) c.home.append(c.li);
      flat.hidden = true;
      for (const s of sections) s.hidden = true;
    } else {
      const sorted = [...cards].sort((a, b) =>
        a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
      );
      if (order === 'za') sorted.reverse();
      flat.append(...sorted.map((c) => c.li));
      flat.hidden = false;
      for (const s of sections) s.hidden = true;
    }
    for (const c of cards) c.li.hidden = !visible.has(c);
    if (order === 'grouped')
      for (const s of sections) s.hidden = !s.querySelector('li[data-dir-tool]:not([hidden])');

    const filtered = !!query || !!category.value || favOnly.checked;
    results.hidden = !filtered && order === 'grouped';
    empty.hidden = matches.length > 0;
    if (jump) jump.hidden = !results.hidden; // its targets may be gone, and results come first
    // The intro already gives the total, so the count is shown only when it says something new.
    count.textContent = filtered ? `Showing ${matches.length} of ${cards.length} tools` : '';
    if (announce) status.textContent = count.textContent || `Showing all ${cards.length} tools`; // changes only
  };

  filter.addEventListener('input', () => apply());
  for (const c of [category, sort, favOnly]) c.addEventListener('change', () => apply());
  reset.addEventListener('click', () => {
    filter.value = '';
    category.value = '';
    sort.value = 'grouped';
    favOnly.checked = false;
    apply();
    filter.focus();
  });
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-dir-view]'))
    b.addEventListener('click', () => {
      const view = b.dataset['dirView'] === 'list' ? 'list' : 'grid';
      setView(view);
      writeDirectoryView(storage(), view);
    });
  onPrefsChanged(() => {
    if (favOnly.checked) apply();
  });
  setView(readDirectoryView(storage()));
  apply(false);
}
