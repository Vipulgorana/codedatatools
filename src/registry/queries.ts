/**
 * Pure registry queries. Every public-facing selector returns PUBLISHED tools only and never a
 * hardcoded count (ADR-017, ADR-026). All functions take the registry explicitly so tests can
 * pass fixtures.
 */
import type { CategoryDefinition, Registry, ToolDefinition } from './types';

export const SITE = 'https://codedatatools.com';

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });

export function isPublished(tool: ToolDefinition): boolean {
  return tool.status === 'published';
}

/** Published tools, alphabetical by name. */
export function getPublishedTools(reg: Registry): ToolDefinition[] {
  return reg.tools.filter(isPublished).sort(byName);
}

/** Unique published tools (a tool in several categories counts once). */
export function getTotalCount(reg: Registry): number {
  return reg.tools.filter(isPublished).length;
}

export function isMemberOf(tool: ToolDefinition, categoryId: string): boolean {
  return tool.primaryCategory === categoryId || tool.secondaryCategories.includes(categoryId);
}

/** Published tools whose primary OR secondary category is `categoryId`, alphabetical. */
export function getToolsInCategory(reg: Registry, categoryId: string): ToolDefinition[] {
  return getPublishedTools(reg).filter((t) => isMemberOf(t, categoryId));
}

/** Count per category (primary + secondary memberships). Sums may exceed the total by design. */
export function getCategoryCounts(reg: Registry): Map<string, number> {
  return new Map(reg.categories.map((c) => [c.id, getToolsInCategory(reg, c.id).length]));
}

/** Categories with ≥1 published member, in registry order. */
export function getPublishedCategories(reg: Registry): CategoryDefinition[] {
  return reg.categories.filter((c) => getToolsInCategory(reg, c.id).length > 0);
}

export function getFeaturedTools(reg: Registry): ToolDefinition[] {
  return getPublishedTools(reg).filter((t) => t.featured);
}

/** Related tools in declared order, published only, never the tool itself. */
export function getRelatedTools(reg: Registry, toolId: string): ToolDefinition[] {
  const tool = reg.tools.find((t) => t.id === toolId);
  if (!tool) return [];
  return tool.relatedToolIds
    .filter((id) => id !== toolId)
    .map((id) => reg.tools.find((t) => t.id === id))
    .filter((t): t is ToolDefinition => t !== undefined && isPublished(t));
}

/** Published tool by current slug (drafts are invisible). */
export function getToolBySlug(reg: Registry, slug: string): ToolDefinition | undefined {
  return reg.tools.find((t) => t.slug === slug && isPublished(t));
}

export function getCategory(reg: Registry, id: string): CategoryDefinition | undefined {
  return reg.categories.find((c) => c.id === id);
}

export function toolPath(tool: ToolDefinition): string {
  return `/${tool.slug}`;
}
export function categoryPath(category: CategoryDefinition): string {
  return `/${category.id}`;
}
export function canonicalUrl(path: string): string {
  return path === '/' ? `${SITE}/` : `${SITE}${path}`;
}

/** Task groups for a category page; published members not in any group go to "More tools". */
export function getCategoryGroups(
  reg: Registry,
  categoryId: string,
): { heading: string; tools: ToolDefinition[] }[] {
  const category = getCategory(reg, categoryId);
  const members = getToolsInCategory(reg, categoryId);
  if (!category?.taskGroups) return members.length ? [{ heading: '', tools: members }] : [];
  const grouped = new Set<string>();
  const groups = category.taskGroups
    .map((g) => {
      const tools = g.toolIds
        .map((id) => members.find((t) => t.id === id))
        .filter((t): t is ToolDefinition => t !== undefined);
      tools.forEach((t) => grouped.add(t.id));
      return { heading: g.heading, tools };
    })
    .filter((g) => g.tools.length > 0);
  const rest = members.filter((t) => !grouped.has(t.id));
  return rest.length ? [...groups, { heading: 'More tools', tools: rest }] : groups;
}

export interface SearchRecord {
  id: string;
  name: string;
  path: string;
  description: string;
  aliases: readonly string[];
  categories: string[];
}

/** Input for the search index (Prompt 09). Published tools only. */
export function toSearchRecords(reg: Registry): SearchRecord[] {
  return getPublishedTools(reg).map((t) => ({
    id: t.id,
    name: t.name,
    path: toolPath(t),
    description: t.shortDescription,
    aliases: t.aliases,
    categories: [t.primaryCategory, ...t.secondaryCategories]
      .map((id) => getCategory(reg, id)?.name)
      .filter((n): n is string => n !== undefined),
  }));
}
