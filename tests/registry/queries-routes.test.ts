import { describe, expect, it } from 'vitest';
import {
  getCategoryCounts,
  getCategoryGroups,
  getFeaturedTools,
  getPublishedCategories,
  getPublishedTools,
  getRelatedTools,
  getToolBySlug,
  getTotalCount,
  toSearchRecords,
} from '../../src/registry/queries';
import { buildSlugRoutes } from '../../src/registry/routes';
import { draft, reg, tool } from './fixtures';

const sample = reg([
  tool('zeta-tool', { featured: true, relatedToolIds: ['alpha-tool', 'hidden-draft'] }),
  tool('alpha-tool', { secondaryCategories: ['cat-b'], aliases: ['first'] }),
  tool('beta-tool', { primaryCategory: 'cat-b', featured: false }),
  draft('hidden-draft', { featured: true, secondaryCategories: ['cat-b'] }),
]);

describe('registry queries', () => {
  it('lists published tools alphabetically and excludes drafts', () => {
    expect(getPublishedTools(sample).map((t) => t.id)).toEqual([
      'alpha-tool',
      'beta-tool',
      'zeta-tool',
    ]);
  });

  it('counts unique tools once even with several categories', () => {
    expect(getTotalCount(sample)).toBe(3);
  });

  it('category counts include secondary memberships and may sum above the total', () => {
    const counts = getCategoryCounts(sample);
    expect(counts.get('cat-a')).toBe(2); // zeta (primary), alpha (primary)
    expect(counts.get('cat-b')).toBe(2); // beta (primary), alpha (secondary); draft excluded
    expect(counts.get('cat-empty')).toBe(0);
    expect([...counts.values()].reduce((a, b) => a + b, 0)).toBeGreaterThan(getTotalCount(sample));
  });

  it('featured, related and slug lookup never expose drafts', () => {
    expect(getFeaturedTools(sample).map((t) => t.id)).toEqual(['zeta-tool']);
    expect(getRelatedTools(sample, 'zeta-tool').map((t) => t.id)).toEqual(['alpha-tool']);
    expect(getToolBySlug(sample, 'hidden-draft')).toBeUndefined();
    expect(getToolBySlug(sample, 'beta-tool')?.id).toBe('beta-tool');
  });

  it('published categories exclude categories without published members', () => {
    expect(getPublishedCategories(sample).map((c) => c.id)).toEqual(['cat-a', 'cat-b']);
  });

  it('search records contain published tools only, with aliases and category names', () => {
    const records = toSearchRecords(sample);
    expect(records.map((r) => r.id)).not.toContain('hidden-draft');
    expect(records.find((r) => r.id === 'alpha-tool')).toMatchObject({
      path: '/alpha-tool',
      aliases: ['first'],
      categories: ['Category A', 'Category B'],
    });
  });

  it('task groups keep declared order, skip drafts and collect ungrouped tools', () => {
    const r = reg(
      [tool('one'), tool('two'), tool('three'), draft('four')],
      [
        {
          id: 'cat-a',
          name: 'A',
          icon: 'code',
          intro: 'A.',
          shortDescription: 'A',
          taskGroups: [
            { heading: 'G1', toolIds: ['two', 'one'] },
            { heading: 'G2', toolIds: ['four'] },
          ],
        },
      ],
    );
    expect(getCategoryGroups(r, 'cat-a').map((g) => [g.heading, g.tools.map((t) => t.id)])).toEqual(
      [
        ['G1', ['two', 'one']],
        ['More tools', ['three']],
      ],
    );
  });
});

describe('static routes', () => {
  it('generates one route per published tool and per non-empty category only', () => {
    const slugs = buildSlugRoutes(sample)
      .map((r) => r.params.slug)
      .sort();
    expect(slugs).toEqual(['alpha-tool', 'beta-tool', 'cat-a', 'cat-b', 'zeta-tool']);
  });

  it('tool page data carries canonical URL, breadcrumb and published related tools', () => {
    const page = buildSlugRoutes(sample).find((r) => r.params.slug === 'zeta-tool')?.props;
    expect(page?.kind).toBe('tool');
    if (page?.kind !== 'tool') return;
    expect(page.canonical).toBe('https://codedatatools.com/zeta-tool');
    expect(page.breadcrumb.map((b) => b.path)).toEqual(['/', '/cat-a', '/zeta-tool']);
    expect(page.related.map((t) => t.id)).toEqual(['alpha-tool']);
  });

  it('category page data counts published members', () => {
    const page = buildSlugRoutes(sample).find((r) => r.params.slug === 'cat-b')?.props;
    expect(page).toMatchObject({
      kind: 'category',
      count: 2,
      canonical: 'https://codedatatools.com/cat-b',
    });
  });

  it('an all-draft (empty) catalogue produces no routes and zero counts', () => {
    const empty = reg([draft('a-tool'), draft('b-tool', { primaryCategory: 'cat-b' })]);
    expect(buildSlugRoutes(empty)).toEqual([]);
    expect(getTotalCount(empty)).toBe(0);
    expect(toSearchRecords(empty)).toEqual([]);
  });

  it('throws on a tool/category slug collision', () => {
    expect(() => buildSlugRoutes(reg([tool('cat-a')]))).toThrow(/collision on \/cat-a/);
  });
});
