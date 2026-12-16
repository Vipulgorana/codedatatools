/**
 * DEV-ONLY fixture: the real 40-tool catalogue with every tool treated as published, so the
 * discovery layouts can be inspected and tested at full size before tools exist.
 * Imported ONLY by src/pages/dev/** (no production paths in builds) and tests. Never import this
 * from production pages, the registry, SEO, sitemap or search code — `check:build` and a unit
 * test guard this.
 */
import { registry } from '../registry';
import type { Registry } from '../registry/types';

export function fixtureRegistry(): Registry {
  return {
    categories: registry.categories,
    tools: registry.tools.map((t) => ({ ...t, status: 'published' as const })),
  };
}
