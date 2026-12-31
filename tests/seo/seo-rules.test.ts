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
<meta property="og:image" content="https://codedatatools.com/brand/card.png"><meta property="og:image:alt" content="Card"><meta name="twitter:image" content="https://codedatatools.com/brand/card.png">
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
        .map((p) => `<url><loc>https://codedatatools.com${p === '/' ? '/' : p}</loc></url>`)
        .join('')}</urlset>`,
    ],
    ['robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: https://codedatatools.com/sitemap.xml\n'],
    ['brand/card.png', ''],
    ['_headers', '/*\n  X-Content-Type-Options: nosniff\n'],
    ['_redirects', '/json-compressor /json-minifier 301\n'],
  ]);
}

const prod: Parameters<typeof checkSeo>[1] = {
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

  it('reads a meta tag whose content has a ">"', () => {
    const errors = run(
      mutate('tools.html', (s) => s.replaceAll('content="All', 'content="How | and > work. All')),
    );
    expect(errors).toBe('');
  });

  it('ignores markup inside a sample input attribute, but not a second real title', () => {
    const add = (html: string) =>
      run(mutate('tools.html', (s) => s.replace('</body>', `${html}</body>`)));
    expect(add('<div data-sample="<title>Demo</title><h1>Hello</h1>"></div>')).toBe('');
    expect(add('<title>Demo</title>')).toMatch(/exactly one non-empty <title>/);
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

  it('requires one sharing image that exists on this site and has alt text', () => {
    const image = 'https://codedatatools.com/brand/card.png';
    const change = (from: string | RegExp, to: string) =>
      run(mutate('tools.html', (s) => s.replace(from, to)));
    expect(change(/<meta property="og:image" [^>]*>/, '')).toMatch(
      /expected one og:image, found 0/,
    );
    expect(change(image, '/brand/card.png')).toMatch(/og:image is not on/);
    expect(change(image, 'https://codedatatools.com/brand/gone.png')).toMatch(/file is missing/);
    expect(change(/<meta property="og:image:alt"[^>]*>/, '')).toMatch(/no og:image:alt/);
    expect(change(/<meta name="twitter:image"[^>]*>/, '')).toMatch(/twitter:image must repeat/);
    expect(change(/(twitter:image" content=")[^"]*/, '$1https://codedatatools.com/x.png')).toMatch(
      /twitter:image must repeat/,
    );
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
  });

  it('allows only <loc> and a dated <lastmod> in a sitemap entry, once per page and in the documented order', () => {
    const entry = (path: string) => `<url><loc>https://codedatatools.com${path}</loc></url>`;
    const sitemap = (from: string, to: string) =>
      run(mutate('sitemap.xml', (s) => s.replace(from, to)));
    for (const tag of ['lastmod', 'changefreq', 'priority'])
      expect(sitemap('</loc></url>', `</loc><${tag}>1</${tag}></url>`), tag).toMatch(
        /entry holds more than <loc>/,
      );
    expect(sitemap('</loc></url>', '</loc><lastmod>2026-12-31</lastmod></url>')).not.toMatch(
      /entry holds more/,
    );
    expect(sitemap(entry('/tools'), entry('/tools') + entry('/tools'))).toMatch(/URL twice/);
    expect(
      sitemap(
        entry('/json-tools') + entry('/json-minifier'),
        entry('/json-minifier') + entry('/json-tools'),
      ),
    ).toMatch(/wrong order: \S+\/json-minifier where \S+\/json-tools belongs/);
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

  it('fails overlong titles and descriptions and warns before the limit', () => {
    const title = (n: number) =>
      checkSeo(
        mutate('tools.html', (s) =>
          s.replace(/<title>.*<\/title>/, `<title>${'t'.repeat(n)}</title>`),
        ),
        prod,
      );
    expect(title(60)).toEqual({ errors: [], warnings: [] });
    expect(title(65).errors).toEqual([]);
    expect(title(65).warnings.join()).toMatch(/title longer than 60/);
    expect(title(66).errors.join()).toMatch(/title longer than 65/);
    const description = (n: number) =>
      checkSeo(
        mutate('tools.html', (s) => s.replace('All tools.', 'd'.repeat(n))),
        prod,
      );
    expect(description(160)).toEqual({ errors: [], warnings: [] });
    expect(description(170).warnings.join()).toMatch(/description longer than 160/);
    expect(description(171).errors.join()).toMatch(/description longer than 170/);
  });

  it('detects broken anchors on the same page and across pages', () => {
    const withLink = (href: string) =>
      run(
        mutate('index.html', (s) =>
          s.replace('</body>', `<h2 id="here">x</h2><a href="${href}">x</a></body>`),
        ),
      );
    expect(withLink('#here')).toBe('');
    expect(withLink('#gone')).toMatch(/broken anchor: #gone/);
    expect(withLink('/tools#gone')).toMatch(/broken anchor: \/tools#gone/);
    expect(withLink('https://example.com/#gone')).toBe('');
  });

  it('detects orphan pages, not counting links from the 404 page or the page itself', () => {
    const s = validSite();
    s.set('index.html', (s.get('index.html') ?? '').replace('<a href="/tools">All</a>', ''));
    for (const f of ['404.html', 'tools.html'])
      s.set(f, (s.get(f) ?? '').replace('</body>', '<a href="/tools">All</a></body>'));
    expect(run(s)).toBe('tools.html: orphan page: no other page links to it');
  });

  it('requires alt attributes on images and accepts empty ones', () => {
    const img = (tag: string) =>
      run(mutate('tools.html', (s) => s.replace('</body>', `${tag}</body>`)));
    expect(img('<img src="/a.png">')).toMatch(/without an alt attribute/);
    expect(img('<img src="/a.png" alt="">')).toBe('');
  });

  it('requires the properties of each structured data type', () => {
    const ld = (node: object) =>
      run(
        mutate('tools.html', (s) =>
          s.replace(
            '</head>',
            `<script type="application/ld+json">${JSON.stringify({ '@graph': [node] })}</script></head>`,
          ),
        ),
      );
    const url = 'https://codedatatools.com/tools';
    const article = {
      '@type': 'TechArticle',
      headline: 'H',
      url,
      image: 'https://codedatatools.com/a.png',
      author: { '@type': 'Organization', name: 'N' },
      datePublished: '2026-12-01T12:00:00+00:00',
      dateModified: '2026-12-02T12:00:00Z',
    };
    expect(ld(article)).toBe('');
    expect(ld({ ...article, headline: '' })).toMatch(/TechArticle lacks headline/);
    expect(ld({ ...article, image: '' })).toMatch(/TechArticle lacks image/);
    expect(ld({ ...article, dateModified: 'yesterday' })).toMatch(/dateModified is not a date/);
    expect(ld({ ...article, datePublished: '2026-12-01' })).toMatch(/datePublished is not a date/);
    expect(ld({ ...article, url: `${url}x` })).toMatch(/≠ canonical/);
    expect(ld({ '@type': 'WebSite', url })).toMatch(/WebSite lacks name/);
  });

  it('requires ItemList to follow the visible order of links', () => {
    const list = (paths: string[]) =>
      run(
        mutate('index.html', (s) =>
          s.replace(
            '</head>',
            `<script type="application/ld+json">${JSON.stringify({
              '@graph': [
                {
                  '@type': 'CollectionPage',
                  name: 'Home',
                  url: 'https://codedatatools.com/',
                  mainEntity: {
                    '@type': 'ItemList',
                    itemListElement: paths.map((p, i) => ({
                      '@type': 'ListItem',
                      position: i + 1,
                      url: `https://codedatatools.com${p}`,
                    })),
                  },
                },
              ],
            })}</script></head>`,
          ),
        ),
      );
    expect(list(['/json-minifier', '/tools'])).toBe('');
    expect(list(['/tools', '/json-minifier'])).toMatch(/visible order/);
    expect(list(['/json-minifier', '/json-tools'])).toMatch(/visible order/);
    expect(list([])).toMatch(/ItemList is empty/);
  });

  it('compares each tool page with its documentation source', () => {
    const body =
      '<h1>JSON Minifier</h1><article data-doc="tool"><h2 id="doc-definition" class="x">What does it do?</h2> <p class="y">Removes whitespace.</p><h2>Limits &amp; “rules”</h2><h2>Frequently asked questions</h2><h3 class="z" data-faq-question>Q?</h3><p>A</p></section><a href="/tools">T</a></article>';
    const doc = {
      name: 'JSON Minifier',
      headings: ['Limits & "rules"'],
      faqCount: 1,
      relatedSlugs: ['tools'],
    };
    const check = (html: string) =>
      run(
        mutate('json-minifier.html', (s) => s.replace(/<h1>[\s\S]*<\/article>/, html)),
        { ...prod, toolDocs: new Map([['json-minifier', doc]]) },
      );
    expect(check(body)).toBe('');
    expect(check(body.replace('Removes whitespace.', ''))).toMatch(/no definition paragraph/);
    expect(check(body.replace('Limits', 'Limit'))).toMatch(/missing documentation section/);
    expect(check(body.replace('<h3 class="z" data-faq-question>Q?</h3>', ''))).toMatch(
      /shows 0 of 1 FAQ/,
    );
    expect(check(body.replace('<a href="/tools">T</a>', ''))).toMatch(
      /missing related link \/tools/,
    );
    expect(check(body.replace('<h1>JSON', '<h1>The JSON'))).toMatch(/≠ registry name/);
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
