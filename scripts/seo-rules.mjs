// SEO validation rules over BUILT output (SEO.md §10). Pure: takes file contents, returns
// errors/warnings, so tests can feed broken fixtures and CI runs it on the real dist/.
// Deliberately regex-based (no HTML parser dependency); the inputs are our own generated pages.

export const SITE = 'https://codedatatools.com';
const ALLOWED_LD_TYPES = new Set([
  'BreadcrumbList',
  'ListItem',
  'WebSite',
  'Organization',
  'CollectionPage',
  'ItemList',
  'TechArticle',
]);
const FORBIDDEN_LD =
  /"(aggregateRating|review|reviewRating)"|"@type":"(SoftwareApplication|WebApplication|FAQPage|HowTo|Review|AggregateRating|Person)"/;

const all = (re, s) => [...s.matchAll(re)];
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

/** dist-relative file → canonical path ("/", "/tools", "/guides/x"); null for non-pages. */
export function pagePath(file) {
  if (!file.endsWith('.html')) return null;
  if (file === '404.html') return null;
  if (file === 'index.html') return '/';
  return `/${file.replace(/\.html$/, '').replace(/\/index$/, '')}`;
}

/** Resolve an internal href against the set of dist files. */
function resolves(href, files) {
  const path = href.split('#')[0].split('?')[0];
  if (path === '/') return files.has('index.html');
  const rel = path.slice(1);
  return files.has(`${rel}.html`) || files.has(rel) || files.has(`${rel}/index.html`);
}

function analysePage(file, html) {
  const metas = all(/<meta\b[^>]*>/g, html).map((m) => m[0]);
  const meta = (k, v) =>
    metas.filter((m) => attr(m, k) === v).map((m) => decode(attr(m, 'content') ?? ''));
  const robots = meta('name', 'robots').join(',');
  return {
    file,
    path: pagePath(file),
    titles: all(/<title>([\s\S]*?)<\/title>/g, html).map((m) => decode(m[1].trim())),
    descriptions: meta('name', 'description'),
    canonicals: all(/<link\b[^>]*rel="canonical"[^>]*>/g, html).map((m) => attr(m[0], 'href')),
    ogUrl: meta('property', 'og:url')[0],
    noindex: /noindex/.test(robots),
    headings: all(/<h([1-6])\b/g, html).map((m) => Number(m[1])),
    links: all(/<a\b[^>]*href="([^"]*)"/g, html).map((m) => decode(m[1])),
    jsonLd: all(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, html).map(
      (m) => m[1],
    ),
    hasToolDoc: /data-doc="tool"/.test(html),
  };
}

/**
 * @param {Map<string,string>} files dist-relative path → content (text files only needed)
 * @param {{ env: 'production'|'preview', draftSlugs: string[], publishedToolSlugs: string[] }} ctx
 */
export function checkSeo(files, ctx) {
  const errors = [];
  const warnings = [];
  const names = new Set(files.keys());
  const pages = [...files.entries()]
    .filter(([f]) => f.endsWith('.html'))
    .map(([f, h]) => analysePage(f, h));
  const err = (f, m) => errors.push(`${f}: ${m}`);

  for (const p of pages) {
    const isError = p.file === '404.html';
    if (p.titles.length !== 1 || !p.titles[0])
      err(p.file, `expected exactly one non-empty <title>, found ${p.titles.length}`);
    else if (p.titles[0].length > 65) warnings.push(`${p.file}: title longer than 65 chars`);
    if (p.descriptions.length !== 1 || !p.descriptions[0])
      err(p.file, 'expected exactly one non-empty meta description');
    else if (p.descriptions[0].length > 170)
      warnings.push(`${p.file}: description longer than 170 chars`);

    if (isError) {
      if (!p.noindex) err(p.file, '404 page must be noindex');
      if (p.canonicals.length) err(p.file, '404 page must not declare a canonical');
    } else {
      const expected = p.path === '/' ? `${SITE}/` : `${SITE}${p.path}`;
      if (p.canonicals.length !== 1)
        err(p.file, `expected one canonical, found ${p.canonicals.length}`);
      else if (p.canonicals[0] !== expected)
        err(p.file, `canonical ${p.canonicals[0]} ≠ ${expected}`);
      if (p.ogUrl && p.ogUrl !== expected) err(p.file, `og:url ${p.ogUrl} ≠ canonical`);
    }
    if (ctx.env === 'preview' && !p.noindex) err(p.file, 'preview build page is indexable');

    const h1 = p.headings.filter((h) => h === 1).length;
    if (h1 !== 1) err(p.file, `expected exactly one <h1>, found ${h1}`);
    for (let i = 1; i < p.headings.length; i++)
      if (p.headings[i] > p.headings[i - 1] + 1)
        err(p.file, `heading level skips h${p.headings[i - 1]} → h${p.headings[i]}`);

    for (const href of p.links) {
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      if (href !== '/' && href.split('#')[0].endsWith('/'))
        err(p.file, `internal link with trailing slash: ${href}`);
      if (/\.html(#|$)/.test(href)) err(p.file, `internal link with .html: ${href}`);
      if (!resolves(href, names)) err(p.file, `broken internal link: ${href}`);
      for (const d of ctx.draftSlugs)
        if (href === `/${d}` || href.startsWith(`/${d}#`))
          err(p.file, `link to draft tool ${href}`);
    }

    for (const raw of p.jsonLd) {
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        err(p.file, 'JSON-LD does not parse');
        continue;
      }
      if (/<\/script/i.test(raw)) err(p.file, 'JSON-LD contains an unescaped </script');
      if (FORBIDDEN_LD.test(raw))
        err(
          p.file,
          'JSON-LD contains a forbidden type/property (ratings, reviews, software app, FAQ, HowTo, Person)',
        );
      for (const t of raw.match(/"@type":"([^"]+)"/g) ?? []) {
        const type = t.slice(9, -1);
        if (!ALLOWED_LD_TYPES.has(type)) err(p.file, `JSON-LD type not allowed: ${type}`);
      }
      for (const node of data['@graph'] ?? [data]) {
        if (node['@type'] !== 'BreadcrumbList') continue;
        const items = node.itemListElement ?? [];
        if (items.length < 2) err(p.file, 'BreadcrumbList needs at least 2 items');
        items.forEach((it, i) => {
          if (it.position !== i + 1)
            err(p.file, `BreadcrumbList position ${it.position} at index ${i}`);
          if (it.item !== undefined) {
            if (!String(it.item).startsWith(`${SITE}/`))
              err(p.file, `BreadcrumbList item not on site: ${it.item}`);
            else if (!resolves(String(it.item).slice(SITE.length) || '/', names))
              err(p.file, `BreadcrumbList item does not resolve: ${it.item}`);
          } else if (i !== items.length - 1)
            err(p.file, 'BreadcrumbList item missing (only the last may omit it)');
        });
      }
    }

    if (p.path && ctx.publishedToolSlugs.includes(p.path.slice(1)) && !p.hasToolDoc)
      err(p.file, 'published tool page has no static documentation in initial HTML');
  }

  // Duplicate metadata among indexable pages.
  const indexable = pages.filter((p) => p.path && !p.noindex);
  for (const key of ['titles', 'descriptions']) {
    const seen = new Map();
    for (const p of indexable) {
      const v = p[key][0];
      if (seen.has(v)) err(p.file, `duplicate ${key.slice(0, -1)} with ${seen.get(v)}`);
      else seen.set(v, p.file);
    }
  }

  // Sitemap ↔ indexable pages.
  const sitemap = files.get('sitemap.xml');
  if (!sitemap) err('sitemap.xml', 'missing');
  else {
    const locs = all(/<loc>([^<]+)<\/loc>/g, sitemap).map((m) => decode(m[1]));
    for (const m of all(/<lastmod>([^<]+)<\/lastmod>/g, sitemap))
      if (!/^\d{4}-\d{2}-\d{2}$/.test(m[1])) err('sitemap.xml', `invalid lastmod ${m[1]}`);
    if (/<(priority|changefreq)>/.test(sitemap))
      warnings.push('sitemap.xml: priority/changefreq are ignored by Google');
    if (ctx.env === 'preview' && locs.length)
      err('sitemap.xml', 'preview build must not list URLs');
    const byUrl = new Map(
      indexable.map((p) => [p.path === '/' ? `${SITE}/` : `${SITE}${p.path}`, p]),
    );
    for (const loc of locs) {
      const p = byUrl.get(loc);
      if (!p) err('sitemap.xml', `lists ${loc}, which is not an indexable built page`);
    }
    for (const url of byUrl.keys())
      if (!locs.includes(url)) err('sitemap.xml', `indexable page ${url} missing from sitemap`);
  }

  // robots.txt and headers per environment.
  const robots = files.get('robots.txt') ?? '';
  if (!robots) err('robots.txt', 'missing');
  if (/^Disallow:\s*\/\s*$/m.test(robots))
    err('robots.txt', 'blocks the whole site (noindex would become invisible)');
  if (ctx.env === 'production' && !robots.includes(`Sitemap: ${SITE}/sitemap.xml`))
    err('robots.txt', 'missing Sitemap line');
  if (ctx.env === 'preview' && /Sitemap:/.test(robots))
    err('robots.txt', 'preview build must not advertise a sitemap');
  const headers = files.get('_headers') ?? '';
  // Only site-wide "/*" blocks decide indexability; path-specific noindex (e.g. the
  // search-index.json data file) is allowed in production.
  const siteWide = headers
    .split(/\n(?=\S)/)
    .filter((block) => block.split('\n')[0]?.trim() === '/*')
    .join('\n');
  const robotsHeader = /X-Robots-Tag:\s*noindex/i.test(siteWide);
  if (ctx.env === 'preview' && !robotsHeader)
    err('_headers', 'preview build lacks X-Robots-Tag: noindex');
  if (ctx.env === 'production' && robotsHeader)
    err('_headers', 'production build sends X-Robots-Tag: noindex');

  // Redirects: destinations must resolve; sources must not be live pages.
  for (const line of (files.get('_redirects') ?? '').split('\n').filter(Boolean)) {
    const [from, to, status] = line.trim().split(/\s+/);
    if (status !== '301') err('_redirects', `${line}: expected 301`);
    if (!to || !resolves(to, names)) err('_redirects', `${line}: destination does not exist`);
    if (from && resolves(from, names)) err('_redirects', `${line}: source is a live page`);
  }
  if (names.has('redirects.json'))
    err('redirects.json', 'build manifest must be removed from dist');

  return { errors, warnings };
}
