import type { APIRoute } from 'astro';
import { sitemapUrls } from '../seo/site-pages';

const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Indexable canonical pages only, each with nothing but its <loc> (SEO.md §6, ADR-072). */
export const GET: APIRoute = async () => {
  const urls = (await sitemapUrls())
    .map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`)
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}${urls ? '\n' : ''}</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
