/**
 * The site's tool search in the toolbar popup. Same index, ranking and list pattern as the command
 * palette (src/client/palette.ts); tools open in a new tab.
 */
import { el, highlighted, iconNode } from '../../src/client/dom';
import { ICON_VIEWBOX, icons } from '../../src/icons/material-symbols';
import { readFavorites, readRecent, relativeTime } from '../../src/lib/prefs';
import { prepare, search } from '../../src/lib/search';
import type { SearchIndex, IndexTool } from '../../src/search/index-data';
import { forgetTools, openPrefs, rememberTool } from './prefs';
import { SITE } from './site';

const TOOL_LIMIT = 8;
const CATEGORY_LIMIT = 3;
const RECENT_SHOWN = 5;
/** The first view is topped up with the site's featured tools to this many rows. */
const START_ROWS = 6;
/** The index is alphabetical, so without a limit JSON tools would fill the view. */
const PER_CATEGORY = 2;

function find<T extends Element>(selector: string, type: new () => T): T {
  const node = document.querySelector(selector);
  if (!(node instanceof type)) throw new Error(`${selector} is missing`);
  return node;
}
const input = find('#search', HTMLInputElement);
const list = find('#results', HTMLElement);
const extra = find('#extra', HTMLElement);
const status = find('#status', HTMLElement);
const clearSearch = find('#clear-search', HTMLButtonElement);
const settings = find('#settings', HTMLButtonElement);

find('#search-icon', HTMLElement).append(iconNode(icons.search, ICON_VIEWBOX));
clearSearch.append(iconNode(icons.close, ICON_VIEWBOX));
settings.append(iconNode(icons.settings, ICON_VIEWBOX));

const index = (await (
  await fetch(chrome.runtime.getURL('search-index.json'))
).json()) as SearchIndex;
const prefs = await openPrefs();
const tools = prepare(index.tools);
const categories = prepare(index.categories.map((c) => ({ ...c, aliases: [], categories: [] })));
const byId = new Map(index.tools.map((t) => [t.id, t]));
const known = new Set(byId.keys());

let options: HTMLAnchorElement[] = [];
let active = -1;

function setActive(next: number): void {
  active = options.length ? (next + options.length) % options.length : -1;
  options.forEach((option, i) => option.setAttribute('aria-selected', String(i === active)));
  const current = options[active];
  if (current) {
    input.setAttribute('aria-activedescendant', current.id);
    current.scrollIntoView({ block: 'nearest' });
  } else input.removeAttribute('aria-activedescendant');
}

function toolOption(tool: IndexTool, query: string, meta: string): HTMLAnchorElement {
  return el(
    'a',
    {
      href: SITE + tool.path,
      role: 'option',
      class: 'option',
      'data-tool': tool.id,
      tabindex: '-1',
    },
    iconNode(index.icons[tool.icon], index.iconViewBox),
    el(
      'span',
      { class: 'option-text' },
      el('span', { class: 'option-name' }, highlighted(tool.name, query)),
      el('span', { class: 'option-description', title: tool.description }, tool.description),
    ),
    el('span', { class: 'option-meta' }, meta),
  );
}

function group(label: string, id: string, items: HTMLAnchorElement[]): HTMLElement {
  return el(
    'div',
    { role: 'group', 'aria-labelledby': id },
    el('div', { id, role: 'presentation', class: 'group-label' }, label),
    ...items,
  );
}

function textButton(label: string, run: () => void): HTMLButtonElement {
  const button = el('button', { type: 'button', class: 'text-button' }, label);
  button.addEventListener('click', run);
  return button;
}

function showStart(): HTMLElement[] {
  const now = Date.now();
  const recentTools = readRecent(prefs, known).slice(0, RECENT_SHOWN);
  const starred = readFavorites(prefs, known);
  const listed = new Set([...recentTools.map(({ id }) => id), ...starred]);
  const perCategory = new Map<string, number>();
  const featured = index.tools
    .filter((tool) => tool.featured && !listed.has(tool.id))
    .filter(({ categoryLabel }) => {
      const count = (perCategory.get(categoryLabel) ?? 0) + 1;
      perCategory.set(categoryLabel, count);
      return count <= PER_CATEGORY;
    })
    .slice(0, Math.max(0, START_ROWS - recentTools.length - starred.length))
    .map((tool) => toolOption(tool, '', tool.categoryLabel));
  const recent = recentTools.flatMap(({ id, t }) => {
    const tool = byId.get(id);
    const age = relativeTime(t, now);
    return tool ? [toolOption(tool, '', age === 'now' ? age : `${age} ago`)] : [];
  });
  const favorites = starred.flatMap((id) => {
    const tool = byId.get(id);
    return tool ? [toolOption(tool, '', tool.categoryLabel)] : [];
  });
  if (recent.length)
    extra.append(
      textButton('Clear history', () => {
        void forgetTools(prefs).then(() => {
          render();
          input.focus();
        });
      }),
    );
  if (!recent.length && !favorites.length)
    extra.append(el('p', {}, 'You can also select text on any page and right-click it.'));
  return [
    ...(recent.length ? [group('Recently used', 'g-recent', recent)] : []),
    ...(favorites.length ? [group('Favorites', 'g-favorites', favorites)] : []),
    ...(featured.length ? [group('Featured tools', 'g-featured', featured)] : []),
  ];
}

function showResults(query: string): HTMLElement[] {
  const foundTools = search(tools, query, TOOL_LIMIT).map(({ record }) =>
    toolOption(record, query, record.categoryLabel),
  );
  const foundCategories = search(categories, query, CATEGORY_LIMIT).map(({ record }) =>
    el(
      'a',
      { href: SITE + record.path, role: 'option', class: 'option', tabindex: '-1' },
      el('span', { class: 'option-name' }, highlighted(record.name, query)),
    ),
  );
  const count = foundTools.length + foundCategories.length;
  status.textContent = count ? `${count} result${count === 1 ? '' : 's'}` : 'No results';
  if (!count)
    extra.append(
      el('p', {}, `No tools match “${query}”.`),
      el('a', { href: `${SITE}/tools`, class: 'text-button' }, 'See all tools'),
    );
  return [
    ...(foundTools.length ? [group('Tools', 'g-tools', foundTools)] : []),
    ...(foundCategories.length ? [group('Categories', 'g-categories', foundCategories)] : []),
  ];
}

function render(): void {
  const query = input.value.trim();
  extra.replaceChildren();
  status.textContent = '';
  list.replaceChildren(...(query ? showResults(query) : showStart()));
  clearSearch.hidden = input.value === '';
  options = [...list.querySelectorAll<HTMLAnchorElement>('[role="option"]')];
  options.forEach((option, i) => (option.id = `option-${i}`));
  setActive(0);
}

/** A link in a popup would load the page inside the popup. */
async function open(link: HTMLAnchorElement, inBackground: boolean): Promise<void> {
  const tool = link.dataset['tool'];
  if (tool) await rememberTool(tool);
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.tabs.create({
    url: link.href,
    active: !inBackground,
    ...(tab ? { index: tab.index + 1 } : {}),
  });
  if (!inBackground) window.close();
}

input.addEventListener('input', render);
input.addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    setActive(active + (e.key === 'ArrowDown' ? 1 : -1));
  } else if (e.key === 'Enter') {
    const target = options[active];
    if (target) void open(target, e.ctrlKey || e.metaKey);
  }
});
list.addEventListener('mousemove', (e) => {
  const option = (e.target as Element).closest<HTMLAnchorElement>('[role="option"]');
  if (option && options.indexOf(option) !== active) setActive(options.indexOf(option));
});
for (const type of ['click', 'auxclick'] as const)
  document.addEventListener(type, (e) => {
    const link = (e.target as Element).closest('a');
    if (!link || e.button > 1) return;
    e.preventDefault();
    void open(link, e.button === 1 || e.ctrlKey || e.metaKey);
  });
clearSearch.addEventListener('click', () => {
  input.value = '';
  render();
  input.focus();
});
settings.addEventListener('click', () => {
  void chrome.runtime.openOptionsPage().then(() => window.close());
});

input.placeholder = `Search ${index.tools.length} tools by name or task…`;
render();
input.focus();
