/**
 * Privacy Policy: shows what this site has stored in the visitor's own browser, with a button that
 * removes it. Reads and deletes `cdt:` keys only. The panel stays hidden without JavaScript or
 * storage access; the policy text is complete without it.
 */
import { el, notifyPrefsChanged } from './dom';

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
  const clear = el('button', { type: 'button', class: 'cdt-stored-clear' }, 'Clear all of it');

  const render = (cleared = false): void => {
    const entries = stored();
    status.textContent = entries.length
      ? `Your browser is holding ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} from this site right now:`
      : cleared
        ? 'Cleared. Your browser is holding nothing from this site.'
        : 'Your browser is holding nothing from this site right now.';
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
    return; // storage is blocked: nothing to show
  }
  clear.addEventListener('click', () => {
    for (const [k] of stored()) window.localStorage.removeItem(k);
    notifyPrefsChanged();
    render(true);
    status.tabIndex = -1;
    status.focus(); // the focused button has just disappeared
  });
  host.replaceChildren(status, list, clear);
  host.hidden = false;
}
