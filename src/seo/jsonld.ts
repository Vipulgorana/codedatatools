/**
 * Structured data builders (SEO.md §4, ADR-025). Only types describing visible content:
 * BreadcrumbList, WebSite, Organization (name/url/logo only), CollectionPage, TechArticle.
 * Never: SoftwareApplication/WebApplication, ratings, reviews, FAQPage, HowTo, fabricated people.
 */
import { SITE_NAME, SITE_NAME_JOINED, SITE_URL, absoluteUrl } from './site';

export type JsonLd = Record<string, unknown>;
export interface Crumb {
  name: string;
  path: string;
}

/** Google requires ≥2 items; the last item may omit `item` (it is the current page). */
export function breadcrumbList(crumbs: readonly Crumb[]): JsonLd | null {
  if (crumbs.length < 2) return null;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      ...(i < crumbs.length - 1 ? { item: absoluteUrl(c.path) } : {}),
    })),
  };
}

/** Google shows `name` above a result, and may use `alternateName` if it does not pick that one. */
export function website(): JsonLd {
  return {
    '@type': 'WebSite',
    name: SITE_NAME,
    alternateName: SITE_NAME_JOINED,
    url: `${SITE_URL}/`,
  };
}

export function organization(): JsonLd {
  return {
    '@type': 'Organization',
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/brand/apple-touch-icon.png`,
  };
}

export function collectionPage(name: string, path: string, itemPaths: readonly string[]): JsonLd {
  return {
    '@type': 'CollectionPage',
    name,
    url: absoluteUrl(path),
    ...(itemPaths.length
      ? {
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: itemPaths.map((p, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: absoluteUrl(p),
            })),
          },
        }
      : {}),
  };
}

/**
 * Content holds calendar dates. Google asks for a time zone, so they are given as noon UTC,
 * which is the same calendar day nearly everywhere.
 */
const dateTime = (date: string) => `${date}T12:00:00+00:00`;

/** Guides: author is the organisation (no fabricated people); dates come from content. */
export function techArticle(a: {
  headline: string;
  description: string;
  path: string;
  /** Full address of the sharing image. */
  image: string;
  datePublished: string;
  dateModified: string;
}): JsonLd {
  return {
    '@type': 'TechArticle',
    headline: a.headline,
    description: a.description,
    url: absoluteUrl(a.path),
    image: a.image,
    datePublished: dateTime(a.datePublished),
    dateModified: dateTime(a.dateModified),
    author: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
    publisher: organization(),
  };
}

/**
 * Serialise a @graph for <script type="application/ld+json">. Escapes "<" (prevents
 * `</script>` breakout from any string value), ">" , "&" and U+2028/U+2029 line separators.
 */
export function serializeJsonLd(nodes: readonly (JsonLd | null)[]): string | null {
  const graph = nodes.filter((n): n is JsonLd => n !== null);
  if (graph.length === 0) return null;
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
  // Each unsafe character becomes its JSON unicode escape (still valid JSON, same value).
  return json.replace(
    UNSAFE,
    (c) => `${BACKSLASH}u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

const BACKSLASH = String.fromCharCode(92);
/** < > & and the U+2028 / U+2029 line separators (built from code points, no literal escapes). */
const UNSAFE = new RegExp(`[<>&${String.fromCharCode(0x2028)}${String.fromCharCode(0x2029)}]`, 'g');
