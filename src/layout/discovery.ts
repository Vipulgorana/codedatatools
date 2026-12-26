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

/**
 * The first tools of the homepage, each with what a visitor gets: an editorial choice across
 * categories, not a ranking (ADR-105). A line fits into one row on phones.
 */
export const HOME_PICKS: readonly (readonly [id: string, line: string])[] = [
  ['compress-pdf', 'Get a PDF under a size limit.'],
  ['image-compressor', 'Get a photo under a size in KB.'],
  ['json-formatter', 'Make one-line JSON readable.'],
  ['csv-to-excel', 'Get an .xlsx that keeps ZIP codes.'],
  ['merge-pdf', 'Join PDF files into one.'],
  ['heic-to-jpg', 'Open iPhone photos anywhere.'],
  ['json-diff', 'See what changed between two files.'],
  ['word-counter', 'Count words and characters.'],
  ['sign-pdf', 'Add your signature or a date.'],
  ['image-resizer', 'Change width, height or percent.'],
  ['jwt-decoder', 'Read a token and its expiry time.'],
  ['regex-tester', 'Try a pattern on your own text.'],
  ['images-to-pdf', 'Turn photos and scans into a PDF.'],
  ['qr-code-generator', 'Make a code for a link or Wi-Fi.'],
  ['unix-timestamp-converter', 'Turn epoch time into a date.'],
  ['chart-maker', 'Make a chart from CSV or Excel.'],
  ['pdf-to-jpg', 'Save each page as a picture.'],
  ['crop-image', 'Cut out the part you need.'],
  ['text-diff', 'Compare two versions of a text.'],
  ['color-converter', 'Switch between HEX, RGB and HSL.'],
];

/** The short row under the search: a shortcut to what people come for, also hand-picked (ADR-107). */
export const HOME_QUICK: readonly string[] = [
  'json-formatter',
  'image-compressor',
  'merge-pdf',
  'qr-code-generator',
  'word-counter',
];

/** The tabs above them. Together they hold every category once. */
export const HOME_TABS: readonly { label: string; categories: readonly string[] }[] = [
  { label: 'PDF', categories: ['pdf-tools'] },
  { label: 'Images', categories: ['image-tools'] },
  { label: 'JSON', categories: ['json-tools'] },
  { label: 'CSV and charts', categories: ['csv-tools', 'chart-tools'] },
  { label: 'Text', categories: ['text-tools'] },
  { label: 'Encoding', categories: ['encoding-tools'] },
  { label: 'HTML and CSS', categories: ['html-tools', 'css-tools'] },
  { label: 'Generators', categories: ['generator-tools'] },
  { label: 'Developer', categories: ['developer-tools', 'sql-tools', 'xml-tools', 'yaml-tools'] },
];

export interface HomeTab {
  label: string;
  /** Where the tab leads without JavaScript. */
  href: string;
  /** Names of its categories, as the search index has them. */
  categoryNames: string[];
}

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
  picks: { tool: ToolDefinition; line: string }[];
  tabs: HomeTab[];
  quick: { href: string; label: string }[];
  categories: CategorySummary[];
  /** Every published tool once, under its primary category. */
  groups: DirectoryGroup[];
}

export function homeData(reg: Registry): HomeData {
  const published = getPublishedTools(reg);
  const { groups } = directoryData(reg);
  return {
    total: getTotalCount(reg),
    picks: HOME_PICKS.flatMap(([id, line]) => {
      const tool = published.find((t) => t.id === id);
      return tool ? [{ tool, line }] : [];
    }),
    tabs: HOME_TABS.flatMap(({ label, categories }) => {
      const shown = groups.map((g) => g.category).filter((c) => categories.includes(c.id));
      const [first] = shown;
      if (!first) return [];
      return [
        {
          label,
          href: shown.length === 1 ? `/${first.id}` : '/tools',
          categoryNames: shown.map((c) => c.name),
        },
      ];
    }),
    quick: [
      ...HOME_QUICK.flatMap((id) => {
        const tool = published.find((t) => t.id === id);
        return tool ? [{ href: `/${tool.slug}`, label: tool.name }] : [];
      }),
      ...groups
        .filter((g) => g.category.id === 'pdf-tools')
        .map((g) => ({ href: `/${g.category.id}`, label: g.category.name })),
    ],
    categories: categorySummaries(reg),
    groups,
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
