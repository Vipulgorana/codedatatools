/**
 * Search index payload (served as /search-index.json; fixture variant only on the dev server).
 * Built ONLY from published registry metadata: id, name, path, short description, aliases,
 * category names, icon. No drafts, engines, documentation bodies or SEO fields.
 */
import type { Registry } from '../registry/types';
import { getPublishedCategories, getPublishedTools, getToolsInCategory } from '../registry/queries';
import { icons, ICON_VIEWBOX, type IconName } from '../icons/material-symbols';
import type { SearchRecord } from '../lib/search';
import { COMMON_JOBS, TASKS } from './tasks';

export interface IndexTool extends SearchRecord {
  icon: IconName;
  categoryLabel: string;
  /** Present only in local `pnpm dev` for promoted drafts; never emitted in builds. */
  draft?: boolean;
}
export interface IndexCategory {
  id: string;
  name: string;
  path: string;
  description: string;
  count: number;
}
export interface SearchIndex {
  v: 1;
  tools: IndexTool[];
  categories: IndexCategory[];
  /** What the search offers before anything is typed. */
  jobs: { id: string; label: string; wideOnly?: true }[];
  /** Path data for the icons used above (keeps the palette free of the full icon module). */
  icons: Partial<Record<IconName, string>>;
  iconViewBox: string;
}

export function buildSearchIndex(reg: Registry, draftIds?: ReadonlySet<string>): SearchIndex {
  const catName = (id: string) => reg.categories.find((c) => c.id === id)?.name;
  const tasksOf = (id: string) =>
    TASKS.flatMap(({ phrases, tools }) => {
      const place = tools.indexOf(id);
      return place < 0 ? [] : phrases.map((phrase) => ({ phrase, place }));
    });
  const tools: IndexTool[] = getPublishedTools(reg).map((t) => ({
    id: t.id,
    name: t.name,
    path: `/${t.slug}`,
    description: t.shortDescription,
    aliases: t.aliases,
    categories: [t.primaryCategory, ...t.secondaryCategories]
      .map(catName)
      .filter((n): n is string => n !== undefined),
    icon: t.icon,
    categoryLabel: catName(t.primaryCategory) ?? '',
    ...(t.featured ? { featured: true } : {}),
    ...(tasksOf(t.id).length ? { tasks: tasksOf(t.id) } : {}),
    ...(draftIds?.has(t.id) ? { draft: true } : {}),
  }));
  const categories = getPublishedCategories(reg).map((c) => ({
    id: c.id,
    name: c.name,
    path: `/${c.id}`,
    description: c.shortDescription,
    count: getToolsInCategory(reg, c.id).length,
  }));
  const used = [...new Set(tools.map((t) => t.icon))];
  return {
    v: 1,
    tools,
    categories,
    jobs: COMMON_JOBS.filter((job) => tools.some((t) => t.id === job.tool)).map(
      ({ tool, ...rest }) => ({ id: tool, ...rest }),
    ),
    icons: Object.fromEntries(used.map((n) => [n, icons[n]])),
    iconViewBox: ICON_VIEWBOX,
  };
}
