import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { NO_ANALYTICS_TOOL_IDS } from '../../src/analytics/config';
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
  sitemapType?: string;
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
    else if (req.url === '/sitemap.xml') {
      res.setHeader('Content-Type', o.sitemapType ?? 'application/xml; charset=utf-8');
      res.end('<urlset></urlset>');
    } else if (req.url === '/no-such-page') {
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

type Env = 'preview' | 'production' | 'production-hidden';
const check = async (env: Env, o?: HostOptions) =>
  checkLive({ origin: await host(o), env, headers, paths: ['/', '/tools'], robots: ROBOTS });

describe('Prompt 23: live check (DEPLOYMENT.md §5)', () => {
  it('reads the expected headers and pages from the build inputs', () => {
    expect(headers.map(([name]) => name)).toContain('content-security-policy');
    expect(headers).toHaveLength(7);
    expect(sitemapPaths('<loc>https://codedatatools.com/</loc><loc>https://x.y/a/b</loc>')).toEqual(
      ['/', '/a/b'],
    );
  });

  it('expects a route-level policy only on its own routes', async () => {
    const routes = routeHeaders(readFileSync('public/_headers', 'utf8'));
    expect(Object.keys(routes)).toEqual([
      '/html-viewer',
      ...NO_ANALYTICS_TOOL_IDS.filter((id) => id !== 'html-viewer').map((id) => `/${id}`),
      '/mermaid-editor',
    ]);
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
    server?.close();
    expect(await check('production-hidden', { noindex: true })).toEqual([]);
  });

  it.each<[string, Env, HostOptions, string]>([
    ['a preview that search engines can index', 'preview', {}, 'can be indexed'],
    ['a hidden production build without noindex', 'production-hidden', {}, 'can be indexed'],
    [
      'a preview build where a hidden production build belongs',
      'production-hidden',
      { noindex: true, meta: '<meta name="robots" content="noindex, nofollow">' },
      'noindex tag',
    ],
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
    [
      'a sitemap without a charset',
      'production',
      { sitemapType: 'application/xml' },
      '/sitemap.xml: content-type',
    ],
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

  it('can hide only the preview, never production (ADR-048)', () => {
    const step = (name: string) =>
      deploy.split(/\n(?= {6}- )/).find((s) => s.includes(`- name: ${name}`)) ?? '';
    const hide = step('Hide the production build');
    expect(hide).toContain("if: inputs.target == 'preview' && inputs.production_build");
    expect(hide).toContain('X-Robots-Tag: noindex, nofollow');
    expect(deploy.match(/X-Robots-Tag/g)).toHaveLength(1);
    expect(step('Check the request')).toContain(
      '[ "$PRODUCTION_BUILD" = true ] && [ "$TARGET" != preview ]',
    );
  });

  it('keeps the preview Worker separate from production', () => {
    const name = (f: string) => /"name": "([^"]+)"/.exec(readFileSync(f, 'utf8'))?.[1];
    expect(name('wrangler.jsonc')).toBe('codedatatools');
    expect(name('wrangler.preview.jsonc')).toBe('codedatatools-preview');
  });
});
