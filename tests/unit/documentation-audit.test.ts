/**
 * Prompt 19 — documentation audit (AEO.md §2, §3 and §6) across every implemented tool.
 * Checks the parts of the review checklist that can be derived from code; a human still reviews
 * wording and technical meaning before publication (AEO.md §3.7).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { getCollection, getEntry } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { classifyStatus, extractReferenceUrls } from '../../scripts/check-references.mjs';
import { registry } from '../../src/registry';
import { PUBLISHED_COUNT } from '../support/catalogue';

const tools = registry.tools.filter((t) => t.engine);

/** Raised only by the JSON serializer that lives in the module YAML Formatter shares. */
const OTHER_TOOL_CODES: Record<string, readonly string[]> = {
  'yaml-formatter': [
    'YAML_NON_FINITE_NUMBER',
    'YAML_NON_STRING_KEY',
    'YAML_EXTRA_DOCUMENTS_IGNORED',
  ],
};

/** Small tools whose few problems are explained where they belong, without a section (ADR-075). */
const NO_TROUBLESHOOTING_SECTION = ['case-converter', 'lorem-ipsum-generator', 'word-counter'];

/** AEO.md §2 asks for 3–6 questions; the founder asked for 7–10 on these pages. */
const MAX_FAQ: Record<string, number> = { 'yaml-formatter': 10 };

/** Diagnostic codes written in an engine's own source and the shared modules it imports. */
function engineCodes(moduleName: string): Set<string> {
  const seen = new Set<string>();
  const codes = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/\bcode: '([A-Z][A-Z0-9_]+)'/g)) codes.add(m[1] ?? '');
    for (const m of src.matchAll(/this\.err\(\s*[^,]+,\s*'([A-Z][A-Z0-9_]+)'/g))
      codes.add(m[1] ?? '');
    for (const m of src.matchAll(/from '(\.\.?\/[^']+)'/g)) {
      const target = resolve(dirname(file), m[1] ?? '');
      if (!target.includes(`${join('src', 'engines')}`)) continue;
      visit(
        readdirSync(dirname(target)).includes(`${target.split(/[\\/]/).at(-1)}.ts`)
          ? `${target}.ts`
          : join(target, 'index.ts'),
      );
    }
  };
  visit(resolve('src/engines', moduleName, 'index.ts'));
  return codes;
}

/** Engines whose shared module also serves other tools export their own code list instead. */
async function exportedCodes(moduleName: string): Promise<string[] | null> {
  const mod = (await import(`../../src/engines/${moduleName}/index.ts`)) as Record<string, unknown>;
  const lists = Object.entries(mod).filter(([k, v]) => k.endsWith('_CODES') && Array.isArray(v));
  return lists.length ? lists.flatMap(([, v]) => v as string[]) : null;
}

const words = (text: string) => text.toLowerCase().match(/[a-z0-9']+/g) ?? [];

describe('Prompt 19 — documentation audit', () => {
  it('covers all implemented tools', () => {
    expect(tools).toHaveLength(PUBLISHED_COUNT);
  });

  it.each(tools.map((t) => t.id))('%s has every required section', async (id) => {
    const tool = tools.find((t) => t.id === id);
    const entry = await getEntry('tools', id);
    if (!tool || !entry) throw new Error(`missing docs for ${id}`);
    expect(entry.data.steps.length, 'steps').toBeGreaterThanOrEqual(3);
    expect(entry.data.faq.length, 'faq').toBeGreaterThanOrEqual(3);
    expect(entry.data.faq.length, 'faq').toBeLessThanOrEqual(MAX_FAQ[id] ?? 6);
    expect(tool.references.length, 'references').toBeGreaterThanOrEqual(1);
    expect(entry.body, 'limits section').toMatch(/^#{2,3} Limits/m);
    if (!NO_TROUBLESHOOTING_SECTION.includes(id))
      expect(entry.body, 'troubleshooting section').toMatch(/^## .*troubleshooting/im);
  });

  it.each(tools.map((t) => t.id))('%s documents every engine code', async (id) => {
    const tool = tools.find((t) => t.id === id);
    const entry = await getEntry('tools', id);
    if (!tool?.engine || !entry) throw new Error(`missing docs for ${id}`);
    const documented = entry.data.errorReference.map((e) => e.code);
    expect(new Set(documented).size, 'duplicate codes').toBe(documented.length);
    const codes = (await exportedCodes(tool.engine.module)) ?? [...engineCodes(tool.engine.module)];
    expect(codes.length).toBeGreaterThan(0);
    const allowed = [...documented, ...(OTHER_TOOL_CODES[id] ?? [])];
    expect(codes.filter((c) => !allowed.includes(c))).toEqual([]);
  });

  it('shares no long passages between tools outside the limits boilerplate', async () => {
    const SPAN = 25;
    const owner = new Map<string, string>();
    const shared = new Set<string>();
    for (const e of await getCollection('tools')) {
      const body = (e.body ?? '').replace(/^## Limits[\s\S]*?(?=^## |(?![\s\S]))/m, '');
      const passages = [
        e.data.definition,
        ...e.data.steps,
        ...e.data.faq.map((f) => f.answer),
        ...body.split(/\n+/),
      ];
      for (const p of passages) {
        const w = words(p);
        for (let i = 0; i + SPAN <= w.length; i++) {
          const key = w.slice(i, i + SPAN).join(' ');
          const first = owner.get(key);
          if (first && first !== e.id) shared.add(`${first} / ${e.id}: ${key}`);
          else owner.set(key, e.id);
        }
      }
    }
    expect([...shared]).toEqual([]);
  });

  it('gives each guide a primary reference and existing related tools', async () => {
    const ids = new Set(registry.tools.map((t) => t.id));
    for (const g of await getCollection('guides')) {
      expect(extractReferenceUrls(g.body ?? '').length, g.id).toBeGreaterThan(0);
      expect(g.data.relatedToolIds.length, g.id).toBeGreaterThan(0);
      expect(g.data.relatedToolIds.filter((id) => !ids.has(id))).toEqual([]);
    }
  });
});

describe('links between tools and guides', () => {
  it('go both ways, so neither side is a dead end', async () => {
    const tools = await getCollection('tools');
    const guides = await getCollection('guides');
    const fromTools = tools.flatMap((t) => t.data.relatedGuideIds.map((g) => `${t.id} ~ ${g}`));
    const fromGuides = guides.flatMap((g) => g.data.relatedToolIds.map((t) => `${t} ~ ${g.id}`));
    expect(fromTools.length).toBeGreaterThan(0);
    expect(fromTools.sort()).toEqual(fromGuides.sort());
  });
});

describe('reference link checker', () => {
  it('collects registry and Markdown URLs once per page', () => {
    expect(
      extractReferenceUrls(
        "url: 'https://a.example/x#one',\nurl: 'https://a.example/x#two'\n[b](https://b.example/) [local](/tools)",
      ),
    ).toEqual(['https://a.example/x', 'https://b.example/']);
  });

  it('treats only missing pages as dead', () => {
    expect([200, 301, 404, 410, 403, 429, 503].map(classifyStatus)).toEqual([
      'ok',
      'ok',
      'dead',
      'dead',
      'unknown',
      'unknown',
      'unknown',
    ]);
  });
});
