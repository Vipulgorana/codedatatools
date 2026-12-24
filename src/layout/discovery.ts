/**
 * Data for the discovery pages (homepage, /tools, category pages). Pure functions over a Registry
 * so production pages and dev-only fixture previews share the exact same logic.
 * Everything is PUBLISHED-only.
 */
import type { CategoryDefinition, Registry, ToolDefinition } from '../registry/types';
import {
  getCategoryGroups,
  getPublishedCategories,
  getPublishedTools,
  getToolsInCategory,
  getTotalCount,
} from '../registry/queries';

/** Tools under the search field of the homepage: an editorial choice across categories, not a ranking. */
export const HOME_QUICK_LINKS: readonly string[] = [
  'json-formatter',
  'json-diff',
  'jwt-decoder',
  'image-compressor',
  'regex-tester',
  'unix-timestamp-converter',
];

export interface CategorySummary {
  category: CategoryDefinition;
  count: number;
}

export function categorySummaries(reg: Registry): CategorySummary[] {
  return getPublishedCategories(reg).map((category) => ({
    category,
    count: getToolsInCategory(reg, category.id).length,
  }));
}

export interface HomeData {
  total: number;
  quickLinks: ToolDefinition[];
  categories: CategorySummary[];
  /** Every published tool once, under its primary category. */
  groups: DirectoryGroup[];
}

export function homeData(reg: Registry): HomeData {
  const published = getPublishedTools(reg);
  return {
    total: getTotalCount(reg),
    quickLinks: HOME_QUICK_LINKS.flatMap((id) => published.find((t) => t.id === id) ?? []),
    categories: categorySummaries(reg),
    groups: directoryData(reg).groups,
  };
}

export interface DirectoryGroup {
  category: CategoryDefinition;
  /** Tools whose PRIMARY category is this one (each tool listed once on /tools). */
  tools: ToolDefinition[];
}

export interface DirectoryData {
  total: number;
  categoryCount: number;
  groups: DirectoryGroup[];
}

export function directoryData(reg: Registry): DirectoryData {
  const published = getPublishedTools(reg); // alphabetical
  const groups = reg.categories
    .map((category) => ({
      category,
      tools: published.filter((t) => t.primaryCategory === category.id),
    }))
    .filter((g) => g.tools.length > 0);
  return { total: published.length, categoryCount: groups.length, groups };
}

export interface CategoryPageData {
  category: CategoryDefinition;
  count: number;
  groups: { heading: string; tools: ToolDefinition[] }[];
  /** Other published categories sharing at least one published tool (via secondary membership). */
  related: CategorySummary[];
}

export function categoryPageData(reg: Registry, categoryId: string): CategoryPageData {
  const category = reg.categories.find((c) => c.id === categoryId);
  if (!category) throw new Error(`unknown category ${categoryId}`);
  const members = getToolsInCategory(reg, categoryId);
  const linked = new Set<string>();
  for (const t of members)
    for (const c of [t.primaryCategory, ...t.secondaryCategories])
      if (c !== categoryId) linked.add(c);
  return {
    category,
    count: members.length,
    groups: getCategoryGroups(reg, categoryId),
    related: categorySummaries(reg).filter((s) => linked.has(s.category.id)),
  };
}

/** Display label for a tool's primary category (cards on /tools and the homepage). */
export function categoryName(reg: Registry, tool: ToolDefinition): string {
  return reg.categories.find((c) => c.id === tool.primaryCategory)?.name ?? '';
}
