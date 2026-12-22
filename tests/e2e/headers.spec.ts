import { readFileSync } from 'node:fs';
import { expect, PAGES, test } from './fixtures';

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
    'x-content-type-options',
    'x-frame-options',
  ]);
  for (const path of [...PAGES, '/search-index.json', '/robots.txt', '/theme-init.js']) {
    const headers = (await request.get(path)).headers();
    for (const [name, value] of Object.entries(expected))
      expect(headers[name], `${path} ${name}`).toBe(value);
  }
});
