import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { checkLive, globalHeaders, routeHeaders, sitemapPaths } from '../../scripts/check-live.mjs';

const ROBOTS = 'User-agent: *\nAllow: /\n';
const headers = globalHeaders(readFileSync('public/_headers', 'utf8')) as [string, string][];

interface HostOptions {
  noindex?: boolean;
  drop?: string;
  robots?: string;
  missingStatus?: number;
  meta?: string;
  slashStatus?: number;
}

/** A small real HTTP host that behaves like the deployed site unless an option breaks it. */
let server: Server | undefined;
async function host(o: HostOptions = {}): Promise<string> {
  const app = createServer((req, res) => {
    for (const [name, value] of headers) if (name !== o.drop) res.setHeader(name, value);
    if (o.noindex) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (req.url === '/tools/') {
      res.writeHead(o.slashStatus ?? 307, { Location: '/tools' }).end();
    } else if (req.url === '/robots.txt') res.end(o.robots ?? ROBOTS);
    else if (req.url === '/no-such-page') {
      res.writeHead(o.missingStatus ?? 404).end('<meta name="robots" content="noindex, nofollow">');
    } else res.end(o.meta ?? '<h1>Page</h1>');
  });
  server = app;
  await new Promise<void>((resolve) => app.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(app.address() as AddressInfo).port}`;
}
afterEach(() => {
  server?.close();
  server = undefined;
});

const check = async (env: 'preview' | 'production', o?: HostOptions) =>
  checkLive({ origin: await host(o), env, headers, paths: ['/', '/tools'], robots: ROBOTS });

describe('Prompt 23: live check (DEPLOYMENT.md §5)', () => {
  it('reads the expected headers and pages from the build inputs', () => {
    expect(headers.map(([name]) => name)).toContain('content-security-policy');
    expect(headers).toHaveLength(6);
    expect(sitemapPaths('<loc>https://codedatatools.com/</loc><loc>https://x.y/a/b</loc>')).toEqual(
      ['/', '/a/b'],
    );
  });

  it('expects a route-level policy only on its own route', async () => {
    const routes = routeHeaders(readFileSync('public/_headers', 'utf8'));
    expect(Object.keys(routes)).toEqual(['/html-viewer']);
    const errors = await checkLive({
      origin: await host(),
      env: 'production',
      headers,
      routes,
      paths: ['/', '/html-viewer'],
      robots: ROBOTS,
    });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('/html-viewer: content-security-policy is');
  });

  it('passes a correct production host and a correct preview host', async () => {
    expect(await check('production')).toEqual([]);
    server?.close();
    expect(await check('preview', { noindex: true })).toEqual([]);
  });

  it.each<[string, 'preview' | 'production', HostOptions, string]>([
    ['a preview that search engines can index', 'preview', {}, 'can be indexed'],
    ['production sending noindex', 'production', { noindex: true }, 'sends noindex'],
    [
      'a preview build on production',
      'production',
      { meta: '<meta name="robots" content="noindex, nofollow">' },
      'noindex tag',
    ],
    ['a missing CSP', 'production', { drop: 'content-security-policy' }, 'content-security-policy'],
    ['a soft 404', 'production', { missingStatus: 200 }, 'expected 404'],
    ['a rewritten robots.txt', 'production', { robots: 'Disallow: /' }, 'differs from the build'],
    ['a missing canonical redirect', 'production', { slashStatus: 200 }, 'expected http'],
  ])('reports %s', async (_, env, options, message) => {
    expect((await check(env, options)).join('\n')).toContain(message);
  });

  it('reports a host that does not answer', async () => {
    const origin = await host();
    server?.close();
    const errors = await checkLive({
      origin,
      env: 'production',
      headers,
      paths: ['/'],
      robots: '',
    });
    expect(errors.join('\n')).toContain('no response');
  });
});

describe('Prompt 23: deployment stays a manual step (ADR-048)', () => {
  const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');

  it('starts only by hand', () => {
    const triggers = /^on:\n((?: .*\n|\n)+)/m.exec(deploy)?.[1] ?? '';
    expect([...triggers.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1])).toEqual(['workflow_dispatch']);
  });

  it('keeps the preview Worker separate from production', () => {
    const name = (f: string) => /"name": "([^"]+)"/.exec(readFileSync(f, 'utf8'))?.[1];
    expect(name('wrangler.jsonc')).toBe('codedatatools');
    expect(name('wrangler.preview.jsonc')).toBe('codedatatools-preview');
  });
});
