import type { APIRoute } from 'astro';
import { registry } from '../registry';
import { buildRedirects } from '../seo/redirects';
import { livePaths } from '../seo/site-pages';

/**
 * Build-time manifest consumed by integrations/cloudflare-files.mjs, which writes dist/_redirects
 * (Cloudflare format) and then deletes this JSON file so it is never deployed.
 */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(buildRedirects(registry, await livePaths())), {
    headers: { 'Content-Type': 'application/json' },
  });
