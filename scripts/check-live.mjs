// Post-deploy smoke test (DEPLOYMENT.md §5, §10): compares a deployed host with the local dist/.
// Usage: pnpm check:live <https://host> <preview|production|production-hidden>
// production-hidden is a production build on the preview host, kept out of search by its headers.
// Run it after building dist/ in the same mode. It only sends GET requests.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const PRODUCTION_HOST = 'codedatatools.com';
const SITEMAP_TYPE = 'application/xml; charset=utf-8';

/** The headers every response must carry: the first `/*` block of public/_headers. */
export function globalHeaders(text) {
  const block = /^\/\*\r?\n((?:[ \t]+.+(?:\r?\n|$))+)/m.exec(text)?.[1];
  if (!block) throw new Error('no /* block in _headers');
  return block
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => {
      const at = line.indexOf(':');
      return [line.slice(0, at).trim().toLowerCase(), line.slice(at + 1).trim()];
    });
}

/** Routes that replace a global header (`! Name`, then the new value), such as ADR-050's CSP. */
export function routeHeaders(text) {
  const routes = {};
  for (const [, path, block] of text.matchAll(/^(\/[^\s*]*)\r?\n((?:[ \t]+.+(?:\r?\n|$))+)/gm)) {
    const lines = block.trimEnd().split(/\r?\n/);
    const dropped = lines.flatMap((l) => /^\s*! (\S+)$/.exec(l)?.[1]?.toLowerCase() ?? []);
    for (const line of lines) {
      const at = line.indexOf(':');
      const name = line.slice(0, at).trim().toLowerCase();
      if (at > 0 && dropped.includes(name))
        routes[path] = { ...routes[path], [name]: line.slice(at + 1).trim() };
    }
  }
  return routes;
}

/** Paths of every page in the sitemap. */
export function sitemapPaths(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
}

/** @returns {Promise<string[]>} every difference between the host and what dist/ should serve. */
export async function checkLive(options) {
  const { origin, env, headers, routes = {}, paths, robots, fetch: get = fetch } = options;
  const errors = [];
  const request = async (url) => {
    try {
      const res = await get(url, { redirect: 'manual', signal: AbortSignal.timeout(20_000) });
      return { status: res.status, headers: res.headers, text: await res.text() };
    } catch (e) {
      errors.push(`${url}: no response (${e?.cause?.code ?? e?.name ?? 'error'})`);
      return undefined;
    }
  };
  const expectStatus = (path, res, status) => {
    if (res.status !== status) errors.push(`${path}: HTTP ${res.status}, expected ${status}`);
  };

  const missing = '/no-such-page';
  for (const path of [...paths, missing]) {
    const res = await request(origin + path);
    if (!res) continue;
    expectStatus(path, res, path === missing ? 404 : 200);
    for (const [name, value] of headers) {
      const actual = res.headers.get(name);
      if (actual !== (routes[path]?.[name] ?? value))
        errors.push(`${path}: ${name} is ${JSON.stringify(actual)}`);
    }
    const noindex = /noindex/.test(res.headers.get('x-robots-tag') ?? '');
    if (env !== 'production' && !noindex) errors.push(`${path}: preview page can be indexed`);
    if (env === 'production' && noindex) errors.push(`${path}: production sends noindex`);
    const metaNoindex = /<meta name="robots" content="noindex/.test(res.text);
    if (env !== 'preview' && path !== missing && metaNoindex)
      errors.push(`${path}: production page has a noindex tag`);
  }

  for (const [path, body] of [
    ['/robots.txt', robots],
    ['/sitemap.xml', undefined],
    ['/.well-known/security.txt', undefined],
  ]) {
    const res = await request(origin + path);
    if (!res) continue;
    expectStatus(path, res, 200);
    const type = res.headers.get('content-type');
    if (path === '/sitemap.xml' && type !== SITEMAP_TYPE)
      errors.push(`${path}: content-type is ${JSON.stringify(type)}, expected ${SITEMAP_TYPE}`);
    if (body !== undefined && res.text.trim() !== body.trim())
      errors.push(
        `${path}: differs from the build (check Cloudflare's managed robots.txt setting)`,
      );
  }

  const redirects = [[`${origin}/tools/`, '/tools', [301, 307, 308]]];
  if (env === 'production' && new URL(origin).hostname === PRODUCTION_HOST) {
    redirects.push(
      [`http://${PRODUCTION_HOST}/tools`, '/tools', [301, 308]],
      [`https://www.${PRODUCTION_HOST}/tools`, '/tools', [301, 308]],
    );
  }
  for (const [from, to, allowed] of redirects) {
    const res = await request(from);
    if (!res) continue;
    const location = res.headers.get('location');
    const target = location ? new URL(location, from).href : 'nothing';
    if (!allowed.includes(res.status) || target !== origin + to)
      errors.push(`${from}: HTTP ${res.status} to ${target}, expected ${origin}${to}`);
  }
  return errors;
}

async function main() {
  const [url, env] = process.argv.slice(2);
  if (!url || !['preview', 'production', 'production-hidden'].includes(env)) {
    console.error('Usage: pnpm check:live <https://host> <preview|production|production-hidden>');
    process.exit(2);
  }
  const headerFile = readFileSync('public/_headers', 'utf8');
  const options = {
    origin: new URL(url).origin,
    env,
    headers: globalHeaders(headerFile),
    routes: routeHeaders(headerFile),
    paths: sitemapPaths(readFileSync('dist/sitemap.xml', 'utf8')),
    robots: readFileSync('dist/robots.txt', 'utf8'),
  };
  // A preview build has an empty sitemap, so check the main templates instead.
  if (options.paths.length === 0)
    options.paths = ['/', '/tools', '/json-tools', '/json-minifier', '/guides'];
  // A new deployment can take a short time to reach every location.
  let errors = [];
  for (let attempt = 1; attempt <= 4; attempt++) {
    errors = await checkLive(options);
    if (errors.length === 0) break;
    if (attempt < 4) await new Promise((resolve) => setTimeout(resolve, 10_000));
  }
  if (errors.length) {
    console.error(`check:live failed (${env}, ${options.origin}):\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`check:live passed (${env}, ${options.origin}): ${options.paths.length} pages`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
