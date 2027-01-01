import { expect, test, type Page } from '@playwright/test';

/** Tools work without a connection once they were used (ADR-104). */
const heading = (page: Page, name: string) =>
  page.getByRole('heading', { level: 1, name, exact: true });
const workspace = (page: Page) => page.locator('[data-workspace]').first();

const keptPaths = (page: Page) =>
  page.evaluate(async () => {
    const all: string[] = [];
    for (const name of await caches.keys())
      for (const { url } of await (await caches.open(name)).keys()) all.push(url);
    return all;
  });

/** Opens a page and waits until its files are kept. */
async function visit(page: Page, path: string) {
  await page.goto(path);
  const { pathname } = new URL(path, 'http://localhost');
  await expect
    .poll(async () => (await keptPaths(page)).some((url) => new URL(url).pathname === pathname))
    .toBe(true);
}

test('a used tool works again without a connection', async ({ page, context }) => {
  for (const slug of ['json-formatter', 'image-resizer']) {
    await visit(page, `/${slug}`);
    await workspace(page)
      .getByRole('button', { name: /^(Try a )?sample$/i })
      .first()
      .click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success', { timeout: 20_000 });
  }
  await context.setOffline(true);
  for (const [slug, name] of [
    ['json-formatter', 'JSON Formatter'],
    ['image-resizer', 'Image Resizer'],
  ] as const) {
    await page.goto(`/${slug}?utm_source=x`);
    await expect(heading(page, name)).toBeVisible();
    await workspace(page)
      .getByRole('button', { name: /^(Try a )?sample$/i })
      .first()
      .click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success', { timeout: 20_000 });
  }
  await page.goto('/');
  await expect(heading(page, 'Free Online Tools for PDF, Images, Data and Code')).toBeVisible();
});

test('a page that was never opened names the tools that were', async ({ page, context }) => {
  await visit(page, '/word-counter');
  await context.setOffline(true);
  await page.goto('/merge-pdf');
  await expect(heading(page, 'You are offline')).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: 'Word Counter' }).first().click();
  await expect(heading(page, 'Word Counter')).toBeVisible();
});

test('keeps no input and no search part of an address', async ({ page }) => {
  await visit(page, '/json-formatter?quokka=1');
  await visit(page, '/');
  await page.reload();
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData('text/plain', '{"quokka": 7}');
    document.body.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    );
  });
  await page.locator('#cdt-search').getByRole('option', { name: 'JSON Formatter' }).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  const paths = await keptPaths(page);
  expect(paths.filter((p) => p.includes('?'))).toEqual([]);
  const bodies = await page.evaluate(async () => {
    const all: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const key of await cache.keys())
        all.push((await (await cache.match(key))?.text()) ?? '');
    }
    return all.filter((text) => text.includes('quokka')).length;
  });
  expect(bodies).toBe(0);
});

test('"Clear stored data" deletes the copies', async ({ page }) => {
  await visit(page, '/privacy');
  await page.reload();
  await expect(page.getByText('Pages kept for offline use')).toBeVisible();
  await page.getByRole('button', { name: 'Clear stored data' }).click();
  await expect.poll(() => keptPaths(page)).toEqual([]);
  await expect(page.getByText('Pages kept for offline use')).toHaveCount(0);
});

test('the site can be installed', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const response = await request.get(href ?? '');
  const manifest = (await response.json()) as { start_url: string; icons: { src: string }[] };
  expect(manifest.start_url).toBe('/');
  for (const { src } of manifest.icons) expect((await request.get(src)).ok()).toBe(true);
  expect((await request.get('/sw.js')).headers()['cache-control']).toBe('no-cache');
});
