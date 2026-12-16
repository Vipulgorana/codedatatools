/**
 * Homepage "Recently used" and "Favorites" (Stitch screens 1–3). Sections ship hidden in the
 * static HTML; they are shown only when this browser has valid stored entries. The search index
 * is fetched only if there is something to show.
 */
import { clearFavorites, clearRecent, readFavorites, readRecent, relativeTime } from '../lib/prefs';
import { el, iconNode, notifyPrefsChanged, onPrefsChanged, storage } from './dom';
import { loadIndex } from './index-loader';

const item = (href: string, name: string, icon: SVGSVGElement, meta?: string, draft?: boolean) =>
  el(
    'li',
    {},
    el(
      'a',
      {
        href,
        class:
          'flex min-h-11 items-center justify-between gap-sm rounded-base border border-border bg-surface-secondary px-md py-sm text-label-md text-on-surface hover:border-border-strong',
      },
      el(
        'span',
        { class: 'flex min-w-0 items-center gap-sm' },
        icon,
        el('span', { class: 'truncate' }, name),
        draft
          ? el(
              'span',
              {
                class:
                  'shrink-0 rounded-sm border border-border bg-surface px-xs font-mono text-mono-sm text-on-surface-muted',
              },
              'Draft',
            )
          : null,
      ),
      meta ? el('span', { class: 'font-mono text-mono-sm text-on-surface-muted' }, meta) : null,
    ),
  );

async function render(): Promise<void> {
  const recentSection = document.querySelector<HTMLElement>('[data-recent-section]');
  const favSection = document.querySelector<HTMLElement>('[data-favorites-section]');
  if (!recentSection || !favSection) return;
  const s = storage();
  if (!readRecent(s).length && !readFavorites(s).length) {
    recentSection.hidden = true;
    favSection.hidden = true;
    return;
  }
  let index;
  try {
    index = await loadIndex();
  } catch {
    return; // sections stay hidden; nothing misleading is shown
  }
  const byId = new Map(index.tools.map((t) => [t.id, t]));
  const valid = new Set(byId.keys());
  const now = Date.now();
  const fill = (section: HTMLElement, rows: HTMLElement[]) => {
    section.querySelector('ul')?.replaceChildren(...rows);
    section.hidden = rows.length === 0;
  };
  fill(
    recentSection,
    readRecent(s, valid).flatMap((r) => {
      const t = byId.get(r.id);
      return t
        ? [
            item(
              t.path,
              t.name,
              iconNode(index.icons[t.icon], index.iconViewBox, 18),
              relativeTime(r.t, now),
              t.draft,
            ),
          ]
        : [];
    }),
  );
  fill(
    favSection,
    readFavorites(s, valid).flatMap((id) => {
      const t = byId.get(id);
      return t
        ? [
            item(
              t.path,
              t.name,
              iconNode(index.icons[t.icon], index.iconViewBox, 18),
              undefined,
              t.draft,
            ),
          ]
        : [];
    }),
  );
}

export function initHomePersonal(): void {
  document.querySelector('[data-clear-recent]')?.addEventListener('click', () => {
    clearRecent(storage());
    notifyPrefsChanged();
  });
  document.querySelector('[data-clear-favorites]')?.addEventListener('click', () => {
    clearFavorites(storage());
    notifyPrefsChanged();
  });
  onPrefsChanged(() => void render());
  void render();
}
