/**
 * Site identity and environment for SEO (docs/SEO.md). Builds are NON-production unless
 * PUBLIC_SITE_ENV=production is set explicitly, so a forgotten variable can only ever produce
 * an unindexable build — never an indexable preview.
 */
export const SITE_URL = 'https://codedatatools.com';
export const SITE_NAME = 'CodeDataTools';
/** Open Graph requires language_TERRITORY; the copy uses US spelling. `<html lang>` stays `en`. */
export const OG_LOCALE = 'en_US';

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
