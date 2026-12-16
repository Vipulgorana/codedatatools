/**
 * Unified flat routing (ADR-008): one `[slug]` route serves tools and categories. Only published
 * tools and categories with ≥1 published member produce paths; drafts produce nothing.
 */
import type { CategoryDefinition, Registry, ToolDefinition } from './types';
import {
  canonicalUrl,
  categoryPath,
  getCategory,
  getCategoryGroups,
  getPublishedCategories,
  getPublishedTools,
  getRelatedTools,
  getToolsInCategory,
  toolPath,
} from './queries';

export interface ToolPageData {
  kind: 'tool';
  tool: ToolDefinition;
  category: CategoryDefinition;
  related: ToolDefinition[];
  canonical: string;
  /** Home → category → tool (SEO.md §5). */
  breadcrumb: { name: string; path: string }[];
}

export interface CategoryPageData {
  kind: 'category';
  category: CategoryDefinition;
  count: number;
  groups: { heading: string; tools: ToolDefinition[] }[];
  canonical: string;
  breadcrumb: { name: string; path: string }[];
}

export type SlugPageData = ToolPageData | CategoryPageData;
export interface SlugRoute {
  params: { slug: string };
  props: SlugPageData;
}

export function buildSlugRoutes(reg: Registry): SlugRoute[] {
  const routes: SlugRoute[] = [];
  for (const tool of getPublishedTools(reg)) {
    const category = getCategory(reg, tool.primaryCategory);
    if (!category) throw new Error(`tool "${tool.id}": unknown primary category`);
    routes.push({
      params: { slug: tool.slug },
      props: {
        kind: 'tool',
        tool,
        category,
        related: getRelatedTools(reg, tool.id),
        canonical: canonicalUrl(toolPath(tool)),
        breadcrumb: [
          { name: 'Home', path: '/' },
          { name: category.name, path: categoryPath(category) },
          { name: tool.name, path: toolPath(tool) },
        ],
      },
    });
  }
  for (const category of getPublishedCategories(reg)) {
    routes.push({
      params: { slug: category.id },
      props: {
        kind: 'category',
        category,
        count: getToolsInCategory(reg, category.id).length,
        groups: getCategoryGroups(reg, category.id),
        canonical: canonicalUrl(categoryPath(category)),
        breadcrumb: [
          { name: 'Home', path: '/' },
          { name: category.name, path: categoryPath(category) },
        ],
      },
    });
  }
  const seen = new Set<string>();
  for (const r of routes) {
    if (seen.has(r.params.slug)) throw new Error(`route collision on /${r.params.slug}`);
    seen.add(r.params.slug);
  }
  return routes;
}
