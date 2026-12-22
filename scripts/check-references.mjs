// Scheduled, non-blocking reachability check for reference URLs (AEO.md §2 "References").
// Reads URLs from tool registry files and guide/tool Markdown, then requests each page once.
// Exit 1 when a page is gone (404/410) or its host cannot be resolved; other failures (bot
// protection, rate limits, timeouts) are printed as warnings because they do not prove a dead link.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SOURCES = [
  'src/registry/tools',
  'src/content/tools',
  'src/content/guides',
  'src/content/pages',
];

/** Markdown links and registry `url:` values, keyed by page URL without its fragment. */
export function extractReferenceUrls(text) {
  const urls = new Set();
  for (const m of text.matchAll(/\burl:\s*'(https:\/\/[^']+)'|\]\((https:\/\/[^)\s]+)\)/g)) {
    urls.add((m[1] ?? m[2]).split('#')[0]);
  }
  return [...urls];
}

/** @returns {'ok' | 'dead' | 'unknown'} */
export function classifyStatus(status) {
  if (status >= 200 && status < 400) return 'ok';
  return status === 404 || status === 410 ? 'dead' : 'unknown';
}

async function probe(url) {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
      headers: { accept: 'text/html' },
    });
    await res.body?.cancel();
    return { result: classifyStatus(res.status), detail: `HTTP ${res.status}` };
  } catch (e) {
    const code = e?.cause?.code ?? e?.name ?? 'error';
    return { result: code === 'ENOTFOUND' ? 'dead' : 'unknown', detail: code };
  }
}

async function main() {
  const usedBy = new Map();
  for (const dir of SOURCES)
    for (const name of readdirSync(dir).filter((f) => /\.(ts|md)$/.test(f)))
      for (const url of extractReferenceUrls(readFileSync(join(dir, name), 'utf8')))
        usedBy.set(url, [...(usedBy.get(url) ?? []), name]);

  const counts = { ok: 0, dead: 0, unknown: 0 };
  for (const [url, files] of [...usedBy].sort()) {
    const { result, detail } = await probe(url);
    counts[result]++;
    if (result !== 'ok')
      console.log(`${result === 'dead' ? 'DEAD' : 'WARN'} ${detail} ${url} (${files.join(', ')})`);
  }
  console.log(
    `${usedBy.size} pages: ${counts.ok} ok, ${counts.dead} dead, ${counts.unknown} unverified`,
  );
  if (counts.dead > 0) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
