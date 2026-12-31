/**
 * The tabs of the homepage show the tools of a category in place (ADR-105).
 * Without JavaScript they are links to the category pages, and they stay links for a new tab.
 */
import { readFavorites, readRecent } from '../lib/prefs';
import { storage } from './dom';
import { loadIndex } from './index-loader';

const key = (tab: HTMLElement) => (tab.textContent ?? '').trim().toLowerCase().replace(/\W+/g, '-');

/** Favorites first, then the tools used last. Both are kept in this browser only. */
const ownIds = () => {
  const kept = storage(); // none when the browser blocks it
  return [...new Set([...readFavorites(kept), ...readRecent(kept).map((r) => r.id)])];
};

export function initHomeTiles(): void {
  const list = document.querySelector<HTMLElement>('[data-home-tiles]');
  const status = document.querySelector<HTMLElement>('[data-home-status]');
  const tabs = [...document.querySelectorAll<HTMLAnchorElement>('[data-home-tab]')];
  const picks = list ? ([...list.children] as HTMLElement[]) : [];
  const [sample] = picks;
  if (!list || !status || !sample) return;
  const lines = new Map(
    picks.map((li) => [li.querySelector<HTMLElement>('[data-home-tile]')?.dataset['homeTile'], li]),
  );
  let latest = 0;

  function tileOf(t: { slug: string; path: string; name: string; description: string }) {
    const li = sample?.cloneNode(true) as HTMLElement;
    const link = li.querySelector('a');
    const picture = li.querySelector('use');
    const name = li.querySelector('[data-tile-name]');
    const line = li.querySelector('[data-tile-line]');
    link?.setAttribute('href', t.path);
    link?.setAttribute('data-home-tile', t.slug);
    picture?.setAttribute('href', `${picture.getAttribute('href')?.split('#')[0] ?? ''}#${t.slug}`);
    if (name) name.textContent = t.name;
    if (line) line.textContent = t.description;
    return li;
  }

  async function show(tab: HTMLAnchorElement): Promise<void> {
    const mine = ++latest;
    const names = (tab.dataset['homeTab'] ?? '').split('|').filter(Boolean);
    let tiles = picks;
    if (names.length) {
      const { tools } = await loadIndex();
      const own = names[0] === 'yours' ? ownIds() : undefined;
      const chosen = (
        own
          ? own.flatMap((id) => tools.find((t) => t.path === `/${id}`) ?? [])
          : tools.filter((t) => names.includes(t.categoryLabel))
      ).map((t) => ({ ...t, slug: t.path.slice(1) }));
      // The tools of the first view come first here too, with the same words.
      tiles = own
        ? chosen.map((t) => lines.get(t.slug) ?? tileOf(t))
        : [
            ...picks.filter((li) => chosen.some((t) => lines.get(t.slug) === li)),
            ...chosen.filter((t) => !lines.has(t.slug)).map(tileOf),
          ];
    }
    if (mine !== latest || !list || !status) return;
    const label = (tab.textContent ?? '').trim();
    list.replaceChildren(...tiles);
    list.toggleAttribute('data-picks', !names.length); // phones shorten the picks only
    list.setAttribute('aria-label', label);
    for (const other of tabs) other.removeAttribute('aria-current');
    tab.setAttribute('aria-current', 'true');
    const shown = tiles.filter((li) => li.offsetParent).length;
    status.textContent = `${label}: ${shown} tools`;
  }

  for (const tab of tabs)
    tab.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      // Coming back from a tool shows the same tiles again.
      history.replaceState(
        history.state,
        '',
        tab.dataset['homeTab'] ? `#${key(tab)}` : location.pathname,
      );
      show(tab).catch(() => location.assign(tab.href));
    });

  // Who has used tools before finds them first.
  const yours = document.querySelector<HTMLElement>('[data-home-yours]');
  const own = yours?.querySelector<HTMLAnchorElement>('a');
  const known = new Set(
    [...document.querySelectorAll('[data-home-category] a')].map((a) => a.getAttribute('href')),
  );
  const mine = ownIds().filter((id) => known.has(`/${id}`));
  // Nothing used yet, or the storage was cleared: the page starts with our picks.
  if (yours && own && mine.length) {
    yours.hidden = false;
    document.querySelector('[data-home-new]')?.remove();
    // One tool is not yet a list to start from: then the tab is only offered.
    if (mine.length > 2) show(own).catch(() => undefined);
  }

  const wanted = location.hash.slice(1);
  const from = wanted ? tabs.find((tab) => key(tab) === wanted) : undefined;
  if (from) {
    from.scrollIntoView({ block: 'nearest', inline: 'center' });
    show(from).catch(() => undefined);
  }
}
