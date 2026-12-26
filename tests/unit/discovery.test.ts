import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  categoryPageData,
  directoryData,
  homeData,
  HOME_PICKS,
  HOME_TABS,
} from '../../src/layout/discovery';
import { fixtureRegistry } from '../../src/dev/fixture-registry';
import { buildSearchIndex } from '../../src/search/index-data';
import { registry } from '../../src/registry';
import { draft, reg, tool } from '../registry/fixtures';
import { CATEGORY_COUNT, PUBLISHED_COUNT, TOOL_COUNT } from '../support/catalogue';

const sample = reg([
  tool('zeta-tool', { featured: true }),
  tool('alpha-tool', { featured: true, secondaryCategories: ['cat-b'] }),
  tool('beta-tool', { primaryCategory: 'cat-b' }),
  draft('draft-tool', { featured: true, primaryCategory: 'cat-empty' }),
]);

describe('homepage data', () => {
  it('uses published tools only, each once under its primary category', () => {
    const d = homeData(sample);
    expect(d.total).toBe(3);
    expect(d.groups.map((g) => [g.category.id, g.tools.map((t) => t.id)])).toEqual([
      ['cat-a', ['alpha-tool', 'zeta-tool']],
      ['cat-b', ['beta-tool']],
    ]);
    expect(d.categories.map((c) => [c.category.id, c.count])).toEqual([
      ['cat-a', 2],
      ['cat-b', 2], // beta (primary) + alpha (secondary)
    ]);
  });

  it('the tabs hold every category once, by the names in the search index', () => {
    const { tabs } = homeData(registry);
    expect(HOME_TABS.flatMap((t) => t.categories).toSorted()).toEqual(
      registry.categories.map((c) => c.id).toSorted(),
    );
    const names = new Set(buildSearchIndex(registry).tools.map((t) => t.categoryLabel));
    expect(tabs.flatMap((t) => t.categoryNames).toSorted()).toEqual([...names].toSorted());
  });

  it('every tool has a picture', () => {
    const drawn = readFileSync('src/icons/tool-pictures.svg', 'utf8');
    const missing = registry.tools.filter(
      (t) => t.status === 'published' && !drawn.includes(`<symbol id="${t.slug}"`),
    );
    expect(missing.map((t) => t.slug)).toEqual([]);
  });

  it('the first tools are published tools, in the chosen order', () => {
    expect(homeData(registry).picks.map((p) => p.tool.id)).toEqual(HOME_PICKS.map(([id]) => id));
    expect(homeData(reg([draft('json-diff'), tool('json-formatter')])).picks).toHaveLength(1);
  });

  it('empty catalogue → zero totals, no sections', () => {
    const d = homeData(reg([draft('a-tool')]));
    expect(d).toMatchObject({ total: 0, picks: [], tabs: [], categories: [], groups: [] });
  });
});

describe('directory data', () => {
  it('lists each published tool once, under its primary category, alphabetically', () => {
    const d = directoryData(sample);
    expect(d.total).toBe(3);
    expect(d.categoryCount).toBe(2);
    expect(d.groups.map((g) => [g.category.id, g.tools.map((t) => t.id)])).toEqual([
      ['cat-a', ['alpha-tool', 'zeta-tool']],
      ['cat-b', ['beta-tool']],
    ]);
    const listed = d.groups.flatMap((g) => g.tools.map((t) => t.id));
    expect(new Set(listed).size).toBe(listed.length);
  });
});

describe('category page data', () => {
  it('counts primary + secondary members and links categories that share tools', () => {
    const d = categoryPageData(sample, 'cat-b');
    expect(d.count).toBe(2);
    expect(d.groups.flatMap((g) => g.tools.map((t) => t.id))).toEqual(['alpha-tool', 'beta-tool']);
    expect(d.related.map((r) => r.category.id)).toEqual(['cat-a']);
  });

  it('throws for unknown categories', () => {
    expect(() => categoryPageData(sample, 'nope')).toThrow(/unknown category/);
  });
});

describe('real catalogue vs dev fixture', () => {
  it('production registry exposes only published tools in discovery listings', () => {
    expect(homeData(registry).total).toBe(PUBLISHED_COUNT);
    expect(directoryData(registry).groups.map((g) => g.category.id)).toEqual(
      registry.categories.map((c) => c.id),
    );
    expect(directoryData(registry).total).toBe(PUBLISHED_COUNT);
  });

  it('lists every published tool on /tools, in search and in its category tiles', () => {
    const published = registry.tools.filter((t) => t.status === 'published');
    const ids = published.map((t) => t.id).sort();
    const listed = directoryData(registry).groups.flatMap((g) => g.tools.map((t) => t.id));
    expect(listed.sort()).toEqual(ids);
    expect(
      buildSearchIndex(registry)
        .tools.map((t) => t.id)
        .sort(),
    ).toEqual(ids);
    expect(homeData(registry).categories.map((c) => [c.category.id, c.count])).toEqual(
      registry.categories.map((c) => [
        c.id,
        published.filter((t) => [t.primaryCategory, ...t.secondaryCategories].includes(c.id))
          .length,
      ]),
    );
  });

  it('fixture registry shows the full intended catalogue without altering draft statuses', () => {
    const f = fixtureRegistry();
    expect(directoryData(f).total).toBe(TOOL_COUNT);
    expect(directoryData(f).categoryCount).toBe(CATEGORY_COUNT);
    expect(categoryPageData(f, 'json-tools').count).toBe(
      registry.tools.filter(
        (t) =>
          t.primaryCategory === 'json-tools' ||
          (t.secondaryCategories as readonly string[]).includes('json-tools'),
      ).length,
    );
    expect(registry.tools.filter((t) => t.status === 'draft')).toHaveLength(1);
  });

  it('the fixture registry is imported only by dev pages', () => {
    const offenders: string[] = [];
    (function walk(dir: string) {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/fixture-registry/.test(readFileSync(p, 'utf8')) && !/[\\/](dev)[\\/]/.test(p))
          offenders.push(p);
      }
    })('src');
    expect(offenders).toEqual([]);
  });
});
