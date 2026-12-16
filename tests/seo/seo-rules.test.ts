import { describe, expect, it } from 'vitest';
import { checkSeo } from '../../scripts/seo-rules.mjs';

/** Minimal but complete production site that must pass every rule. */
function page(o: {
  title: string;
  description: string;
  canonical?: string;
  noindex?: boolean;
  body?: string;
  jsonLd?: string;
}): string {
  return `<!doctype html><html lang="en"><head>
<title>${o.title}</title><meta name="description" content="${o.description}">
${o.canonical ? `<link rel="canonical" href="${o.canonical}"><meta property="og:url" content="${o.canonical}">` : ''}
${o.noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
${o.jsonLd ? `<script type="application/ld+json">${o.jsonLd}</script>` : ''}
</head><body>${o.body ?? '<h1>Title</h1>'}</body></html>`;
}

const crumbs = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://codedatatools.com/' },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'JSON Tools',
          item: 'https://codedatatools.com/json-tools',
        },
        { '@type': 'ListItem', position: 3, name: 'JSON Minifier' },
      ],
    },
  ],
});

function validSite(): Map<string, string> {
  return new Map([
    [
      'index.html',
      page({
        title: 'Home | CodeDataTools',
        description: 'Home page.',
        canonical: 'https://codedatatools.com/',
        body: '<h1>Home</h1><a href="/json-minifier">JSON Minifier</a><a href="/tools">All</a>',
      }),
    ],
    [
      'tools.html',
      page({
        title: 'All Developer Tools | CodeDataTools',
        description: 'All tools.',
        canonical: 'https://codedatatools.com/tools',
        body: '<h1>All</h1><h2>List</h2>',
      }),
    ],
    [
      'json-tools.html',
      page({
        title: 'JSON Tools | CodeDataTools',
        description: 'JSON tools.',
        canonical: 'https://codedatatools.com/json-tools',
      }),
    ],
    [
      'json-minifier.html',
      page({
        title: 'JSON Minifier | CodeDataTools',
        description: 'Minify JSON.',
        canonical: 'https://codedatatools.com/json-minifier',
        jsonLd: crumbs,
        body: '<h1>JSON Minifier</h1><article data-doc="tool"><h2>What</h2><h3>More</h3></article><a href="/json-tools">Back</a><a href="https://www.rfc-editor.org/rfc/rfc8259">RFC</a>',
      }),
    ],
    [
      '404.html',
      page({
        title: 'Page not found | CodeDataTools',
        description: 'Missing.',
        noindex: true,
        body: '<h1>Not found</h1><a href="/">Home</a>',
      }),
    ],
    [
      'sitemap.xml',
      `<urlset>${['/', '/tools', '/json-tools', '/json-minifier']
        .map(
          (p) =>
            `<url><loc>https://codedatatools.com${p === '/' ? '/' : p}</loc>${p === '/json-minifier' ? '<lastmod>2026-12-15</lastmod>' : ''}</url>`,
        )
        .join('')}</urlset>`,
    ],
    ['robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: https://codedatatools.com/sitemap.xml\n'],
    ['_headers', '/*\n  X-Content-Type-Options: nosniff\n'],
    ['_redirects', '/json-compressor /json-minifier 301\n'],
  ]);
}

const prod: { env: 'production' | 'preview'; draftSlugs: string[]; publishedToolSlugs: string[] } =
  {
    env: 'production',
    draftSlugs: ['json-diff'],
    publishedToolSlugs: ['json-minifier'],
  };
const run = (files: Map<string, string>, ctx = prod) => checkSeo(files, ctx).errors.join('\n');
const mutate = (file: string, fn: (s: string) => string) => {
  const s = validSite();
  s.set(file, fn(s.get(file) ?? ''));
  return s;
};

describe('SEO rules (built-output checker)', () => {
  it('passes a valid production site', () => {
    expect(checkSeo(validSite(), prod).errors).toEqual([]);
  });

  it('detects missing/duplicate titles and descriptions', () => {
    expect(run(mutate('tools.html', (s) => s.replace(/<title>.*<\/title>/, '')))).toMatch(
      /exactly one non-empty <title>/,
    );
    expect(
      run(mutate('tools.html', (s) => s.replace(/<meta name="description"[^>]*>/, ''))),
    ).toMatch(/meta description/);
    expect(
      run(mutate('tools.html', (s) => s.replace('All Developer Tools', 'JSON Tools'))),
    ).toMatch(/duplicate title/);
  });

  it('detects wrong, relative, trailing-slash or missing canonicals', () => {
    expect(
      run(
        mutate('tools.html', (s) =>
          s.replaceAll('https://codedatatools.com/tools', 'https://codedatatools.com/tools/'),
        ),
      ),
    ).toMatch(/canonical .* ≠/);
    expect(run(mutate('tools.html', (s) => s.replace(/<link rel="canonical"[^>]*>/, '')))).toMatch(
      /expected one canonical/,
    );
    expect(
      run(
        mutate('tools.html', (s) =>
          s.replaceAll('https://codedatatools.com/tools', 'http://www.codedatatools.com/tools'),
        ),
      ),
    ).toMatch(/canonical/);
  });

  it('requires 404 to be noindex without canonical', () => {
    expect(run(mutate('404.html', (s) => s.replace(/<meta name="robots"[^>]*>/, '')))).toMatch(
      /404 page must be noindex/,
    );
  });

  it('checks headings: exactly one h1 and no skipped levels', () => {
    expect(run(mutate('tools.html', (s) => s.replace('<h1>All</h1>', '')))).toMatch(
      /exactly one <h1>/,
    );
    expect(run(mutate('tools.html', (s) => s.replace('<h2>List</h2>', '<h4>List</h4>')))).toMatch(
      /skips h1 → h4/,
    );
  });

  it('detects broken, trailing-slash, .html and draft internal links', () => {
    const withLink = (href: string) =>
      run(mutate('index.html', (s) => s.replace('</body>', `<a href="${href}">x</a></body>`)));
    expect(withLink('/nope')).toMatch(/broken internal link: \/nope/);
    expect(withLink('/tools/')).toMatch(/trailing slash/);
    expect(withLink('/tools.html')).toMatch(/with \.html/);
    expect(withLink('/json-diff')).toMatch(/link to draft tool \/json-diff/);
  });

  it('keeps sitemap and indexable pages in exact agreement', () => {
    expect(
      run(
        mutate('sitemap.xml', (s) =>
          s.replace('<url><loc>https://codedatatools.com/tools</loc></url>', ''),
        ),
      ),
    ).toMatch(/missing from sitemap/);
    expect(
      run(
        mutate('tools.html', (s) =>
          s.replace('</head>', '<meta name="robots" content="noindex"></head>'),
        ),
      ),
    ).toMatch(/lists https:\/\/codedatatools.com\/tools, which is not an indexable/);
    expect(run(mutate('sitemap.xml', (s) => s.replace('2026-12-15', 'Tue, 15 Dec')))).toMatch(
      /invalid lastmod/,
    );
  });

  it('rejects invalid or forbidden structured data', () => {
    const ld = (json: string) => run(mutate('json-minifier.html', (s) => s.replace(crumbs, json)));
    expect(ld('{not json')).toMatch(/does not parse/);
    expect(ld(crumbs.replace('"position":2', '"position":5'))).toMatch(/position 5 at index 1/);
    expect(
      ld(crumbs.replace('https://codedatatools.com/json-tools', 'https://codedatatools.com/ghost')),
    ).toMatch(/does not resolve/);
    expect(
      ld('{"@context":"https://schema.org","@type":"SoftwareApplication","aggregateRating":{}}'),
    ).toMatch(/forbidden/);
  });

  it('requires static documentation on published tool pages', () => {
    expect(run(mutate('json-minifier.html', (s) => s.replace('data-doc="tool"', '')))).toMatch(
      /no static documentation/,
    );
  });

  it('enforces environment rules for robots.txt, headers and sitemap', () => {
    expect(run(mutate('robots.txt', () => 'User-agent: *\nDisallow: /\n'))).toMatch(
      /blocks the whole site/,
    );
    expect(run(mutate('robots.txt', () => 'User-agent: *\nAllow: /\n'))).toMatch(
      /missing Sitemap line/,
    );
    expect(run(mutate('_headers', (s) => `${s}/*\n  X-Robots-Tag: noindex\n`))).toMatch(
      /production build sends X-Robots-Tag/,
    );
    const preview = { ...prod, env: 'preview' as const };
    const errors = run(validSite(), preview);
    expect(errors).toMatch(/preview build page is indexable/);
    expect(errors).toMatch(/preview build must not list URLs/);
    expect(errors).toMatch(/lacks X-Robots-Tag/);
  });

  it('allows path-specific noindex headers in production, but not a site-wide one', () => {
    const dataFileOnly = (s: string) => `${s}\n/search-index.json\n  X-Robots-Tag: noindex\n`;
    expect(checkSeo(mutate('_headers', dataFileOnly), prod).errors).toEqual([]);
    const siteWide = (s: string) => `${s}\n/*\n  X-Robots-Tag: noindex\n`;
    expect(run(mutate('_headers', siteWide))).toMatch(/production build sends X-Robots-Tag/);
  });

  it('validates redirects and manifest removal', () => {
    expect(run(mutate('_redirects', () => '/old /ghost 301\n'))).toMatch(
      /destination does not exist/,
    );
    expect(run(mutate('_redirects', () => '/tools /json-minifier 301\n'))).toMatch(
      /source is a live page/,
    );
    const s = validSite();
    s.set('redirects.json', '[]');
    expect(run(s)).toMatch(/manifest must be removed/);
  });
});
