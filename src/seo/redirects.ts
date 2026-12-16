/**
 * Redirects from retired slugs (SEO.md §7). Only published tools emit redirects; destinations are
 * always live canonical paths. Registry validation already guarantees previous slugs never collide
 * with live slugs, categories or reserved paths, so chains and loops cannot form; checked again here.
 */
import type { Registry } from '../registry/types';

export interface Redirect {
  from: string;
  to: string;
  status: 301;
}

export function buildRedirects(reg: Registry, livePaths: ReadonlySet<string>): Redirect[] {
  const redirects: Redirect[] = [];
  for (const t of reg.tools) {
    if (t.status !== 'published') continue;
    for (const old of t.previousSlugs ?? [])
      redirects.push({ from: `/${old}`, to: `/${t.slug}`, status: 301 });
  }
  const sources = new Set<string>();
  for (const r of redirects) {
    if (sources.has(r.from)) throw new Error(`redirect conflict: ${r.from} defined twice`);
    sources.add(r.from);
    if (livePaths.has(r.from)) throw new Error(`redirect source ${r.from} is a live page`);
    if (!livePaths.has(r.to))
      throw new Error(`redirect ${r.from} → ${r.to}: destination is not a live page`);
    if (r.from === r.to) throw new Error(`redirect loop on ${r.from}`);
  }
  for (const r of redirects)
    if (sources.has(r.to)) throw new Error(`redirect chain: ${r.from} → ${r.to} → …`);
  return redirects;
}

/** Cloudflare `_redirects` syntax: "<from> <to> <status>". */
export function formatRedirects(redirects: readonly Redirect[]): string {
  return (
    redirects.map((r) => `${r.from} ${r.to} ${r.status}`).join('\n') +
    (redirects.length ? '\n' : '')
  );
}
