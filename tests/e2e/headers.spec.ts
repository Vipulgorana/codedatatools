import { readFileSync } from 'node:fs';
import { routeHeaders } from '../../scripts/check-live.mjs';
import { expect, PAGES, test } from './fixtures';

const routes = routeHeaders(readFileSync('public/_headers', 'utf8')) as Record<
  string,
  Record<string, string>
>;

/** The `/*` block of public/_headers, i.e. what every response must carry. */
const expected = Object.fromEntries(
  (/^\/\*\n((?: {2}.+\n)+)/.exec(readFileSync('public/_headers', 'utf8'))?.[1] ?? '')
    .trimEnd()
    .split('\n')
    .map((line) => {
      const at = line.indexOf(':');
      return [line.slice(0, at).trim().toLowerCase(), line.slice(at + 1).trim()];
    }),
);

test('security headers are served on every page type and data file', async ({ request }) => {
  expect(Object.keys(expected).sort()).toEqual([
    'content-security-policy',
    'cross-origin-opener-policy',
    'permissions-policy',
    'referrer-policy',
    'strict-transport-security',
    'x-content-type-options',
    'x-frame-options',
  ]);
  for (const path of [
    ...PAGES,
    '/search-index.json',
    '/robots.txt',
    '/.well-known/security.txt',
    '/theme-init.js',
  ]) {
    const headers = (await request.get(path)).headers();
    for (const [name, value] of Object.entries(expected))
      expect(headers[name], `${path} ${name}`).toBe(routes[path]?.[name] ?? value);
  }
});

test('security.txt is a valid, unexpired RFC 9116 file', async ({ request }) => {
  const res = await request.get('/.well-known/security.txt');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toMatch(/^text\/plain/);
  const fields = (await res.text())
    .trimEnd()
    .split('\n')
    .map((line) => line.split(/: (.*)/).slice(0, 2));
  expect(fields.map(([name]) => name)).toEqual([
    'Contact',
    'Expires',
    'Preferred-Languages',
    'Canonical',
  ]);
  const value = Object.fromEntries(fields) as Record<string, string>;
  expect(value['Contact']).toBe('mailto:security@codedatatools.com');
  expect(value['Canonical']).toBe('https://codedatatools.com/.well-known/security.txt');
  const daysLeft = (Date.parse(value['Expires'] ?? '') - Date.now()) / 86_400_000;
  expect(daysLeft).toBeGreaterThan(300);
  expect(daysLeft).toBeLessThan(365);
});
