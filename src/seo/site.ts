/**
 * Site identity and environment for SEO (docs/SEO.md). Builds are NON-production unless
 * PUBLIC_SITE_ENV=production is set explicitly, so a forgotten variable can only ever produce
 * an unindexable build — never an indexable preview.
 */
import type { CategoryDefinition } from '../registry/types';

export const SITE_URL = 'https://codedatatools.com';
export const SITE_NAME = 'Code Data Tools';
/** The spelling of the address, which people may also search. */
export const SITE_NAME_JOINED = 'CodeDataTools';
/** Open Graph requires language_TERRITORY; the copy uses US spelling. `<html lang>` stays `en`. */
export const OG_LOCALE = 'en_US';

export interface SocialImage {
  url: string;
  type: string;
  width: number;
  height: number;
  alt: string;
}

/** Sharing image for pages without one of their own, drawn by scripts/build-og-image.mjs (DESIGN.md §3.8). */
export const SOCIAL_IMAGE: SocialImage = {
  url: `${SITE_URL}/brand/sharing/site.png`,
  type: 'image/png',
  width: 1200,
  height: 630,
  alt: 'Code Data Tools: free online tools for code, text and data, above the JSON Formatter with an order formatted in it.',
};

/** Sharing image of a category page and its tools, drawn by the same script. */
export function categorySocialImage(category: CategoryDefinition): SocialImage {
  return {
    ...SOCIAL_IMAGE,
    url: `${SITE_URL}/brand/sharing/${category.id}.png`,
    alt: `${SITE_NAME} ${category.name}: ${category.shortDescription}`,
  };
}

/** Sharing image of a guide, drawn by the same script. */
export function guideSocialImage(slug: string, title: string): SocialImage {
  return {
    ...SOCIAL_IMAGE,
    url: `${SITE_URL}/brand/sharing/guides/${slug}.png`,
    alt: `${SITE_NAME} guide: ${title}`,
  };
}

export type SiteEnv = 'production' | 'preview';

export function siteEnv(value: string | undefined = import.meta.env.PUBLIC_SITE_ENV): SiteEnv {
  return value === 'production' ? 'production' : 'preview';
}

/** Path rules: leading slash, no trailing slash (except "/"), no query/fragment, lowercase. */
const PATH = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/;

export function assertCanonicalPath(path: string): string {
  if (!PATH.test(path)) throw new Error(`Non-canonical path "${path}" (see SEO.md §1)`);
  return path;
}

export function absoluteUrl(path: string): string {
  assertCanonicalPath(path);
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}
