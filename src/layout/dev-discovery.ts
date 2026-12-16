/**
 * Development-only discovery promotion (`pnpm dev`, ADR-036 / Phase 13F).
 * Promotes complete, ready draft tools (engine + worker/workspace + documentation + SEO +
 * references) into the dev-server catalogue and marks them with a `Draft` badge, while keeping
 * incomplete catalogue entries hidden and leaving preview/production builds strictly published-only.
 */
import { registry } from '../registry';
import type { Registry, ToolDefinition } from '../registry/types';

export interface DevToolReadiness {
  hasEngine: boolean;
  hasWorkspace: boolean;
  hasContent: boolean;
}

/**
 * Pure eligibility predicate so unit tests can verify complete vs. incomplete draft filtering.
 */
export function isEligibleDevTool(tool: ToolDefinition, ready: DevToolReadiness): boolean {
  if (tool.status === 'published') return true;
  if (tool.status !== 'draft') return false;
  return Boolean(
    tool.engine?.module &&
    ready.hasEngine &&
    ready.hasWorkspace &&
    ready.hasContent &&
    tool.seo?.title?.trim() &&
    tool.seo?.description?.trim() &&
    tool.references.length > 0,
  );
}

const EMPTY_IDS: ReadonlySet<string> = new Set();

/**
 * Returns the catalogue visible in the current environment plus the set of promoted draft IDs.
 * Because `import.meta.env.DEV` is statically false in `astro build`, all dynamic imports and
 * draft promotion are dead-code eliminated from preview and production bundles.
 */
export async function getActiveRegistry(): Promise<{
  registry: Registry;
  draftIds: ReadonlySet<string>;
}> {
  if (!import.meta.env.DEV) {
    return { registry, draftIds: EMPTY_IDS };
  }
  const [{ getCollection }, { hasEngineModule }, { workspaceLoaders }] = await Promise.all([
    import('astro:content'),
    import('../registry/engines'),
    import('../islands/workspace/registry'),
  ]);
  const docs = await getCollection('tools');
  const readyDocs = new Set(
    docs
      .filter(
        (d) =>
          d.data.definition.trim().length > 0 &&
          d.data.steps.length > 0 &&
          d.data.examples.length > 0,
      )
      .map((d) => d.id),
  );
  const draftIds = new Set<string>();
  const tools = registry.tools.map((t) => {
    if (
      t.status === 'draft' &&
      isEligibleDevTool(t, {
        hasEngine: Boolean(t.engine?.module && hasEngineModule(t.engine.module)),
        hasWorkspace: Object.prototype.hasOwnProperty.call(workspaceLoaders, t.id),
        hasContent: readyDocs.has(t.id),
      })
    ) {
      draftIds.add(t.id);
      return { ...t, status: 'published' as const };
    }
    return t;
  });
  return {
    registry: { categories: registry.categories, tools },
    draftIds,
  };
}
