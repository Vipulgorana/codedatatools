/**
 * Single manifest of every generated page's SEO (build time). The sitemap is derived from this,
 * and every page renders the same PageSeo, so sitemap membership and robots tags cannot drift.
 */
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { categoryPageData, directoryData } from '../layout/discovery';
import { groupGuides } from '../content/guide-topics';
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
  infoSeo,
  toolSeo,
  type PageSeo,
} from './meta';
import { breadcrumbList } from './jsonld';
import { TEMPLATE_READY, contentProblems } from './readiness';

export const HOME_COPY = {
  title: 'Free Online Developer Tools',
  description:
    'Format, check and convert JSON, XML and SQL, open CSV in Excel, shrink images, decode Base64 and JWTs. Free, no account, and the work is done in your browser.',
} as const;

export function homePage(): PageSeo {
  // A finished design over an empty catalogue is not indexable content.
  return homeSeo({ ...HOME_COPY, ready: TEMPLATE_READY.home && getTotalCount(registry) > 0 });
}

export function directoryPage(): PageSeo {
  return directorySeo({
    description:
      'All free tools on one page: JSON, XML, YAML, SQL, HTML and CSS, text, encoding, images and generators. Type a word to shorten the list.',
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
  const problems = contentProblems(d?.review, texts, tool.id === 'lorem-ipsum-generator');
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
      'Short guides with tested examples: fix broken JSON and XML, read cron lines, pick an image format, choose a YAML string style, repair garbled text.',
    // Same order as the visible list (SEO.md §4).
    guidePaths: groupGuides(await guideSummaries()).flatMap((t) =>
      t.guides.map((g) => `/guides/${g.slug}`),
    ),
    ready: TEMPLATE_READY.guide,
  });
}

export const INFO_PAGE_IDS = ['about', 'contact', 'privacy', 'terms'] as const;
export type InfoPageId = (typeof INFO_PAGE_IDS)[number];

/** Throws when a legal or site page is missing, unapproved or contains placeholders. */
export async function infoEntry(id: InfoPageId): Promise<CollectionEntry<'pages'>> {
  const entry = await getEntry('pages', id);
  const { lead, highlights } = entry?.data ?? {};
  const problems = contentProblems(entry?.data.review, [
    entry?.body ?? '',
    JSON.stringify({ lead, highlights }),
  ]);
  if (!entry || problems.length)
    throw new Error(`page "${id}" is not ready: ${problems.join('; ')}`);
  return entry;
}

export function infoPage(entry: CollectionEntry<'pages'>): PageSeo {
  const { title, description } = entry.data;
  const path = `/${entry.id}`;
  const breadcrumb = [
    { name: 'Home', path: '/' },
    { name: title, path },
  ];
  const seo = infoSeo({ title, description, path, ready: TEMPLATE_READY.info });
  return { ...seo, breadcrumb, jsonLd: [breadcrumbList(breadcrumb)] };
}

export interface SitemapEntry {
  url: string;
  /** Day of the last significant change. Left out where the page has no recorded date. */
  lastmod?: string;
}

/**
 * The indexable pages, grouped (ADR-072): core pages, categories in registry order, tools and
 * guides alphabetically by URL, then the site and legal pages.
 */
export async function sitemapEntries(): Promise<SitemapEntry[]> {
  const entries = (pages: (readonly [PageSeo, (string | undefined)?])[]): SitemapEntry[] =>
    pages.flatMap(([p, lastmod]) =>
      p.indexable && p.canonical ? [{ url: p.canonical, ...(lastmod ? { lastmod } : {}) }] : [],
    );
  const byUrl = (a: SitemapEntry, b: SitemapEntry) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0);
  const guides = await publishedGuides();
  const info = await Promise.all(INFO_PAGE_IDS.map(infoEntry));
  return [
    ...entries(
      [homePage(), directoryPage(), ...(guides.length ? [await guidesIndexPage()] : [])].map(
        (p) => [p] as const,
      ),
    ),
    ...entries(getPublishedCategories(registry).map((c) => [categoryPage(c.id)] as const)),
    ...entries(
      getPublishedTools(registry).map((tool) => [toolPage(tool), tool.lastMeaningfulModified]),
    ).sort(byUrl),
    ...entries(guides.map((g) => [guidePage(g), g.data.dateModified])).sort(byUrl),
    ...entries(info.map((i) => [infoPage(i), i.data.dateModified])),
  ];
}

/** Every live page path (used for redirect validation and link checks). */
export async function livePaths(): Promise<Set<string>> {
  const paths = new Set<string>(['/', '/tools']);
  for (const c of getPublishedCategories(registry)) paths.add(`/${c.id}`);
  for (const t of getPublishedTools(registry)) paths.add(toolPath(t));
  const guides = await publishedGuides();
  if (guides.length) paths.add('/guides');
  for (const g of guides) paths.add(`/guides/${g.id}`);
  for (const id of INFO_PAGE_IDS) paths.add(`/${id}`);
  return paths;
}

/** Published guide summaries for discovery pages (no bodies). */
export async function guideSummaries() {
  return (await publishedGuides()).map((g) => ({
    slug: g.id,
    title: g.data.title,
    description: g.data.description,
    topic: g.data.topic,
    relatedToolIds: g.data.relatedToolIds,
  }));
}
