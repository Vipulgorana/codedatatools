import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  categoryPageData,
  directoryData,
  homeData,
  HOME_FEATURED_LIMIT,
  HOME_QUICK_LINKS,
} from '../../src/layout/discovery';
import { fixtureRegistry } from '../../src/dev/fixture-registry';
import { registry } from '../../src/registry';
import { draft, reg, tool } from '../registry/fixtures';

const sample = reg([
  tool('zeta-tool', { featured: true }),
  tool('alpha-tool', { featured: true, secondaryCategories: ['cat-b'] }),
  tool('beta-tool', { primaryCategory: 'cat-b' }),
  draft('draft-tool', { featured: true, primaryCategory: 'cat-empty' }),
]);

describe('homepage data', () => {
  it('uses published, editorially featured tools only — never drafts', () => {
    const d = homeData(sample);
    expect(d.total).toBe(3);
    expect(d.featured.map((t) => t.id)).toEqual(['alpha-tool', 'zeta-tool']);
    expect(d.categories.map((c) => [c.category.id, c.count])).toEqual([
      ['cat-a', 2],
      ['cat-b', 2], // beta (primary) + alpha (secondary)
    ]);
  });

  it('caps featured and quick-access lists', () => {
    const many = reg(
      Array.from({ length: 20 }, (_, i) =>
        tool(`t-${String(i).padStart(2, '0')}`, { featured: true }),
      ),
    );
    const d = homeData(many);
    expect(d.featured).toHaveLength(HOME_FEATURED_LIMIT);
    expect(d.quickLinks).toHaveLength(HOME_QUICK_LINKS);
  });

  it('empty catalogue → zero totals, no sections', () => {
    const d = homeData(reg([draft('a-tool')]));
    expect(d).toMatchObject({ total: 0, featured: [], quickLinks: [], categories: [] });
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
  it('production registry exposes only published tools (39 of 42) in discovery listings', () => {
    expect(homeData(registry).total).toBe(39);
    expect(directoryData(registry).groups.map((g) => g.category.id)).toEqual(
      registry.categories.map((c) => c.id),
    );
    expect(directoryData(registry).total).toBe(39);
  });

  it('fixture registry shows the full intended catalogue (42 tools, 10 categories) without altering draft statuses', () => {
    const f = fixtureRegistry();
    expect(directoryData(f).total).toBe(42);
    expect(directoryData(f).categoryCount).toBe(10);
    expect(categoryPageData(f, 'json-tools').count).toBe(15); // 13 primary + XML→JSON + YAML→JSON
    expect(registry.tools.filter((t) => t.status === 'draft').map((t) => t.id)).toEqual([
      'csv-to-json',
      'hash-generator',
      'html-minifier',
    ]);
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
