/**
 * Single manifest of every generated page's SEO (build time). The sitemap is derived from this,
 * and every page renders the same PageSeo, so sitemap membership and robots tags cannot drift.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { categoryPageData, directoryData } from '../layout/discovery';
import { registry } from '../registry';
import {
  getPublishedCategories,
  getPublishedTools,
  getTotalCount,
  toolPath,
} from '../registry/queries';
import type { ToolDefinition } from '../registry/types';
import {
  categorySeo,
  directorySeo,
  guideSeo,
  guidesIndexSeo,
  homeSeo,
  toolSeo,
  type PageSeo,
} from './meta';
import { TEMPLATE_READY, contentProblems } from './readiness';

export const HOME_COPY = {
  title: 'Free Online Developer Tools',
  description:
    'Free online tools for code, text and data. Format, validate, convert and encode data directly in your browser.',
} as const;

export function homePage(): PageSeo {
  // A finished design over an empty catalogue is not indexable content.
  return homeSeo({ ...HOME_COPY, ready: TEMPLATE_READY.home && getTotalCount(registry) > 0 });
}

export function directoryPage(): PageSeo {
  return directorySeo({
    description: 'Every CodeDataTools utility for working with code, text and data.',
    // ItemList follows the visible order (SEO.md §4), so it uses the same data as the page body.
    toolPaths: directoryData(registry).groups.flatMap((g) => g.tools.map(toolPath)),
    ready: TEMPLATE_READY.directory && getTotalCount(registry) > 0,
  });
}

export function categoryPage(categoryId: string): PageSeo {
  const category = registry.categories.find((c) => c.id === categoryId);
  if (!category) throw new Error(`unknown category ${categoryId}`);
  return categorySeo({
    category,
    toolPaths: categoryPageData(registry, categoryId).groups.flatMap((g) => g.tools.map(toolPath)),
    ready: TEMPLATE_READY.category,
  });
}

export type ToolContent = CollectionEntry<'tools'> | undefined;

/** Throws for published tools whose content is missing, unapproved or contains placeholders. */
export function assertToolContentReady(tool: ToolDefinition, entry: ToolContent): void {
  const d = entry?.data;
  const texts = d
    ? [
        d.definition,
        ...d.steps,
        ...d.examples.map((e) => e.title),
        ...d.errorReference.flatMap((e) => [e.code, e.description]),
        ...d.faq.flatMap((f) => [f.question, f.answer]),
        entry?.body ?? '',
      ]
    : [];
  const problems = contentProblems(d?.review, texts);
  if (problems.length)
    throw new Error(`tool "${tool.id}" is published but not ready: ${problems.join('; ')}`);
}

export function toolPage(tool: ToolDefinition): PageSeo {
  const category = registry.categories.find((c) => c.id === tool.primaryCategory);
  if (!category) throw new Error(`tool ${tool.id}: unknown category`);
  return toolSeo({ tool, category, ready: TEMPLATE_READY.tool });
}

export async function publishedGuides(): Promise<CollectionEntry<'guides'>[]> {
  const all = await getCollection('guides');
  const published = all.filter((g) => g.data.status === 'published');
  for (const g of published) {
    const problems = contentProblems(g.data.review, [
      g.data.title,
      g.data.description,
      g.body ?? '',
    ]);
    if (problems.length)
      throw new Error(`guide "${g.id}" is published but not ready: ${problems.join('; ')}`);
  }
  return published.sort((a, b) => a.data.title.localeCompare(b.data.title, 'en'));
}

export function guidePage(g: CollectionEntry<'guides'>): PageSeo {
  return guideSeo({
    slug: g.id,
    title: g.data.title,
    description: g.data.description,
    datePublished: g.data.datePublished,
    dateModified: g.data.dateModified,
    ready: TEMPLATE_READY.guide,
  });
}

/** /guides index — exists only when ≥1 guide is published. */
export async function guidesIndexPage(): Promise<PageSeo> {
  return guidesIndexSeo({
    description:
      'Technical guides explaining the formats and standards behind CodeDataTools utilities.',
    guidePaths: (await publishedGuides()).map((g) => `/guides/${g.id}`),
    ready: TEMPLATE_READY.guide,
  });
}

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
}

/** Indexable pages only; lastmod only where a real, meaningful date exists (no build dates). */
export async function sitemapEntries(): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [];
  const add = (seo: PageSeo, lastmod?: string) => {
    if (seo.indexable && seo.canonical)
      entries.push({ loc: seo.canonical, ...(lastmod ? { lastmod } : {}) });
  };
  add(homePage());
  add(directoryPage());
  for (const c of getPublishedCategories(registry)) add(categoryPage(c.id));
  for (const t of getPublishedTools(registry)) add(toolPage(t), t.lastMeaningfulModified);
  const guides = await publishedGuides();
  if (guides.length) add(await guidesIndexPage());
  for (const g of guides) add(guidePage(g), g.data.dateModified);
  return entries;
}

/** Every live page path (used for redirect validation and link checks). */
export async function livePaths(): Promise<Set<string>> {
  const paths = new Set<string>(['/', '/tools']);
  for (const c of getPublishedCategories(registry)) paths.add(`/${c.id}`);
  for (const t of getPublishedTools(registry)) paths.add(toolPath(t));
  const guides = await publishedGuides();
  if (guides.length) paths.add('/guides');
  for (const g of guides) paths.add(`/guides/${g.id}`);
  return paths;
}

/** Published guide summaries for discovery pages (no bodies). */
export async function guideSummaries() {
  return (await publishedGuides()).map((g) => ({
    slug: g.id,
    title: g.data.title,
    description: g.data.description,
    relatedToolIds: g.data.relatedToolIds,
  }));
}
