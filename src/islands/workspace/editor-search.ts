/**
 * Find and replace inside an editor (ADR-070). Loaded when someone opens it for the first time.
 * The browser's own page search cannot do this, because the editor draws only the visible lines.
 */
import {
  closeSearchPanel,
  findNext,
  findPrevious,
  getSearchQuery,
  openSearchPanel,
  replaceAll,
  replaceNext,
  search,
  SearchQuery,
  setSearchQuery,
} from '@codemirror/search';
import type { Compartment } from '@codemirror/state';
import type { EditorView, Panel, ViewUpdate } from '@codemirror/view';

/** Matches counted before the panel says "more than". */
const MAX_COUNT = 1_000;
const COUNT_DELAY = 120;

function button(text: string, label: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  if (label !== text) {
    b.setAttribute('aria-label', label);
    b.title = label;
  }
  b.addEventListener('click', onClick);
  return b;
}

function field(label: string): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = label;
  input.setAttribute('aria-label', label);
  input.spellcheck = false;
  input.autocapitalize = 'off';
  return input;
}

function row(...children: HTMLElement[]): HTMLDivElement {
  const div = document.createElement('div');
  div.append(...children);
  return div;
}

function createPanel(view: EditorView): Panel {
  const find = field('Find');
  find.setAttribute('main-field', 'true'); // focused when the search is opened again
  const replace = field('Replace with');
  const count = document.createElement('span');
  count.setAttribute('role', 'status');

  const matchCase = button('Aa', 'Match case', () => {
    matchCase.setAttribute('aria-pressed', String(matchCase.ariaPressed !== 'true'));
    commit();
  });
  const show = (query: SearchQuery) => {
    if (find.value !== query.search) find.value = query.search;
    if (replace.value !== query.replace) replace.value = query.replace;
    matchCase.setAttribute('aria-pressed', String(query.caseSensitive));
  };
  function commit() {
    const query = new SearchQuery({
      search: find.value,
      replace: replace.value,
      caseSensitive: matchCase.ariaPressed === 'true',
      literal: true,
    });
    if (!query.eq(getSearchQuery(view.state))) view.dispatch({ effects: setSearchQuery.of(query) });
  }

  let timer: number | undefined;
  const updateCount = () => {
    const query = getSearchQuery(view.state);
    if (!query.valid) {
      count.textContent = '';
      return;
    }
    const { from } = view.state.selection.main;
    let total = 0;
    let current = 0;
    const cursor = query.getCursor(view.state);
    for (let next = cursor.next(); !next.done && total <= MAX_COUNT; next = cursor.next()) {
      total++;
      if (next.value.from === from) current = total;
    }
    const all = total > MAX_COUNT ? `more than ${MAX_COUNT.toLocaleString('en-US')}` : `${total}`;
    count.textContent =
      total === 0 ? 'No matches' : current ? `${current} of ${all}` : `${all} found`;
  };
  const countSoon = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(updateCount, COUNT_DELAY);
  };

  find.addEventListener('input', commit);
  replace.addEventListener('input', commit);
  const dom = document.createElement('div');
  dom.className = 'cm-find';
  dom.setAttribute('role', 'search');
  dom.append(
    row(
      find,
      count,
      matchCase,
      button('↑', 'Previous match', () => findPrevious(view)),
      button('↓', 'Next match', () => findNext(view)),
      button('×', 'Close search', () => closeSearchPanel(view)),
    ),
  );
  if (!view.state.readOnly)
    dom.append(
      row(
        replace,
        button('Replace', 'Replace', () => replaceNext(view)),
        button('Replace all', 'Replace all', () => replaceAll(view)),
      ),
    );
  dom.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSearchPanel(view);
    else if (e.key === 'Enter' && e.target === find) (e.shiftKey ? findPrevious : findNext)(view);
    else if (e.key === 'Enter' && e.target === replace) replaceNext(view);
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') find.select();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });

  show(getSearchQuery(view.state));
  countSoon();
  return {
    dom,
    top: true,
    mount: () => find.select(),
    update(update: ViewUpdate) {
      const changed = update.transactions.some((tr) =>
        tr.effects.some((e) => e.is(setSearchQuery)),
      );
      if (changed) show(getSearchQuery(update.state));
      if (changed || update.docChanged || update.selectionSet) countSoon();
    },
    destroy: () => window.clearTimeout(timer),
  };
}

/** Adds the search to an editor that does not have it yet, and opens it. */
export function openSearch(view: EditorView, compartment: Compartment): void {
  const added = compartment.get(view.state);
  if (Array.isArray(added) && added.length === 0)
    view.dispatch({ effects: compartment.reconfigure(search({ top: true, createPanel })) });
  openSearchPanel(view);
}
