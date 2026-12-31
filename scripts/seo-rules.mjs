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

/** Properties this site always emits for each type (SEO.md §4). */
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/;
const REQUIRED_LD = {
  WebSite: ['name', 'url'],
  Organization: ['name', 'url'],
  CollectionPage: ['name', 'url'],
  TechArticle: ['headline', 'url', 'image', 'datePublished', 'dateModified', 'author'],
};

const all = (re, s) => [...s.matchAll(re)];
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

/** Visible text for comparing a rendered heading with its Markdown source. */
const plain = (s) =>
  decode(s.replace(/<[^>]+>/g, ''))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/[`*\\]/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

/** Not found, and no connection (ADR-104). Neither has an address of its own. */
const ERROR_PAGES = ['404.html', 'offline.html'];

/** dist-relative file → canonical path ("/", "/tools", "/guides/x"); null for non-pages. */
export function pagePath(file) {
  if (!file.endsWith('.html')) return null;
  if (ERROR_PAGES.includes(file)) return null;
  if (file === 'index.html') return '/';
  return `/${file.replace(/\.html$/, '').replace(/\/index$/, '')}`;
}

const CORE_PATHS = ['/', '/tools', '/guides'];
const INFO_PATHS = ['/about', '/contact', '/privacy', '/terms'];

/** Sitemap order (ADR-072). Categories keep the order they have, which is the registry's. */
function sitemapOrder(locs, toolSlugs) {
  const paths = locs.map((loc) => loc.replace(SITE, ''));
  const isTool = (p) => toolSlugs.includes(p.slice(1));
  const isGuide = (p) => p.startsWith('/guides/');
  const known = (p) => CORE_PATHS.includes(p) || INFO_PATHS.includes(p) || isTool(p) || isGuide(p);
  return [
    ...CORE_PATHS.filter((p) => paths.includes(p)),
    ...paths.filter((p) => !known(p)),
    ...paths.filter(isTool).sort(),
    ...paths.filter(isGuide).sort(),
    ...INFO_PATHS.filter((p) => paths.includes(p)),
  ].map((p) => SITE + p);
}

/** Resolve an internal href against the set of dist files. */
function resolves(href, files) {
  const path = href.split('#')[0].split('?')[0];
  if (path === '/') return files.has('index.html');
  const rel = path.slice(1);
  return files.has(`${rel}.html`) || files.has(rel) || files.has(`${rel}/index.html`);
}

function analysePage(file, source) {
  // A tool's sample input is markup inside a quoted attribute, not part of the page.
  const html = source.replace(/\sdata-sample="[^"]*"/g, '');
  // A title may contain ">", which is allowed inside a quoted attribute.
  const metas = all(/<meta\b(?:[^>"]|"[^"]*")*>/g, html).map((m) => m[0]);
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
    ogImages: meta('property', 'og:image'),
    ogImageAlt: meta('property', 'og:image:alt')[0],
    twitterImages: meta('name', 'twitter:image'),
    noindex: /noindex/.test(robots),
    headings: all(/<h([1-6])\b/g, html).map((m) => Number(m[1])),
    links: all(/<a\b[^>]*href="([^"]*)"/g, html).map((m) => decode(m[1])),
    jsonLd: all(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, html).map(
      (m) => m[1],
    ),
    hasToolDoc: /data-doc="tool"/.test(html),
    mainLinks: all(
      /<a\b[^>]*href="([^"]*)"/g,
      html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? html,
    ).map((m) => decode(m[1])),
    ids: new Set(all(/\sid="([^"]+)"/g, html).map((m) => m[1])),
    imagesWithoutAlt: all(/<img\b[^>]*>/g, html).filter((m) => !/\salt(=|\s|>)/.test(m[0])).length,
    h1Text: plain(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ''),
    h2Texts: all(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g, html).map((m) => plain(m[1])),
    definition: plain(
      html.match(/<h2 id="doc-definition"[^>]*>[\s\S]*?<\/h2>\s*<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1] ??
        '',
    ),
    faqCount: all(
      /<h3\b[^>]*\sdata-faq-question/g,
      html.split(/Frequently asked questions\s*<\/h2>/)[1]?.split('</section>')[0] ?? '',
    ).length,
    articleLinks: all(
      /<a\b[^>]*href="([^"]*)"/g,
      html.split('data-doc="tool"')[1]?.split('</main>')[0] ?? '',
    ).map((m) => decode(m[1])),
  };
}

/** ItemList must name the tools or guides the page shows, in the order it shows them. */
function checkItemList(p, list, err) {
  const items = list.itemListElement ?? [];
  if (!items.length) err(p.file, 'ItemList is empty');
  items.forEach((it, i) => {
    if (it.position !== i + 1) err(p.file, `ItemList position ${it.position} at index ${i}`);
  });
  const paths = items.map((it) => String(it.url).replace(SITE, ''));
  const shown = [...new Set(p.mainLinks)].filter((l) => paths.includes(l));
  if (shown.join() !== paths.join())
    err(p.file, `ItemList does not match the visible order: ${paths.join(' ')}`);
}

/**
 * @param {Map<string,string>} files dist-relative path → content (text files only needed)
 * @param {{ env: 'production'|'preview', draftSlugs: string[], publishedToolSlugs: string[],
 *   toolDocs?: Map<string, { name: string, headings: string[], faqCount: number, relatedSlugs: string[] }> }} ctx
 *   toolDocs: what each published tool page must show in its initial HTML (SEO.md §4a).
 */
export function checkSeo(files, ctx) {
  const errors = [];
  const warnings = [];
  const names = new Set(files.keys());
  const pages = [...files.entries()]
    .filter(([f]) => f.endsWith('.html'))
    .map(([f, h]) => analysePage(f, h));
  const byPath = new Map(pages.map((p) => [p.path, p]));
  const err = (f, m) => errors.push(`${f}: ${m}`);

  for (const p of pages) {
    const isError = ERROR_PAGES.includes(p.file);
    if (p.titles.length !== 1 || !p.titles[0])
      err(p.file, `expected exactly one non-empty <title>, found ${p.titles.length}`);
    else if (p.titles[0].length > 65) err(p.file, 'title longer than 65 chars');
    else if (p.titles[0].length > 60) warnings.push(`${p.file}: title longer than 60 chars`);
    if (p.descriptions.length !== 1 || !p.descriptions[0])
      err(p.file, 'expected exactly one non-empty meta description');
    else if (p.descriptions[0].length > 170) err(p.file, 'description longer than 170 chars');
    else if (p.descriptions[0].length > 160)
      warnings.push(`${p.file}: description longer than 160 chars`);

    const image = p.ogImages[0] ?? '';
    if (p.ogImages.length !== 1) err(p.file, `expected one og:image, found ${p.ogImages.length}`);
    else if (!image.startsWith(`${SITE}/`)) err(p.file, `og:image is not on ${SITE}: ${image}`);
    else if (!names.has(image.slice(SITE.length + 1)))
      err(p.file, `og:image file is missing: ${image}`);
    if (!p.ogImageAlt) err(p.file, 'og:image has no og:image:alt');
    if (p.twitterImages.length !== 1 || p.twitterImages[0] !== image)
      err(p.file, 'twitter:image must repeat og:image');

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

    if (p.imagesWithoutAlt) err(p.file, `${p.imagesWithoutAlt} image(s) without an alt attribute`);

    for (const href of p.links) {
      const [target = '', anchor] = href.split('#');
      if (anchor && !/^[a-z]+:|^\/\//i.test(href)) {
        const page = target ? byPath.get(target.split('?')[0]) : p;
        if (page && !page.ids.has(anchor)) err(p.file, `broken anchor: ${href}`);
      }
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
        for (const key of REQUIRED_LD[node['@type']] ?? [])
          if (!node[key]) err(p.file, `JSON-LD ${node['@type']} lacks ${key}`);
        for (const key of ['datePublished', 'dateModified'])
          if (node[key] !== undefined && !DATE_TIME.test(node[key]))
            err(p.file, `JSON-LD ${key} is not a date and time with a time zone: ${node[key]}`);
        if (
          ['CollectionPage', 'TechArticle'].includes(node['@type']) &&
          node.url !== p.canonicals[0]
        )
          err(p.file, `JSON-LD ${node['@type']} url ${node.url} ≠ canonical`);
        if (node.mainEntity?.['@type'] === 'ItemList') checkItemList(p, node.mainEntity, err);
        if (node['@type'] !== 'BreadcrumbList') continue;
        const items = node.itemListElement ?? [];
        if (items.length < 2) err(p.file, 'BreadcrumbList needs at least 2 items');
        items.forEach((it, i) => {
          if (!it.name) err(p.file, `BreadcrumbList item ${i + 1} has no name`);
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
    const doc = p.path ? ctx.toolDocs?.get(p.path.slice(1)) : undefined;
    if (doc) {
      if (p.h1Text !== doc.name) err(p.file, `h1 "${p.h1Text}" ≠ registry name "${doc.name}"`);
      if (!p.definition) err(p.file, 'no definition paragraph in initial HTML');
      for (const h of doc.headings)
        if (!p.h2Texts.includes(plain(h))) err(p.file, `missing documentation section "${h}"`);
      if (p.faqCount !== doc.faqCount)
        err(p.file, `shows ${p.faqCount} of ${doc.faqCount} FAQ entries`);
      for (const slug of doc.relatedSlugs)
        if (!p.articleLinks.includes(`/${slug}`)) err(p.file, `missing related link /${slug}`);
    }
  }

  // Orphans: every page except home and 404 needs an inbound link from another real page.
  const linked = new Set(
    pages
      .filter((p) => p.path)
      .flatMap((p) => p.links.map((l) => l.split(/[?#]/)[0]).filter((l) => l !== p.path)),
  );
  for (const p of pages)
    if (p.path && p.path !== '/' && !linked.has(p.path))
      err(p.file, 'orphan page: no other page links to it');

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
    for (const m of all(/<url>([\s\S]*?)<\/url>/g, sitemap))
      if (!/^\s*<loc>[^<]+<\/loc>\s*(<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>\s*)?$/.test(m[1]))
        err('sitemap.xml', `entry holds more than <loc> and a dated <lastmod>: ${m[1].trim()}`);
    if (new Set(locs).size !== locs.length) err('sitemap.xml', 'lists a URL twice');
    const sorted = sitemapOrder(locs, ctx.publishedToolSlugs);
    const wrong = locs.findIndex((loc, i) => loc !== sorted[i]);
    if (wrong >= 0)
      err('sitemap.xml', `wrong order: ${locs[wrong]} where ${sorted[wrong]} belongs`);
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
