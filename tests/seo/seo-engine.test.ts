import { describe, expect, it } from 'vitest';
import { categorySeo, errorSeo, fullTitle, guideSeo, homeSeo, toolSeo } from '../../src/seo/meta';
import { absoluteUrl, assertCanonicalPath, siteEnv } from '../../src/seo/site';
import { breadcrumbList, serializeJsonLd } from '../../src/seo/jsonld';
import { buildRedirects, formatRedirects } from '../../src/seo/redirects';
import { contentProblems } from '../../src/seo/readiness';
import { draft, reg, tool } from '../registry/fixtures';
import type { ToolDefinition } from '../../src/registry/types';

const withoutSeo = (t: ToolDefinition): ToolDefinition => {
  const copy = { ...t };
  delete copy.seo;
  return copy;
};

const category = {
  id: 'json-tools',
  name: 'JSON Tools',
  icon: 'data_object' as const,
  shortDescription: 'JSON utilities.',
  intro: 'JSON intro.',
};

describe('site URL policy', () => {
  it('defaults to preview unless PUBLIC_SITE_ENV=production', () => {
    expect(siteEnv(undefined)).toBe('preview');
    expect(siteEnv('staging')).toBe('preview');
    expect(siteEnv('production')).toBe('production');
  });

  it('builds absolute https canonical URLs without trailing slashes', () => {
    expect(absoluteUrl('/')).toBe('https://codedatatools.com/');
    expect(absoluteUrl('/json-minifier')).toBe('https://codedatatools.com/json-minifier');
    expect(absoluteUrl('/guides/json-minification')).toBe(
      'https://codedatatools.com/guides/json-minification',
    );
    for (const bad of [
      '/tools/',
      'tools',
      '/Tools',
      '/tools?x=1',
      '/tools#a',
      '/a//b',
      '/tools.html',
    ])
      expect(() => assertCanonicalPath(bad), bad).toThrow(/Non-canonical/);
  });
});

describe('metadata builders', () => {
  it('only production + ready pages are indexable', () => {
    const base = { title: 'Home', description: 'Desc' };
    expect(homeSeo({ ...base, ready: true, env: 'production' }).indexable).toBe(true);
    expect(homeSeo({ ...base, ready: false, env: 'production' }).indexable).toBe(false);
    expect(homeSeo({ ...base, ready: true, env: 'preview' }).indexable).toBe(false);
  });

  it('tool metadata derives from the registry and honours explicit overrides', () => {
    const plain = toolSeo({
      tool: withoutSeo(
        tool('json-minifier', { name: 'JSON Minifier', shortDescription: 'Short.' }),
      ),
      category,
      ready: true,
      env: 'production',
    });
    expect(plain).toMatchObject({
      title: 'JSON Minifier',
      description: 'Short.',
      canonical: 'https://codedatatools.com/json-minifier',
    });
    const over = toolSeo({
      tool: tool('json-minifier', {
        seo: { title: 'Minify JSON Online', description: 'Override.' },
      }),
      category,
      ready: true,
      env: 'production',
    });
    expect(over).toMatchObject({ title: 'Minify JSON Online', description: 'Override.' });
  });

  it('a draft tool is never indexable, even when ready in production', () => {
    expect(
      toolSeo({ tool: draft('json-minifier'), category, ready: true, env: 'production' }).indexable,
    ).toBe(false);
  });

  it('tool pages carry BreadcrumbList only (no software-app markup, ADR-025)', () => {
    const seo = toolSeo({ tool: tool('json-minifier'), category, ready: true, env: 'production' });
    const json = serializeJsonLd(seo.jsonLd) ?? '';
    expect(json).toContain('"BreadcrumbList"');
    expect(json).not.toMatch(/SoftwareApplication|WebApplication|aggregateRating/);
    expect(seo.breadcrumb.map((c) => c.path)).toEqual(['/', '/json-tools', '/json-minifier']);
  });

  it('published json-formatter fixture builds category breadcrumb and BreadcrumbList JSON-LD', () => {
    const published = tool('json-formatter', {
      name: 'JSON Formatter',
      relatedToolIds: ['json-minifier', 'json-validator', 'json-viewer'],
    });
    const seo = toolSeo({ tool: published, category, ready: true, env: 'production' });
    expect(seo.indexable).toBe(true);
    expect(seo.breadcrumb).toEqual([
      { name: 'Home', path: '/' },
      { name: 'JSON Tools', path: '/json-tools' },
      { name: 'JSON Formatter', path: '/json-formatter' },
    ]);
    expect(seo.canonical).toBe('https://codedatatools.com/json-formatter');
    expect(seo.image.url).toBe('https://codedatatools.com/brand/sharing/json-tools.png');
    const json = serializeJsonLd(seo.jsonLd) ?? '';
    expect(json).toContain('"BreadcrumbList"');
    expect(json).toContain('"https://codedatatools.com/json-tools"');
    expect(json).toContain('"name":"JSON Formatter"');

    const draftSeo = toolSeo({
      tool: draft('json-formatter', { name: 'JSON Formatter' }),
      category,
      ready: true,
      env: 'production',
    });
    expect(draftSeo.indexable).toBe(false);
    expect(draftSeo.breadcrumb.map((c) => c.path)).toEqual(['/', '/tools', '/json-formatter']);
  });

  it('category, guide, home and error pages produce the documented structured data', () => {
    expect(
      serializeJsonLd(categorySeo({ category, toolPaths: ['/json-minifier'], ready: true }).jsonLd),
    ).toMatch(/CollectionPage.*ItemList/);
    const guide = guideSeo({
      slug: 'json-minification',
      title: 'JSON minification',
      description: 'D',
      datePublished: '2026-12-01',
      dateModified: '2026-12-10',
      ready: true,
      env: 'production',
    });
    expect(guide.ogType).toBe('article');
    expect(serializeJsonLd(guide.jsonLd)).toMatch(
      /"TechArticle".*"dateModified":"2026-12-10T12:00:00\+00:00"/,
    );
    expect(serializeJsonLd(homeSeo({ title: 'H', description: 'D', ready: true }).jsonLd)).toMatch(
      /"WebSite","name":"Code Data Tools","alternateName":"CodeDataTools".*"Organization"/,
    );
    const e = errorSeo({ title: 'Page not found', description: 'Missing.' });
    expect(e).toMatchObject({ indexable: false, canonical: null, jsonLd: [] });
  });

  it('rejects empty titles/descriptions and appends the site name once', () => {
    expect(() => homeSeo({ title: ' ', description: 'D', ready: true })).toThrow(/empty title/);
    expect(fullTitle('JSON Minifier')).toBe('JSON Minifier | Code Data Tools');
    expect(fullTitle('Code Data Tools home')).toBe('Code Data Tools home');
  });
});

describe('JSON-LD serialisation', () => {
  it('needs ≥2 breadcrumb items and omits item on the last one', () => {
    expect(breadcrumbList([{ name: 'Home', path: '/' }])).toBeNull();
    const list = breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Tools', path: '/tools' },
    ]);
    expect(JSON.stringify(list)).toMatch(/"position":2,"name":"Tools"}/);
  });

  it('escapes </script>, &, < > and line separators so values cannot break out', () => {
    const hostile = `</script><script>alert(1)</script>&${String.fromCharCode(0x2028)}`;
    const out = serializeJsonLd([{ '@type': 'WebSite', name: hostile }]) ?? '';
    expect(out).not.toMatch(/<|>|&/);
    expect(out).not.toContain(String.fromCharCode(0x2028));
    expect(JSON.parse(out)['@graph'][0].name).toBe(hostile);
  });
});

describe('redirects', () => {
  const live = new Set(['/', '/tools', '/json-minifier', '/cat-a']);

  it('emits 301s from previous slugs of published tools only', () => {
    const r = reg([
      tool('json-minifier', { previousSlugs: ['json-compressor'] }),
      draft('json-diff', { previousSlugs: ['json-compare'] }),
    ]);
    const redirects = buildRedirects(r, live);
    expect(redirects).toEqual([{ from: '/json-compressor', to: '/json-minifier', status: 301 }]);
    expect(formatRedirects(redirects)).toBe('/json-compressor /json-minifier 301\n');
  });

  it('rejects live sources, missing destinations and duplicate sources', () => {
    expect(() =>
      buildRedirects(reg([tool('json-minifier', { previousSlugs: ['tools'] })]), live),
    ).toThrow(/is a live page/);
    expect(() => buildRedirects(reg([tool('ghost', { previousSlugs: ['old'] })]), live)).toThrow(
      /destination is not a live page/,
    );
    expect(() =>
      buildRedirects(
        reg([
          tool('json-minifier', { previousSlugs: ['old'] }),
          tool('cat-a', { previousSlugs: ['old'] }),
        ]),
        live,
      ),
    ).toThrow(/defined twice/);
  });
});

describe('content readiness (functional, not just structural)', () => {
  it('requires approved review with reviewer and date', () => {
    expect(contentProblems(undefined, [])).toEqual(['no content entry']);
    expect(contentProblems({ status: 'draft' }, [])).toContain('content review not approved');
    expect(
      contentProblems({ status: 'approved', reviewer: 'A. Reviewer', date: '2026-12-15' }, [
        'Real text.',
      ]),
    ).toEqual([]);
  });

  it('rejects placeholder text even when approved', () => {
    const p = contentProblems({ status: 'approved', reviewer: 'R', date: '2026-12-15' }, [
      'TODO: write this',
      'Lorem ipsum dolor',
    ]);
    expect(p.join()).toMatch(/TODO/);
    expect(p.join()).toMatch(/lorem ipsum/i);
  });

  it('lets the page about Lorem Ipsum name it, but still rejects unfinished text there', () => {
    const review = { status: 'approved', reviewer: 'R', date: '2026-12-15' } as const;
    expect(contentProblems(review, ['Lorem Ipsum is placeholder text.'], true)).toEqual([]);
    expect(contentProblems(review, ['TODO: write this'], true)).toHaveLength(1);
  });
});
