// `pnpm check:seo` — runs scripts/seo-rules.mjs over the real dist/ (after `pnpm build`).
// Environment comes from PUBLIC_SITE_ENV exactly like the build (default: preview).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkSeo } from './seo-rules.mjs';

const DIST = 'dist';
const files = new Map();
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else {
      const rel = relative(DIST, p).replaceAll('\\', '/');
      const isText =
        /\.(html|xml|txt|json)$/.test(rel) || rel === '_headers' || rel === '_redirects';
      files.set(rel, isText ? readFileSync(p, 'utf8') : '');
    }
  }
})(DIST);

const toolFiles = readdirSync('src/registry/tools').map((f) =>
  readFileSync(join('src/registry/tools', f), 'utf8'),
);
const slugOf = (src) => src.match(/slug: '([^']+)'/)?.[1];
const draftSlugs = toolFiles
  .filter((s) => /status: 'draft'/.test(s))
  .map(slugOf)
  .filter(Boolean);
const publishedToolSlugs = toolFiles
  .filter((s) => /status: 'published'/.test(s))
  .map(slugOf)
  .filter(Boolean);
// What each published tool page must contain without JavaScript (SEO.md §4a), from its sources.
const toolDocs = new Map();
for (const src of toolFiles.filter((s) => /status: 'published'/.test(s))) {
  const id = src.match(/\bid: '([^']+)'/)?.[1];
  const [, frontmatter = '', body = ''] =
    readFileSync(`src/content/tools/${id}.md`, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ??
    [];
  const related = src.match(/relatedToolIds: \[([^\]]*)\]/)?.[1] ?? '';
  toolDocs.set(slugOf(src), {
    name: src.match(/\bname: '([^']+)'/)?.[1],
    headings: [...body.replace(/^```[\s\S]*?^```/gm, '').matchAll(/^## (.+)$/gm)].map((m) => m[1]),
    faqCount: (frontmatter.match(/^ +- question:/gm) ?? []).length,
    relatedSlugs: toolFiles
      .filter((s) => /status: 'published'/.test(s))
      .filter((s) => related.includes(`'${s.match(/\bid: '([^']+)'/)?.[1]}'`))
      .map(slugOf),
  });
}
const env = process.env.PUBLIC_SITE_ENV === 'production' ? 'production' : 'preview';

const { errors, warnings } = checkSeo(files, { env, draftSlugs, publishedToolSlugs, toolDocs });
for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length) {
  console.error(`check:seo failed (${env}) — ${errors.length} error(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
const pages = [...files.keys()].filter((f) => f.endsWith('.html')).length;
console.log(
  `check:seo passed (${env}) — ${pages} pages, sitemap, robots.txt, headers and redirects checked`,
);
