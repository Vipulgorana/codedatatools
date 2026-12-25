// Post-build output checks (Prompt 04+). Run after `astro build`: `pnpm check:build`.
// Fails on: dev-only pages in dist, inline <script>/<style>/style="", external resource URLs,
// third-party font/icon CDNs. Extended by later prompts (SEO checks live in check:seo).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
const SITE = 'https://codedatatools.com';
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(p);
  }
})(DIST);

const errors = [];
const rel = (p) => relative(DIST, p).replaceAll('\\', '/');

// Draft leakage (independent of the registry code): read slug/status straight from tool files.
const TOOLS_DIR = 'src/registry/tools';
const draftSlugs = readdirSync(TOOLS_DIR).flatMap((f) => {
  const src = readFileSync(join(TOOLS_DIR, f), 'utf8');
  const slug = src.match(/slug: '([^']+)'/)?.[1];
  return slug && /status: 'draft'/.test(src) ? [slug] : [];
});

for (const f of files) {
  const r = rel(f);
  for (const slug of draftSlugs) {
    if (r === `${slug}.html` || r.startsWith(`${slug}/`))
      errors.push(`${r}: page for draft tool "${slug}"`);
  }
  if (/\.(html|json|xml|txt)$/.test(r) || r === '_redirects') {
    const text = readFileSync(f, 'utf8');
    for (const slug of draftSlugs) {
      if (new RegExp(`href="/${slug}"|"/${slug}"|/${slug}<`).test(text))
        errors.push(`${r}: links to draft tool /${slug}`);
    }
  }
  if (r.startsWith('dev/') || r.startsWith('dev.') || r.includes('showcase')) {
    errors.push(`${r}: dev-only page must not be in production output`);
  }
  if (r.endsWith('.html')) {
    // A tool's sample is attribute text, not markup: HTML Viewer's sample contains a <style> block.
    // The build escapes quotes in it, so the value ends at the next quote.
    const html = readFileSync(f, 'utf8').replace(/ data-sample="[^"]*"/g, '');
    if (/astro-dev-toolbar/i.test(html))
      errors.push(`${r}: astro-dev-toolbar leaked into production build`);
    // JSON-LD data blocks are not executed, so CSP script-src does not apply to them.
    if (/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/i.test(html))
      errors.push(`${r}: inline executable <script> (CSP script-src 'self')`);
    const placeholder = html.match(/\[\[[A-Z]+_[A-Z_]+\]\]/)?.[0];
    if (placeholder) errors.push(`${r}: unfilled placeholder ${placeholder}`);
    if (/<style[\s>]/i.test(html)) errors.push(`${r}: inline <style> (ADR-027)`);
    if (/\sstyle="/i.test(html)) errors.push(`${r}: style="" attribute (CSP style-src 'self')`);
    for (const m of html.matchAll(/\b(?:src|href)="(https?:\/\/[^"]+)"/g)) {
      const url = m[1];
      const isOwnLink = url.startsWith(SITE);
      const isResource = /<(?:script|link|img|source|iframe)\b[^>]*$/i.test(
        html
          .slice(0, m.index + 1)
          .split('\n')
          .pop() ?? '',
      );
      if (!isOwnLink && isResource) errors.push(`${r}: external resource ${url}`);
    }
  }
  if (r.endsWith('.css')) {
    const css = readFileSync(f, 'utf8');
    for (const m of css.matchAll(/url\(\s*['"]?(https?:\/\/[^'")]+)/g)) {
      errors.push(`${r}: external CSS url ${m[1]}`);
    }
    if (/fonts\.googleapis|fonts\.gstatic/.test(css)) errors.push(`${r}: Google Fonts reference`);
  }
}

// Prompt 10: editor/processing code must never reach discovery pages, and fixture code never ships.
// Editor chunks are recognised by CodeMirror's class markers; a page may reach them (directly or via
// its import graph, lazy imports included) only if it is a PUBLISHED tool page.
const publishedSlugs = readdirSync(TOOLS_DIR).flatMap((f) => {
  const src = readFileSync(join(TOOLS_DIR, f), 'utf8');
  const slug = src.match(/slug: '([^']+)'/)?.[1];
  return slug && /status: 'published'/.test(src) ? [slug] : [];
});
const jsFiles = files.filter((f) => f.endsWith('.js'));
const jsText = new Map(jsFiles.map((f) => [rel(f), readFileSync(f, 'utf8')]));
for (const [r, text] of jsText) {
  if (/cdt-fixture-engine|__cdtFixture/.test(text))
    errors.push(`${r}: fixture code in production output`);
}
const editorChunks = new Set(
  [...jsText].filter(([, t]) => /\bcm-editor\b|\bcm-content\b/.test(t)).map(([r]) => r),
);
// The homepage opens a tool in place after a click (ADR-103), so there the tool page code may be an
// `import()`, and only that one. A static import of it still counts.
const TOOL_PAGE = /(^|\/)tool-page\.[^/]+\.js$/;
function reachable(entries, skipLazyToolPage = false) {
  const seen = new Set();
  const queue = [...entries];
  while (queue.length) {
    const r = queue.pop();
    if (seen.has(r) || !jsText.has(r)) continue;
    seen.add(r);
    const dir = r.includes('/') ? r.slice(0, r.lastIndexOf('/')) : '';
    for (const m of jsText.get(r).matchAll(/["'`]\.{1,2}\/[^"'`]+?\.js["'`]/g)) {
      const parts = (dir ? dir + '/' + m[0].slice(1, -1) : m[0].slice(1, -1)).split('/');
      const out = [];
      for (const p of parts) {
        if (p === '..') out.pop();
        else if (p !== '.') out.push(p);
      }
      const next = out.join('/');
      const isLazy = /import\(\s*$/.test(jsText.get(r).slice(0, m.index));
      if (skipLazyToolPage && TOOL_PAGE.test(next) && isLazy) continue;
      queue.push(next);
    }
  }
  return seen;
}
for (const f of files.filter((p) => p.endsWith('.html'))) {
  const r = rel(f);
  const slug = r.replace(/\.html$/, '');
  if (publishedSlugs.includes(slug)) continue;
  const html = readFileSync(f, 'utf8');
  const entries = [...html.matchAll(/(?:src|href)="\/(_astro\/[^"]+\.js)"/g)].map((m) => m[1]);
  const bad = [...reachable(entries, r === 'index.html')].filter((c) => editorChunks.has(c));
  if (bad.length)
    errors.push(`${r}: reaches editor bundle ${bad.join(', ')} (only published tool pages may)`);
}

if (errors.length) {
  console.error(`check:build failed (${errors.length}):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`check:build passed — ${files.length} files inspected in ${DIST}/`);
