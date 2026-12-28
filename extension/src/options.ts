/** Settings page. Every change is saved at once. */
import { el } from '../../src/client/dom';
import {
  LOGO_CENTER_PATH,
  LOGO_TILE_PATHS,
  LOGO_VIEWBOX,
  WORDMARK_PATH,
  WORDMARK_VIEWBOX,
} from '../../src/brand/logo-paths';
import { ACTIONS, HIDDEN_KEY, shownActions } from './actions';
import { forgetTools } from './prefs';
import { SITE } from './site';

const byId = (id: string): HTMLElement => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`#${id} is missing`);
  return node;
};

function drawing(viewBox: string, width: number, height: number): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}
function shape(d: string, className: string): SVGPathElement {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  path.setAttribute('class', className);
  return path;
}
const symbol = drawing(LOGO_VIEWBOX, 32, 32);
symbol.append(
  ...LOGO_TILE_PATHS.map((d) => shape(d, 'logo-tile')),
  shape(LOGO_CENTER_PATH, 'logo-center'),
);
const wordmark = drawing(WORDMARK_VIEWBOX, 162, 16);
wordmark.append(shape(WORDMARK_PATH, 'logo-letters'));
byId('logo').append(symbol, wordmark, el('span', { class: 'sr-only' }, 'Code Data Tools'));

// ---- right-click menu ------------------------------------------------------------------------
const stored = await chrome.storage.local.get(HIDDEN_KEY);
const shown = new Set(shownActions(stored[HIDDEN_KEY]).map(({ id }) => id));
byId('actions').append(
  ...ACTIONS.map(({ id, label }) => {
    const box = el('input', {
      type: 'checkbox',
      role: 'switch',
      class: 'switch',
      id: `show-${id}`,
    });
    box.checked = shown.has(id);
    box.addEventListener('change', () => {
      if (box.checked) shown.add(id);
      else shown.delete(id);
      void chrome.storage.local.set({
        [HIDDEN_KEY]: ACTIONS.map((a) => a.id).filter((other) => !shown.has(other)),
      });
    });
    return el('li', {}, el('label', { for: box.id }, label), box);
  }),
);

// ---- keyboard shortcut -----------------------------------------------------------------------
async function showShortcut(): Promise<void> {
  const commands = await chrome.commands.getAll();
  const shortcut = commands.find(({ name }) => name === '_execute_action')?.shortcut;
  // "Alt+Shift+K", or "⌥⇧K" on a Mac.
  const keys = shortcut ? shortcut.split('+') : [];
  byId('shortcut').replaceChildren(
    ...(keys.length
      ? keys.flatMap((key, i) => [i > 0 ? ' + ' : '', el('kbd', {}, key)])
      : ['not set']),
  );
}
await showShortcut();
window.addEventListener('focus', () => void showShortcut()); // back from the browser's settings
byId('change-shortcut').addEventListener('click', () => {
  void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
});

// ---- theme -----------------------------------------------------------------------------------
// In localStorage, so that theme-init.js can apply it before the first paint.
const theme = localStorage.getItem('theme') ?? 'light';
for (const radio of document.querySelectorAll<HTMLInputElement>('input[name="theme"]')) {
  radio.checked = radio.value === theme;
  radio.addEventListener('change', () => {
    localStorage.setItem('theme', radio.value);
    document.documentElement.className = radio.value;
  });
}

// ---- data ------------------------------------------------------------------------------------
byId('forget').addEventListener('click', () => {
  void forgetTools().then(() => {
    byId('forgotten').textContent = 'Cleared.';
  });
});
byId('privacy').setAttribute('href', `${SITE}/privacy`);
