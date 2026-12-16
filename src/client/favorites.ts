/**
 * Favorite toggle buttons ([data-favorite-toggle="<tool-id>"]) on cards and tool pages.
 * Buttons exist only next to published tools, so their IDs are valid by construction.
 */
import { readFavorites, toggleFavorite } from '../lib/prefs';
import { notifyPrefsChanged, onPrefsChanged, storage } from './dom';

function sync(): void {
  const favs = new Set(readFavorites(storage()));
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-favorite-toggle]')) {
    const id = b.dataset['favoriteToggle'] ?? '';
    const on = favs.has(id);
    b.setAttribute('aria-pressed', String(on));
    const name = b.dataset['toolName'] ?? id;
    b.setAttribute('aria-label', on ? `Remove ${name} from favorites` : `Add ${name} to favorites`);
  }
}

export function initFavoriteToggles(): void {
  document.addEventListener('click', (e) => {
    const b = (e.target as Element | null)?.closest<HTMLButtonElement>('[data-favorite-toggle]');
    if (!b) return;
    e.preventDefault();
    const result = toggleFavorite(storage(), b.dataset['favoriteToggle'] ?? '');
    if (!result.persisted) b.dataset['storageError'] = 'true';
    notifyPrefsChanged();
  });
  onPrefsChanged(sync);
  sync();
}
