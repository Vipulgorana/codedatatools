import type { APIRoute } from 'astro';
import { getActiveRegistry } from '../layout/dev-discovery';
import { buildSearchIndex } from '../search/index-data';

/**
 * Published-only search index in preview/production builds; includes eligible ready drafts
 * (`draft: true`) in `pnpm dev` only, fetched lazily by the command palette / homepage sections.
 */
export const GET: APIRoute = async () => {
  const { registry: activeRegistry, draftIds } = await getActiveRegistry();
  return new Response(
    JSON.stringify(buildSearchIndex(activeRegistry, import.meta.env.DEV ? draftIds : undefined)),
    {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    },
  );
};
