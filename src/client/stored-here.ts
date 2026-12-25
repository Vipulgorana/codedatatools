/**
 * Privacy Policy: shows what this site has stored in the visitor's own browser, with a button that
 * removes it. Reads and deletes `cdt:` keys and the pages kept for offline use (ADR-104). The panel says so when the browser blocks storage,
 * and stays hidden without JavaScript; the policy text is complete without it.
 */
import { CLEARED_EVENT } from '../lib/prefs';
import { el, notifyPrefsChanged } from './dom';
import { countKept, forgetKept } from './offline';

const PREFIX = 'cdt:';

function stored(): [string, string][] {
  return Object.keys(window.localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .sort()
    .map((k) => [k, window.localStorage.getItem(k) ?? '']);
}

export function initStoredHere(): void {
  const host = document.querySelector<HTMLElement>('[data-stored-here]');
  if (!host) return;
  const status = el('p', { role: 'status' });
  const list = el('dl', { class: 'cdt-stored-list' });
  const clear = el('button', { type: 'button', class: 'cdt-stored-clear' }, 'Clear stored data');

  let kept = 0;
  const render = (cleared = false): void => {
    const entries = stored();
    if (kept > 0) entries.push(['Pages kept for offline use', String(kept)]);
    status.textContent = entries.length
      ? `This browser stores ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} for this site:`
      : cleared
        ? 'Stored data cleared. This browser stores no entries for this site.'
        : 'This browser stores no entries for this site.';
    list.replaceChildren(
      ...entries.map(([k, v]) =>
        el('div', {}, el('dt', {}, el('code', {}, k)), el('dd', {}, el('code', {}, v))),
      ),
    );
    list.hidden = entries.length === 0;
    clear.hidden = entries.length === 0;
  };

  try {
    render();
  } catch {
    // Blocked is not the same as empty: say that the storage could not be read.
    status.textContent =
      'Your browser blocks access to storage for this site, so its contents cannot be shown here. Preferences are not saved while storage is blocked.';
    host.replaceChildren(status);
    host.hidden = false;
    return;
  }
  clear.addEventListener('click', () => {
    for (const [k] of stored()) window.localStorage.removeItem(k);
    kept = 0;
    void forgetKept().catch(() => undefined);
    notifyPrefsChanged();
    window.dispatchEvent(new CustomEvent(CLEARED_EVENT));
    render(true);
    status.tabIndex = -1;
    status.focus(); // the focused button has just disappeared
  });
  void countKept()
    .then((count) => {
      kept = count;
      if (count > 0) render();
    })
    .catch(() => undefined);
  host.replaceChildren(status, list, clear);
  host.hidden = false;
}
