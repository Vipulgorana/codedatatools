import { getEntry } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { registry, toSearchRecords } from '../../src/registry';
import { loadEngine } from '../../src/registry/engines';
import { buildSlugRoutes } from '../../src/registry/routes';
import type { Registry } from '../../src/registry/types';
import { toolSeo } from '../../src/seo/meta';
import type { Engine } from '../../src/workspace/contracts';

const PROMPT_17_IDS = [
  'uuid-generator',
  'password-generator',
  'random-string-generator',
  'case-converter',
  'word-counter',
  'text-diff',
] as const;

describe('Prompt 17 — Generators & text utilities category audit', () => {
  it('keeps all six tools published with complete metadata, unique SEO/aliases, and references', () => {
    const tools = registry.tools.filter((t) => (PROMPT_17_IDS as readonly string[]).includes(t.id));
    expect(tools).toHaveLength(6);

    const otherTitles = new Set(
      registry.tools
        .filter((t) => !(PROMPT_17_IDS as readonly string[]).includes(t.id))
        .map((t) => t.seo?.title ?? '')
        .filter(Boolean),
    );
    const otherDescs = new Set(
      registry.tools
        .filter((t) => !(PROMPT_17_IDS as readonly string[]).includes(t.id))
        .map((t) => t.seo?.description ?? '')
        .filter(Boolean),
    );
    const otherAliases = new Set(
      registry.tools
        .filter((t) => !(PROMPT_17_IDS as readonly string[]).includes(t.id))
        .flatMap((t) => t.aliases.map((a) => a.toLowerCase())),
    );

    for (const t of tools) {
      expect(t.status, t.id).toBe('published');
      expect(['generator-tools', 'text-tools'], t.id).toContain(t.primaryCategory);
      expect(t.engine?.module, t.id).toBeTruthy();
      expect(t.limits, t.id).toBeDefined();
      expect(t.references.length, t.id).toBeGreaterThanOrEqual(2);
      expect(t.seo?.title?.length ?? 0, `${t.id} title`).toBeLessThanOrEqual(60);
      expect(t.seo?.description?.length ?? 0, `${t.id} desc`).toBeLessThanOrEqual(160);
      expect(otherTitles.has(t.seo?.title ?? ''), `${t.id} dup title`).toBe(false);
      expect(otherDescs.has(t.seo?.description ?? ''), `${t.id} dup desc`).toBe(false);
      otherTitles.add(t.seo?.title ?? '');
      otherDescs.add(t.seo?.description ?? '');
      for (const a of t.aliases) {
        expect(otherAliases.has(a.toLowerCase()), `${t.id} dup alias ${a}`).toBe(false);
        otherAliases.add(a.toLowerCase());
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

  it('has approved documentation for all six tools whose examples execute cleanly via real engines', async () => {
    for (const id of PROMPT_17_IDS) {
      const tool = registry.tools.find((t) => t.id === id);
      const entry = await getEntry('tools', id);
      expect(tool, id).toBeDefined();
      expect(entry, `Missing docs for ${id}`).toBeDefined();
      if (!tool || !tool.engine || !entry) continue;
      expect(entry.data.review.status, `${id} review.status`).toBe('approved');
      expect(entry.data.examples.length, `${id} examples`).toBeGreaterThanOrEqual(2);
      expect(entry.data.faq.length, `${id} faq`).toBeGreaterThanOrEqual(3);
      const mod = (await loadEngine(tool.engine.module)) as { engine: Engine };
      for (const ex of entry.data.examples) {
        const res = mod.engine(ex.input, undefined, { progress: () => undefined });
        expect(res.ok, `${id} example "${ex.title}" failed`).toBe(true);
        expect(res.output, `${id} example "${ex.title}" empty`).toBeDefined();
      }
    }
  });

  it('isolated 49-tool fixture yields valid generator-tools and text-tools routing and search discovery', () => {
    const published49: Registry = {
      categories: registry.categories,
      tools: registry.tools.map((t) =>
        t.engine &&
        [
          'json-tools',
          'xml-tools',
          'sql-tools',
          'encoding-tools',
          'html-tools',
          'css-tools',
          'generator-tools',
          'text-tools',
        ].includes(t.primaryCategory)
          ? { ...t, status: 'published' as const }
          : { ...t, status: 'draft' as const },
      ),
    };
    const routes = buildSlugRoutes(published49);
    for (const id of PROMPT_17_IDS) {
      expect(routes.some((r) => r.params.slug === id)).toBe(true);
    }
    expect(routes.some((r) => r.params.slug === 'generator-tools')).toBe(true);
    expect(routes.some((r) => r.params.slug === 'text-tools')).toBe(true);
    // Search lists tools by name, the registry by file name.
    expect(
      toSearchRecords(published49)
        .map((r) => r.id)
        .sort(),
    ).toEqual(
      published49.tools
        .filter((t) => t.status === 'published')
        .map((t) => t.id)
        .sort(),
    );
  });
});
