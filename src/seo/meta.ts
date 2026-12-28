/**
 * Central page metadata (SEO.md §3). Pages never hand-write head tags: they build a PageSeo
 * with one of these functions and render <SeoHead>. Tool/category values derive from the
 * registry; explicit `seo` overrides come from the registry entry, never duplicated elsewhere.
 */
import type { CategoryDefinition, ToolDefinition } from '../registry/types';
import {
  breadcrumbList,
  collectionPage,
  organization,
  techArticle,
  website,
  type Crumb,
  type JsonLd,
} from './jsonld';
import {
  SITE_NAME,
  SOCIAL_IMAGE,
  absoluteUrl,
  assertCanonicalPath,
  categorySocialImage,
  guideSocialImage,
  siteEnv,
  type SiteEnv,
  type SocialImage,
} from './site';

export type PageKind = 'home' | 'directory' | 'category' | 'tool' | 'guide' | 'info' | 'error';

export interface PageSeo {
  kind: PageKind;
  title: string;
  description: string;
  path: string;
  canonical: string | null;
  /** Final robots decision after environment and readiness are applied. */
  indexable: boolean;
  ogType: 'website' | 'article';
  image: SocialImage;
  breadcrumb: Crumb[];
  jsonLd: (JsonLd | null)[];
}

interface Base {
  title: string;
  description: string;
  path: string;
  /** Page-level readiness: false keeps a page noindex (placeholders, unfinished designs). */
  ready: boolean;
  env?: SiteEnv | undefined;
}

function page(kind: PageKind, b: Base, extra: Partial<PageSeo> = {}): PageSeo {
  const env = b.env ?? siteEnv();
  assertCanonicalPath(b.path);
  if (!b.title.trim() || !b.description.trim())
    throw new Error(`${b.path}: empty title or description`);
  return {
    kind,
    title: b.title,
    description: b.description,
    path: b.path,
    canonical: absoluteUrl(b.path),
    indexable: env === 'production' && b.ready,
    ogType: 'website',
    image: SOCIAL_IMAGE,
    breadcrumb: [],
    jsonLd: [],
    ...extra,
  };
}

/** The longest title check:seo accepts. */
const TITLE_LIMIT = 65;

/**
 * "<title> | Code Data Tools", unless the title already names the site or the name would push it
 * past the limit. Search results show the site name on its own line.
 */
export function fullTitle(title: string): string {
  const named = `${title} | ${SITE_NAME}`;
  return title.includes(SITE_NAME) || named.length > TITLE_LIMIT ? title : named;
}

export function homeSeo(o: {
  title: string;
  description: string;
  ready: boolean;
  env?: SiteEnv | undefined;
}): PageSeo {
  return page('home', { ...o, path: '/' }, { jsonLd: [website(), organization()] });
}

export function directorySeo(o: {
  description: string;
  toolPaths: readonly string[];
  ready: boolean;
  env?: SiteEnv | undefined;
}): PageSeo {
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'All Tools', path: '/tools' },
  ];
  return page(
    'directory',
    {
      title: 'All Developer Tools',
      description: o.description,
      path: '/tools',
      ready: o.ready,
      env: o.env,
    },
    {
      breadcrumb: crumbs,
      jsonLd: [
        breadcrumbList(crumbs),
        collectionPage('All Developer Tools', '/tools', o.toolPaths),
      ],
    },
  );
}

export function categorySeo(o: {
  category: CategoryDefinition;
  toolPaths: readonly string[];
  ready: boolean;
  env?: SiteEnv | undefined;
}): PageSeo {
  const path = `/${o.category.id}`;
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: o.category.name, path },
  ];
  return page(
    'category',
    {
      title: o.category.seo?.title ?? o.category.name,
      description: o.category.seo?.description ?? o.category.shortDescription,
      path,
      ready: o.ready,
      env: o.env,
    },
    {
      image: categorySocialImage(o.category),
      breadcrumb: crumbs,
      jsonLd: [breadcrumbList(crumbs), collectionPage(o.category.name, path, o.toolPaths)],
    },
  );
}

/** Tool pages: registry seo overrides → else name / shortDescription. BreadcrumbList only (ADR-025). */
export function toolSeo(o: {
  tool: ToolDefinition;
  category: CategoryDefinition;
  ready: boolean;
  env?: SiteEnv | undefined;
}): PageSeo {
  const path = `/${o.tool.slug}`;
  const crumbs = [
    { name: 'Home', path: '/' },
    o.tool.status === 'draft'
      ? { name: 'All tools', path: '/tools' }
      : { name: o.category.name, path: `/${o.category.id}` },
    { name: o.tool.name, path },
  ];
  return page(
    'tool',
    {
      title: o.tool.seo?.title ?? o.tool.name,
      description: o.tool.seo?.description ?? o.tool.shortDescription,
      path,
      ready: o.ready && o.tool.status === 'published',
      env: o.env,
    },
    {
      image: categorySocialImage(o.category),
      breadcrumb: crumbs,
      jsonLd: [breadcrumbList(crumbs)],
    },
  );
}

export function guideSeo(o: {
  slug: string;
  title: string;
  description: string;
  datePublished: string;
  dateModified: string;
  ready: boolean;
  env?: SiteEnv | undefined;
}): PageSeo {
  const path = `/guides/${o.slug}`;
  const image = guideSocialImage(o.slug, o.title);
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Guides', path: '/guides' },
    { name: o.title, path },
  ];
  return page(
    'guide',
    { title: o.title, description: o.description, path, ready: o.ready, env: o.env },
    {
      ogType: 'article',
      image,
      breadcrumb: crumbs,
      jsonLd: [
        breadcrumbList(crumbs),
        techArticle({
          headline: o.title,
          description: o.description,
          path,
          image: image.url,
          datePublished: o.datePublished,
          dateModified: o.dateModified,
        }),
      ],
    },
  );
}

/** /guides index: same breadcrumb and CollectionPage treatment as /tools. */
export function guidesIndexSeo(o: {
  description: string;
  guidePaths: readonly string[];
  ready: boolean;
  env?: SiteEnv | undefined;
}): PageSeo {
  const title = 'Developer Guides: JSON, YAML, Text and Images';
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Guides', path: '/guides' },
  ];
  return page(
    'directory',
    { title, description: o.description, path: '/guides', ready: o.ready, env: o.env },
    {
      breadcrumb: crumbs,
      jsonLd: [breadcrumbList(crumbs), collectionPage('Guides', '/guides', o.guidePaths)],
    },
  );
}

export function infoSeo(o: {
  title: string;
  description: string;
  path: string;
  ready: boolean;
  env?: SiteEnv | undefined;
}): PageSeo {
  return page('info', o);
}

/** 404 and other error pages: never indexable, no canonical (the URL does not exist). */
export function errorSeo(o: { title: string; description: string }): PageSeo {
  return {
    ...page('error', { ...o, path: '/', ready: false }),
    path: '',
    canonical: null,
    jsonLd: [],
  };
}
