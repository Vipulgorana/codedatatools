import { existsSync } from 'node:fs';
import { getEntry } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { registry } from '../../src/registry';
import { buildSlugRoutes } from '../../src/registry/routes';
import { buildSearchIndex } from '../../src/search/index-data';
import { toolSeo } from '../../src/seo/meta';
import { loadEngine } from '../../src/registry/engines';
import type { Engine } from '../../src/workspace/contracts';
import type { Registry } from '../../src/registry/types';
import { engine as minifyJson } from '../../src/engines/json-minify';
import { engine as formatJson } from '../../src/engines/json-format';
import { engine as validateJson } from '../../src/engines/json-validate';
import { buildJsonViewerTree } from '../../src/engines/json-viewer';
import { compareJson } from '../../src/engines/json-diff';
import { repairJsonDetailed } from '../../src/engines/json-repair';

const JSON_IDS = [
  'json-minifier',
  'json-formatter',
  'json-validator',
  'json-escape',
  'json-unescape',
  'json-viewer',
  'json-to-csv',
  'json-to-yaml',
  'json-to-xml',
  'json-to-typescript',
  'json-diff',
  'json-repair',
] as const;

describe('Prompt 13E — complete JSON category cross-tool audit', () => {
  const jsonTools = JSON_IDS.map((id) => {
    const found = registry.tools.find((t) => t.id === id);
    if (!found) throw new Error(`Missing ${id}`);
    return found;
  });

  it('has complete metadata, engines, workers, SEO titles/descriptions and unique search differentiation for all 12 tools', () => {
    const titles = new Set<string>();
    const descs = new Set<string>();
    const aliases = new Set<string>();

    for (const tool of jsonTools) {
      expect(tool.primaryCategory).toBe('json-tools');
      expect(tool.engine).toBeDefined();
      expect(tool.limits).toBeDefined();
      expect(tool.references.length).toBeGreaterThanOrEqual(1);
      expect(existsSync(`src/engines/${tool.engine?.module}/index.ts`)).toBe(true);
      expect(existsSync(`src/engines/${tool.engine?.module}/worker.ts`)).toBe(true);
      expect(tool.seo?.title).toBeTruthy();
      expect(tool.seo?.description).toBeTruthy();
      const seoMeta = toolSeo({
        tool: { ...tool, status: 'published' },
        category: {
          id: 'json-tools',
          name: 'JSON Tools',
          icon: 'data_object',
          intro: 'x',
          shortDescription: 'x',
        },
        ready: true,
        env: 'production',
      });
      expect(
        seoMeta.title.includes('Code Data Tools')
          ? seoMeta.title.length
          : `${seoMeta.title} | Code Data Tools`.length,
        tool.id,
      ).toBeLessThanOrEqual(65);
      expect(seoMeta.description.length, tool.id).toBeLessThanOrEqual(170);
      expect(titles.has(tool.seo?.title ?? '')).toBe(false);
      expect(descs.has(tool.seo?.description ?? '')).toBe(false);
      titles.add(tool.seo?.title ?? '');
      descs.add(tool.seo?.description ?? '');
      for (const a of tool.aliases) {
        expect(aliases.has(a.toLowerCase())).toBe(false);
        aliases.add(a.toLowerCase());
      }
      expect(tool.status).toBe('published');
      expect(tool.lastMeaningfulModified).toBeTruthy();
    }
  });

  it('every JSON tool has valid documentation and every documented example compiles/executes cleanly via its own engine', async () => {
    for (const tool of jsonTools) {
      const entry = await getEntry('tools', tool.id);
      expect(entry, `Missing content for ${tool.id}`).toBeDefined();
      if (!entry || !tool.engine) continue;
      expect(entry.data.examples.length).toBeGreaterThanOrEqual(1);
      expect(entry.data.faq.length).toBeGreaterThanOrEqual(3);
      const mod = (await loadEngine(tool.engine.module)) as { engine: Engine };
      for (const ex of entry.data.examples) {
        const res = mod.engine(ex.input, undefined, { progress: () => undefined });
        expect(res.ok, `${tool.id} example "${ex.title}" failed`).toBe(true);
        expect(res.output, `${tool.id} example "${ex.title}" missing output`).toBeDefined();
      }
    }
  });

  it('isolated fixture of all JSON tools (12 from Prompt 13 and the later ones) yields valid breadcrumbs, routes, and search discovery', () => {
    const jsonCat = registry.categories.find((c) => c.id === 'json-tools');
    expect(jsonCat).toBeDefined();
    if (!jsonCat) return;
    const publishedJsonRegistry: Registry = {
      categories: registry.categories,
      tools: registry.tools.map((t) => ({
        ...t,
        status: t.primaryCategory === 'json-tools' ? ('published' as const) : ('draft' as const),
      })),
    };
    const routes = buildSlugRoutes(publishedJsonRegistry);
    for (const tool of publishedJsonRegistry.tools.filter(
      (t) => t.primaryCategory === 'json-tools',
    )) {
      expect(routes.some((r) => r.params.slug === tool.slug)).toBe(true);
      const seo = toolSeo({ tool, category: jsonCat, ready: true, env: 'production' });
      expect(seo.indexable).toBe(true);
      expect(seo.breadcrumb.map((b) => b.path)).toEqual(['/', '/json-tools', `/${tool.slug}`]);
    }
    const idx = buildSearchIndex(publishedJsonRegistry);
    expect(idx.tools.map((r) => r.id).sort()).toEqual(
      [
        ...JSON_IDS,
        'csv-to-json',
        'json-schema-generator',
        'json-schema-validator',
        'jsonpath-tester',
        'json-visualizer',
        'jsonl-viewer',
        'json-to-csharp',
        'json-to-dart',
        'json-to-excel',
        'json-to-go',
        'json-to-java',
        'json-to-kotlin',
        'json-to-python',
        'json-to-rust',
        'mock-data-generator',
        'json-to-toml',
        'toml-to-json',
      ].sort(),
    );
  });

  it('shared scanner and lossless AST preserve strict equivalence and diagnostics across engines', () => {
    const ctx = { progress: () => undefined };
    const sample =
      '{"10":"ten","2":"two","big":90071992547409931234,"neg":-0,"dec":1.00,"a":1,"\\u0061":2}';
    const min = minifyJson(sample, undefined, ctx);
    const fmt = formatJson(sample, { indent: '2' }, ctx);
    const val = validateJson(sample, undefined, ctx);
    const tree = buildJsonViewerTree(sample, ctx);
    const rep = repairJsonDetailed(sample, { format: 'compact' }, ctx);
    const diff = compareJson(min.output ?? '', fmt.output ?? '', { ignoreKeyOrder: false }, ctx);

    expect(min.ok && fmt.ok && val.ok && tree.ok && rep.ok && diff.ok).toBe(true);
    if (diff.ok) {
      expect(diff.summary.added + diff.summary.removed + diff.summary.changed).toBe(0);
    }
    for (const res of [min, fmt, val, tree, rep]) {
      expect(res.diagnostics.some((d) => d.code === 'JSON_DUPLICATE_KEY')).toBe(true);
    }
  });
});
