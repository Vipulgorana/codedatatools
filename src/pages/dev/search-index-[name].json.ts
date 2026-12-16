/**
 * DEV-ONLY: search index built from the full fixture catalogue (/dev/search-index-fixture.json).
 * getStaticPaths returns nothing in production builds.
 */
import type { APIRoute } from 'astro';
import { fixtureRegistry } from '../../dev/fixture-registry';
import { buildSearchIndex } from '../../search/index-data';

export function getStaticPaths() {
  return import.meta.env.DEV ? [{ params: { name: 'fixture' } }] : [];
}

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildSearchIndex(fixtureRegistry())), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
