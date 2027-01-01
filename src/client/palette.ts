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

/** Tools for a file or a text that somebody added to the search field of the homepage (ADR-103). */
export interface PaletteOffer {
  /** Stands in the field, such as the name of the file. */
  label: string;
  /** What it looks like, or why no tool fits. */
  title: string;
  tools: readonly { slug: string; note?: string }[];
  /** Opens a tool with the content. Tools with a note are plain links. */
  open: (slug: string) => Promise<void>;
}

const TOOL_LIMIT = 8;
const CATEGORY_LIMIT = 3;

/** Offered when nothing matches, in this order. */
const GROUP_CHIPS = [
  ['pdf-tools', 'PDF'],
  ['image-tools', 'Images'],
  ['video-tools', 'Video'],
  ['csv-tools', 'Excel and CSV'],
  ['text-tools', 'Text'],
  ['json-tools', 'JSON'],
] as const;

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
  given: HTMLElement;
  offer: PaletteOffer | undefined;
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

/** A job in plain words, which opens the tool that does it. */
function jobOption(t: IndexTool, label: string, idx: SearchIndex): HTMLAnchorElement {
  return el(
    'a',
    { href: t.path, role: 'option', class: 'cdt-option', 'data-option-tool': t.id },
    el(
      'span',
      { class: 'flex min-w-0 items-center gap-md' },
      iconNode(idx.icons[t.icon], idx.iconViewBox),
      el('span', { class: 'text-title-md' }, label),
    ),
    el('span', { class: 'shrink-0 text-body-sm text-on-surface-muted max-sm:hidden' }, t.name),
  );
}

/** Where to look when no tool matches: the largest groups and the directory. */
function groupChips(idx: SearchIndex): HTMLElement {
  const chip = (href: string, label: string) =>
    el('a', { href, role: 'option', class: 'cdt-option cdt-option-chip' }, label);
  return el(
    'div',
    { role: 'group', 'aria-label': 'Groups of tools', class: 'flex flex-wrap gap-sm px-sm pb-md' },
    ...GROUP_CHIPS.flatMap(([id, label]) => {
      const found = idx.categories.find((c) => c.id === id && c.count > 0);
      return found ? [chip(found.path, label)] : [];
    }),
    chip('/tools', 'All tools'),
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

function dropOffer(): void {
  if (!state?.offer) return;
  state.offer = undefined;
  render();
  state.input.focus();
}

/** The added file or text, shown in the field with a cross to take it out again. */
function givenChip(label: string): HTMLButtonElement {
  const chip = el(
    'button',
    {
      type: 'button',
      class:
        'inline-flex min-h-control min-w-0 items-center gap-sm rounded-sm border border-border-strong bg-primary-container px-sm text-label-md text-on-primary-container',
      'aria-label': `Remove ${label}`,
    },
    el('span', { class: 'truncate' }, label),
    el('span', { 'aria-hidden': 'true' }, '×'),
  );
  chip.addEventListener('click', dropOffer);
  return chip;
}

function offerGroup(offer: PaletteOffer, index: SearchIndex): HTMLElement {
  const options = offer.tools.flatMap(({ slug, note }) => {
    const tool = index.tools.find((t) => t.path === `/${slug}`);
    if (!tool) return [];
    const option = toolOption(note ? { ...tool, description: note } : tool, '', index);
    if (!note)
      option.addEventListener('click', (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return; // a new tab cannot get the content
        e.preventDefault();
        offer.open(slug).then(
          () => {
            if (!state) return;
            state.opener = null; // it was on the page that is gone
            state.dialog.close();
            document.getElementById('main')?.focus({ preventScroll: true });
          },
          () => {
            if (!state || state.offer !== offer) return;
            const text = `${tool.name} could not be opened. Check your connection and try again.`;
            state.list.querySelector('[data-palette-message]')?.remove();
            state.list.prepend(message(text));
            state.status.textContent = text;
          },
        );
      });
    return [option];
  });
  return group(offer.title, 'pal-g-offer', options);
}

function render(): void {
  if (!state) return;
  const { list, input, status, clear, index, mode, given, offer } = state;
  const query = input.value;
  list.replaceChildren();
  clear.replaceChildren();
  given.replaceChildren(...(offer ? [givenChip(offer.label)] : []));
  input.placeholder = offer ? '' : 'Search tools by name or task…';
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

  if (offer) {
    if (offer.tools.length) groups.push(offerGroup(offer, index));
    else list.append(message(offer.title));
    const count = offer.tools.length;
    status.textContent = count
      ? `${offer.title} ${count} ${count === 1 ? 'tool' : 'tools'}`
      : offer.title;
  } else if (query.trim()) {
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
    if (!resultCount) {
      list.append(
        message(`We have no tool for “${query.trim()}”. Try other words, or pick a group.`),
      );
      groups.push(groupChips(index));
    }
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
    // A first visit has no history to show, so common jobs stand there instead.
    if (!groups.length && mode === 'all') {
      const isPhone = window.matchMedia('(max-width: 639px)').matches;
      const jobs = index.jobs.flatMap((job) => {
        const t = byId.get(job.id);
        return t && !(job.wideOnly && isPhone) ? [jobOption(t, job.label, index)] : [];
      });
      if (jobs.length) groups.push(group('Common jobs', 'pal-g-jobs', jobs));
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
  const given = dialog.querySelector<HTMLElement>('[data-palette-given]');
  if (!input || !list || !status || !clear || !given) throw new Error('palette markup missing');
  const s: State = {
    dialog,
    input,
    list,
    status,
    clear,
    mode: 'all',
    given,
    offer: undefined,
    options: [],
    active: -1,
    opener: null,
    error: false,
  };

  input.addEventListener('input', () => {
    s.offer = undefined; // typing starts a normal search
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return; // never hijack IME composition
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(s.active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Home' && e.ctrlKey) {
      setActive(0);
    } else if (e.key === 'Backspace' && input.value === '') {
      dropOffer();
    } else if (e.key === 'Enter') {
      const target = s.options[s.active];
      if (target) {
        e.preventDefault();
        target.click();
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
    s.offer = undefined; // the content goes with the dialog
    if (s.opener instanceof HTMLElement && s.opener.isConnected) s.opener.focus();
  });
  return s;
}

export async function openPalette(
  dialog: HTMLDialogElement,
  mode: PaletteMode,
  opener: Element | null,
  offer?: PaletteOffer,
): Promise<void> {
  state ??= setup(dialog);
  state.mode = mode;
  state.offer = offer;
  if (!dialog.open) state.opener = opener;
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
