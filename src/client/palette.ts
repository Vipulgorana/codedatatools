/**
 * Global search command palette (Stitch screen 5). Loaded lazily on first open.
 * Native <dialog>.showModal() gives the modal semantics: background inert (focus stays inside),
 * Escape closes. Input is a WAI-ARIA combobox controlling a listbox; the active option is exposed
 * with aria-activedescendant; result counts are announced in a polite live region.
 */
import { prepare, search } from '../lib/search';
import { clearFavorites, clearRecent, readFavorites, readRecent, relativeTime } from '../lib/prefs';
import type { IndexCategory, IndexTool, SearchIndex } from '../search/index-data';
import { el, highlighted, iconNode, notifyPrefsChanged, storage } from './dom';
import { loadIndex } from './index-loader';

export type PaletteMode = 'all' | 'favorites' | 'recent';

const TOOL_LIMIT = 8;
const CATEGORY_LIMIT = 3;

interface State {
  dialog: HTMLDialogElement;
  input: HTMLInputElement;
  list: HTMLElement;
  status: HTMLElement;
  /** Buttons that empty the lists; outside the listbox, which may hold options only. */
  clear: HTMLElement;
  index?: SearchIndex;
  prepared?: ReturnType<typeof prepare<IndexTool>>;
  preparedCats?: ReturnType<
    typeof prepare<IndexCategory & { aliases: string[]; categories: string[] }>
  >;
  mode: PaletteMode;
  options: HTMLAnchorElement[];
  active: number;
  opener: Element | null;
  error: boolean;
}
let state: State | undefined;

function setActive(i: number): void {
  if (!state) return;
  const { options, input } = state;
  state.active = options.length ? (i + options.length) % options.length : -1;
  options.forEach((o, n) => o.setAttribute('aria-selected', String(n === state?.active)));
  const current = options[state.active];
  if (current) {
    input.setAttribute('aria-activedescendant', current.id);
    current.scrollIntoView({ block: 'nearest' });
  } else input.removeAttribute('aria-activedescendant');
}

function toolOption(
  t: IndexTool,
  query: string,
  idx: SearchIndex,
  meta?: string,
  alias?: string,
): HTMLAnchorElement {
  const desc = el('span', { class: 'text-body-sm text-on-surface-secondary' }, t.description);
  if (alias)
    desc.append(' · Alias: ', el('span', { class: 'underline' }, highlighted(alias, query)));
  return el(
    'a',
    { href: t.path, role: 'option', class: 'cdt-option', 'data-option-tool': t.id },
    el(
      'span',
      { class: 'flex min-w-0 items-center gap-md' },
      iconNode(idx.icons[t.icon], idx.iconViewBox),
      el(
        'span',
        { class: 'flex min-w-0 flex-col' },
        el('span', { class: 'text-title-md' }, highlighted(t.name, query)),
        desc,
      ),
    ),
    el(
      'span',
      {
        class:
          'flex shrink-0 items-center gap-xs font-mono text-mono-sm text-on-surface-muted max-sm:hidden',
      },
      t.draft
        ? el(
            'span',
            {
              class:
                'rounded-sm border border-border bg-surface-muted px-xs text-label-sm text-on-surface-secondary',
            },
            'Draft',
          )
        : null,
      meta ?? t.categoryLabel,
    ),
  );
}

function group(label: string, id: string, options: HTMLAnchorElement[]): HTMLElement {
  return el(
    'div',
    { role: 'group', 'aria-labelledby': id, class: 'flex flex-col gap-xs py-sm' },
    el(
      'div',
      { id, role: 'presentation', class: 'px-sm text-label-sm text-on-surface-muted' },
      label,
    ),
    ...options,
  );
}

function message(text: string): HTMLElement {
  return el(
    'p',
    { class: 'px-sm py-lg text-body-sm text-on-surface-secondary', 'data-palette-message': true },
    text,
  );
}

function clearButton(label: string, clear: () => void): HTMLButtonElement {
  const button = el(
    'button',
    {
      type: 'button',
      class:
        'min-h-control rounded-sm text-label-md text-primary underline-offset-2 hover:underline',
    },
    label,
  ) as HTMLButtonElement;
  button.addEventListener('click', () => {
    clear();
    notifyPrefsChanged();
    render();
    state?.input.focus();
  });
  return button;
}

function render(): void {
  if (!state) return;
  const { list, input, status, clear, index, mode } = state;
  const query = input.value;
  list.replaceChildren();
  clear.replaceChildren();
  const groups: HTMLElement[] = [];

  if (state.error) {
    list.append(message('Search is unavailable right now. Browse all tools instead.'));
    status.textContent = 'Search unavailable';
    state.options = [];
    setActive(-1);
    return;
  }
  if (!index || !state.prepared || !state.preparedCats) {
    list.append(message('Loading tools…'));
    return;
  }
  const valid = new Set(index.tools.map((t) => t.id));
  const byId = new Map(index.tools.map((t) => [t.id, t]));

  if (query.trim()) {
    const tools = search(state.prepared, query, TOOL_LIMIT);
    const guessed = tools[0]?.loose === true;
    // A guessed category beside tools that match exactly would only be noise.
    const cats = search(state.preparedCats, query, CATEGORY_LIMIT).filter(
      (h) => !h.loose || guessed || tools.length === 0,
    );
    if (tools.length)
      groups.push(
        group(
          guessed ? 'Closest matches' : 'Tools',
          'pal-g-tools',
          tools.map((h) => toolOption(h.record, query, index, undefined, h.alias)),
        ),
      );
    if (cats.length)
      groups.push(
        group(
          'Categories',
          'pal-g-cats',
          cats.map((h) =>
            el(
              'a',
              { href: h.record.path, role: 'option', class: 'cdt-option' },
              el('span', { class: 'text-label-md' }, highlighted(h.record.name, query)),
              el(
                'span',
                { class: 'font-mono text-mono-sm text-on-surface-muted' },
                `${h.record.count} ${h.record.count === 1 ? 'tool' : 'tools'}`,
              ),
            ),
          ),
        ),
      );
    const resultCount = tools.length + cats.length;
    if (!resultCount) list.append(message(`No tools match “${query.trim()}”.`));
    status.textContent = resultCount
      ? `${resultCount} result${resultCount === 1 ? '' : 's'}`
      : 'No results';
  } else {
    const now = Date.now();
    const recent = readRecent(storage(), valid).flatMap((r) => {
      const t = byId.get(r.id);
      return t ? [toolOption(t, '', index, relativeTime(r.t, now))] : [];
    });
    const favorites = readFavorites(storage(), valid).flatMap((id) => {
      const t = byId.get(id);
      return t ? [toolOption(t, '', index)] : [];
    });
    if (mode !== 'favorites' && recent.length) {
      groups.push(group('Recently used', 'pal-g-recent', recent));
      clear.append(clearButton('Clear history', () => clearRecent(storage())));
    }
    if (mode !== 'recent' && favorites.length) {
      groups.push(group('Favorites', 'pal-g-favs', favorites));
      clear.append(clearButton('Clear favorites', () => clearFavorites(storage())));
    }
    if (!groups.length) {
      const empty =
        index.tools.length === 0
          ? 'No tools are published yet.'
          : mode === 'favorites'
            ? 'No favorites yet. Use the star on any tool to add it.'
            : mode === 'recent'
              ? 'No recently used tools yet.'
              : `Type to search ${index.tools.length} tools.`;
      list.append(message(empty));
    }
    status.textContent = '';
  }

  list.append(...groups);
  state.options = [...list.querySelectorAll<HTMLAnchorElement>('[role="option"]')];
  state.options.forEach((o, i) => (o.id = `pal-opt-${i}`));
  setActive(0);
}

function setup(dialog: HTMLDialogElement): State {
  const input = dialog.querySelector<HTMLInputElement>('[data-palette-input]');
  const list = dialog.querySelector<HTMLElement>('[data-palette-results]');
  const status = dialog.querySelector<HTMLElement>('[data-palette-status]');
  const clear = dialog.querySelector<HTMLElement>('[data-palette-clear]');
  if (!input || !list || !status || !clear) throw new Error('palette markup missing');
  const s: State = {
    dialog,
    input,
    list,
    status,
    clear,
    mode: 'all',
    options: [],
    active: -1,
    opener: null,
    error: false,
  };

  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return; // never hijack IME composition
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(s.active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Home' && e.ctrlKey) {
      setActive(0);
    } else if (e.key === 'Enter') {
      const target = s.options[s.active];
      if (target) {
        e.preventDefault();
        window.location.assign(target.href);
      }
    }
  });
  list.addEventListener('mousemove', (e) => {
    const o = (e.target as Element).closest<HTMLAnchorElement>('[role="option"]');
    if (o) setActive(s.options.indexOf(o));
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close(); // backdrop click
  });
  dialog.querySelector('[data-palette-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (s.opener instanceof HTMLElement && s.opener.isConnected) s.opener.focus();
  });
  return s;
}

export async function openPalette(
  dialog: HTMLDialogElement,
  mode: PaletteMode,
  opener: Element | null,
): Promise<void> {
  state ??= setup(dialog);
  state.mode = mode;
  state.opener = opener;
  state.input.value = '';
  if (!dialog.open) dialog.showModal();
  state.input.focus();
  render();
  if (!state.index) {
    try {
      const index = await loadIndex();
      state.index = index;
      state.prepared = prepare(index.tools);
      state.preparedCats = prepare(
        index.categories.map((c) => ({ ...c, aliases: [], categories: [] })),
      );
      state.error = false;
    } catch {
      state.error = true;
    }
    render();
  }
}
