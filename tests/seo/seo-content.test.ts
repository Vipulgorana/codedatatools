/**
 * Prompt 21 — metadata and answer content for EVERY registered tool, drafts included, so a draft
 * cannot reach publication with metadata the built-output checker would reject (SEO.md §10).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getCollection } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { categoryPageData, directoryData } from '../../src/layout/discovery';
import { registry } from '../../src/registry';
import type { Registry } from '../../src/registry/types';
import { fullTitle, guidesIndexSeo } from '../../src/seo/meta';
import { categoryPage, directoryPage } from '../../src/seo/site-pages';

const CONTENT = 'src/content/tools';

const itemPaths = (jsonLd: readonly unknown[]): string[] =>
  (
    jsonLd.find((n) => (n as { '@type'?: string })?.['@type'] === 'CollectionPage') as {
      mainEntity: { itemListElement: { url: string }[] };
    }
  ).mainEntity.itemListElement.map((i) => new URL(i.url).pathname);

describe('Prompt 21 — search metadata', () => {
  it('keeps every tool title and description within the limits, drafts included', () => {
    const long = registry.tools.flatMap((t) => {
      const title = fullTitle(t.seo?.title ?? t.name);
      const description = t.seo?.description ?? t.shortDescription;
      return [
        ...(title.length > 65 ? [`${t.id}: title ${title.length}`] : []),
        ...(description.length > 170 ? [`${t.id}: description ${description.length}`] : []),
      ];
    });
    expect(long).toEqual([]);
  });

  // The searched wording comes first on these pages (SEO_RESEARCH.md, "Ranked build list").
  const LEADS_WITH_SEARCH_TERM = ['number-base-converter', 'unix-timestamp-converter'];

  it('uses unique titles and descriptions, with the tool name first in almost every title', () => {
    const titles = [
      ...registry.tools.map((t) => t.seo?.title ?? t.name),
      ...registry.categories.map((c) => c.seo?.title ?? c.name),
    ];
    const descriptions = [
      ...registry.tools.map((t) => t.seo?.description ?? t.shortDescription),
      ...registry.categories.map((c) => c.seo?.description ?? c.shortDescription),
    ];
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const t of registry.tools) {
      const title = t.seo?.title ?? t.name;
      if (LEADS_WITH_SEARCH_TERM.includes(t.id)) expect(title, t.id).toContain(t.name);
      else expect(title.startsWith(t.name), t.id).toBe(true);
    }
  });

  it('gives every category page its own title and a full description', () => {
    for (const c of registry.categories) {
      const { title, description } = categoryPage(c.id);
      expect(title, c.id).not.toBe(c.name);
      expect(title.startsWith(c.name), c.id).toBe(true);
      expect(fullTitle(title).length, c.id).toBeLessThanOrEqual(60);
      expect(description.length, c.id).toBeGreaterThanOrEqual(110);
      expect(description.length, c.id).toBeLessThanOrEqual(160);
    }
  });

  it('does not describe unimplemented tools on category pages', () => {
    const html = registry.categories.find((c) => c.id === 'html-tools');
    expect(registry.tools.find((t) => t.id === 'html-minifier')).not.toHaveProperty('engine');
    expect(`${html?.intro} ${html?.shortDescription} ${html?.seo?.description}`).not.toMatch(
      /minif/i,
    );
  });
});

describe('Prompt 21 — ItemList order', () => {
  it('matches the visible order on the directory and every category page', () => {
    const visible = (groups: { tools: { slug: string }[] }[]) =>
      groups.flatMap((g) => g.tools.map((t) => `/${t.slug}`));
    expect(itemPaths(directoryPage().jsonLd)).toEqual(visible(directoryData(registry).groups));
    for (const id of ['json-tools', 'xml-tools', 'yaml-tools'])
      expect(itemPaths(categoryPage(id).jsonLd), id).toEqual(
        visible(categoryPageData(registry, id).groups),
      );
  });

  it('would differ from alphabetical order once every draft is published', () => {
    const all: Registry = {
      ...registry,
      tools: registry.tools.map((t) => ({ ...t, status: 'published' as const })),
    };
    const grouped = directoryData(all).groups.flatMap((g) => g.tools.map((t) => t.name));
    expect(grouped).not.toEqual([...grouped].sort((a, b) => a.localeCompare(b, 'en')));
  });

  it('gives the guides index a breadcrumb and a list of its guides', () => {
    const seo = guidesIndexSeo({
      description: 'D',
      guidePaths: ['/guides/b', '/guides/a'],
      ready: true,
      env: 'production',
    });
    expect(seo).toMatchObject({ path: '/guides', indexable: true });
    expect(seo.breadcrumb.map((c) => c.path)).toEqual(['/', '/guides']);
    expect(itemPaths(seo.jsonLd)).toEqual(['/guides/b', '/guides/a']);
  });
});

describe('Prompt 21 — answers survive YAML parsing', () => {
  // In an unquoted YAML value, " #" starts a comment, so the rest of the sentence disappears.
  it.each(readdirSync(CONTENT).filter((f) => f.endsWith('.md')))('%s', (file) => {
    const lines = (readFileSync(join(CONTENT, file), 'utf8').split(/^---$/m)[1] ?? '').split('\n');
    const cut: string[] = [];
    let block = -1;
    for (const line of lines) {
      const indent = line.search(/\S/);
      if (block >= 0 && (indent > block || indent < 0)) continue;
      block = /: [|>][-+]?\d*$/.test(line) ? indent : -1;
      const value = line.replace(/^\s*(?:- )?(?:\w+: )?/, '');
      if (!/^['"]/.test(value) && / #/.test(value)) cut.push(line.trim());
    }
    expect(cut).toEqual([]);
  });

  it('phrases every FAQ entry as a complete question with an answer', async () => {
    for (const e of await getCollection('tools'))
      for (const f of e.data.faq) {
        expect(f.question, e.id).toMatch(/\?$/);
        expect(f.answer, `${e.id}: ${f.question}`).toMatch(/[.!?)"'`]$/);
      }
  });
});
