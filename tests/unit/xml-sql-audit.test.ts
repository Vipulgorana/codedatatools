import { getEntry } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { registry } from '../../src/registry';
import { loadEngine } from '../../src/registry/engines';
import { buildSlugRoutes } from '../../src/registry/routes';
import { toSearchRecords } from '../../src/registry';
import type { Registry } from '../../src/registry/types';
import { toolSeo } from '../../src/seo/meta';
import type { Engine } from '../../src/workspace/contracts';

const PROMPT_14_IDS = [
  'xml-formatter',
  'xml-minifier',
  'xml-validator',
  'xml-to-json',
  'sql-formatter',
  'sql-minifier',
] as const;

describe('Prompt 14 — XML & SQL category audit', () => {
  it('keeps all six new tools published with complete metadata, unique SEO/aliases and authoritative references', () => {
    const tools = registry.tools.filter((t) => (PROMPT_14_IDS as readonly string[]).includes(t.id));
    expect(tools).toHaveLength(6);

    const allTitles = new Set(
      registry.tools
        .filter((t) => !(PROMPT_14_IDS as readonly string[]).includes(t.id))
        .map((t) => t.seo?.title ?? '')
        .filter(Boolean),
    );
    const allDescs = new Set(
      registry.tools
        .filter((t) => !(PROMPT_14_IDS as readonly string[]).includes(t.id))
        .map((t) => t.seo?.description ?? '')
        .filter(Boolean),
    );
    const allAliases = new Set(
      registry.tools
        .filter((t) => !(PROMPT_14_IDS as readonly string[]).includes(t.id))
        .flatMap((t) => t.aliases.map((a) => a.toLowerCase())),
    );

    for (const t of tools) {
      expect(t.status, t.id).toBe('published');
      expect(t.engine?.module, t.id).toBeTruthy();
      expect(t.limits, t.id).toBeDefined();
      expect(t.references.length, t.id).toBeGreaterThanOrEqual(2);
      expect(t.seo?.title?.length ?? 0, `${t.id} title`).toBeLessThanOrEqual(60);
      expect(t.seo?.description?.length ?? 0, `${t.id} desc`).toBeLessThanOrEqual(160);
      expect(allTitles.has(t.seo?.title ?? ''), `${t.id} dup title`).toBe(false);
      expect(allDescs.has(t.seo?.description ?? ''), `${t.id} dup desc`).toBe(false);
      allTitles.add(t.seo?.title ?? '');
      allDescs.add(t.seo?.description ?? '');
      for (const a of t.aliases) {
        expect(allAliases.has(a.toLowerCase()), `${t.id} dup alias ${a}`).toBe(false);
        allAliases.add(a.toLowerCase());
      }
      const cat = registry.categories.find((c) => c.id === t.primaryCategory);
      expect(cat).toBeDefined();
      if (cat) {
        const meta = toolSeo({
          tool: { ...t, status: 'published' },
          category: cat,
          ready: true,
          env: 'production',
        });
        expect(meta.title.length, `${t.id} full title`).toBeLessThanOrEqual(80);
      }
    }
  });

  it('has approved documentation for all six tools whose examples compile cleanly through their real engines', async () => {
    for (const id of PROMPT_14_IDS) {
      const tool = registry.tools.find((t) => t.id === id);
      const entry = await getEntry('tools', id);
      expect(tool, id).toBeDefined();
      expect(entry, `Missing docs for ${id}`).toBeDefined();
      if (!tool || !tool.engine || !entry) continue;
      expect(entry.data.review.status, `${id} review.status`).toBe('approved');
      expect(entry.data.examples.length, `${id} examples`).toBeGreaterThanOrEqual(2);
      expect(entry.data.faq.length, `${id} faq`).toBeGreaterThanOrEqual(2);
      const mod = (await loadEngine(tool.engine.module)) as { engine: Engine };
      for (const ex of entry.data.examples) {
        const res = mod.engine(ex.input, undefined, { progress: () => undefined });
        expect(res.ok, `${id} example "${ex.title}" failed`).toBe(true);
        expect(res.output, `${id} example "${ex.title}" empty`).toBeDefined();
      }
    }
  });

  it('isolated 22-tool fixture yields valid XML/SQL category routing and search discovery', () => {
    const published22: Registry = {
      categories: registry.categories,
      tools: registry.tools.map((t) =>
        t.engine && ['json-tools', 'xml-tools', 'sql-tools'].includes(t.primaryCategory)
          ? { ...t, status: 'published' as const }
          : { ...t, status: 'draft' as const },
      ),
    };
    const routes = buildSlugRoutes(published22);
    for (const id of PROMPT_14_IDS) {
      expect(routes.some((r) => r.params.slug === id)).toBe(true);
    }
    expect(routes.some((r) => r.params.slug === 'xml-tools')).toBe(true);
    expect(routes.some((r) => r.params.slug === 'sql-tools')).toBe(true);
    expect(toSearchRecords(published22).map((r) => r.id)).toEqual(
      published22.tools.filter((t) => t.status === 'published').map((t) => t.id),
    );
  });
});
