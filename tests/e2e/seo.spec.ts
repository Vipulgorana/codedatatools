import { expect, PAGES, test } from './fixtures';
import { openFolded } from '../support/docs';

/** Prompt 21: what a crawler receives from the real static host (Wrangler), without JavaScript. */

test('every internally linked page returns 200 at its canonical URL', async ({ request }) => {
  const queue = ['/'];
  const seen = new Set(queue);
  for (let path = queue.shift(); path; path = queue.shift()) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(200);
    if (!res.headers()['content-type']?.startsWith('text/html')) continue; // security.txt
    const html = await res.text();
    expect(html, path).toContain(`<link rel="canonical" href="https://codedatatools.com${path}">`);
    for (const m of html.matchAll(/<a\b[^>]*href="(\/[^"#?]*)/g)) {
      const next = m[1] ?? '/';
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  for (const path of PAGES.filter((p) => p !== '/no-such-page'))
    expect([...seen], path).toContain(path);
});

test('duplicate URL forms redirect to the canonical path', async ({ request }) => {
  for (const [from, to] of [
    ['/tools/', '/tools'],
    ['/tools.html', '/tools'],
    ['/json-minifier/', '/json-minifier'],
    ['/guides/json-minification.html', '/guides/json-minification'],
    ['/index.html', '/'],
  ] as const) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect([301, 307, 308], from).toContain(res.status());
    expect(res.headers()['location'], from).toBe(to);
  }
});

test('unknown and draft URLs return a noindex 404', async ({ request }) => {
  for (const path of ['/no-such-page', '/guides/no-such-guide', '/html-minifier']) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(404);
    expect(await res.text(), path).toContain('<meta name="robots" content="noindex, nofollow">');
  }
});

test('robots.txt and sitemap.xml are served with crawlable types', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.headers()['content-type']).toMatch(/^text\/plain/);
  expect(await robots.text()).not.toMatch(/^Disallow:/m);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toBe('application/xml; charset=utf-8');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('a tool page still answers what the tool does', async ({ page }) => {
    await page.goto('/json-minifier');
    await expect(page.locator('h1')).toHaveText('JSON Minifier');
    await expect(page.locator('#doc-definition + p')).toContainText('JSON Minifier');
    await expect(page.getByRole('heading', { name: 'Frequently asked questions' })).toBeVisible();
    await openFolded(page);
    await expect(page.locator('article a[href="/json-formatter"]').first()).toBeVisible();
  });
});
