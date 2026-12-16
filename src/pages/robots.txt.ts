import type { APIRoute } from 'astro';
import { SITE_URL, siteEnv } from '../seo/site';

/**
 * robots.txt never blocks crawling: noindex (meta + X-Robots-Tag on previews) only works if
 * crawlers can fetch the page (Google "Block search indexing with noindex"). Preview builds omit
 * the sitemap; indexing is prevented by noindex everywhere (SEO.md §2, §6).
 */
export const GET: APIRoute = () => {
  const lines =
    siteEnv() === 'production'
      ? ['User-agent: *', 'Allow: /', '', `Sitemap: ${SITE_URL}/sitemap.xml`]
      : [
          '# Preview build: every page is noindex (meta + X-Robots-Tag).',
          'User-agent: *',
          'Allow: /',
        ];
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
