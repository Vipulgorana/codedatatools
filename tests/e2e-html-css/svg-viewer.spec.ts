/** ADR-057: SVG Viewer draws unknown files, so this spec also checks that they stay pictures. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { expect, test } from '../e2e/fixtures';

const workspace = (page: Page) => page.locator('[data-workspace]');
const drawing = (page: Page) => page.locator('[data-image-preview]');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function openResult(page: Page) {
  const tab = page.getByRole('tab', { name: 'Result' });
  if (await tab.isVisible()) await tab.click();
}

async function upload(page: Page, text: string) {
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(text) });
}

const loaded = (page: Page) =>
  drawing(page).evaluate((e: HTMLImageElement) => [e.naturalWidth, e.naturalHeight]);
const violations = async (page: Page) =>
  (
    await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  ).violations.map((v) => v.id);

test('svg-viewer: drawing, zoom, background, code, download, 320 px and axe', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/svg-viewer');
  await expect(page.locator('h1')).toHaveText('SVG Viewer');
  await button(page, 'Sample').click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await openResult(page);
  await expect.poll(() => loaded(page)).toEqual([160, 100]);
  await expect(page.locator('[data-svg-facts]')).toContainText('160 × 100 px (from the viewBox)');

  // Fitted: a small drawing fills the panel. Then real sizes.
  expect((await drawing(page).boundingBox())?.width).toBeGreaterThan(200);
  const width = () => drawing(page).evaluate((e) => e.clientWidth);
  await button(page, 'Smaller').click();
  await button(page, 'Smaller').click();
  await button(page, 'Smaller').click();
  const before = await width();
  await button(page, 'Larger').click();
  expect(await width()).toBeGreaterThan(before);
  for (let i = 0; i < 16; i++) await button(page, 'Larger').click();
  expect(await width()).toBe(160 * 32);
  await expect(workspace(page)).toContainText('3200%');
  await button(page, 'Fit').click();
  await expect(button(page, 'Fit')).toHaveAttribute('aria-pressed', 'true');

  await page.getByLabel('Background').selectOption('black');
  await expect(page.locator('[data-backdrop]')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  expect(await violations(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  await openResult(page);
  await expect(drawing(page)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  expect(await violations(page)).toEqual([]);

  // Code from a web page is shown too, and the file that comes out has the namespace.
  await upload(page, '<svg width="24" height="12"><rect width="9" height="9"/></svg>');
  await expect(workspace(page)).toContainText('Added xmlns');
  await openResult(page);
  await expect.poll(() => loaded(page)).toEqual([24, 12]);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Download').click(),
  ]);
  expect(download.suggestedFilename()).toBe('logo.svg');
  expect(readFileSync(await download.path(), 'utf8')).toBe(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="12"><rect width="9" height="9"/></svg>',
  );

  await upload(page, '<svg><g></svg>');
  await expect(page.getByRole('alert')).toContainText('line 1, column 9');
});

test('svg-viewer: Larger and Smaller never go the wrong way, whatever the size', async ({
  page,
}) => {
  await page.goto('/svg-viewer');
  /** The size on screen; a fitted drawing fills the shorter side of its element. */
  const size = () => drawing(page).evaluate((e) => Math.min(e.clientWidth, e.clientHeight));
  for (const side of [4, 20_000]) {
    await upload(
      page,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}"><path d="M0 0h1v1z"/></svg>`,
    );
    await openResult(page);
    await expect.poll(() => loaded(page)).toEqual([side, side]);
    // The zoom of the drawing before is kept, within the limit.
    expect(await size(), `${side} at first`).toBeLessThanOrEqual(8_000);
    await button(page, 'Fit').click();
    const fitted = await size();
    await button(page, 'Larger').click();
    expect(await size(), `${side} larger`).toBeGreaterThanOrEqual(fitted);
    for (let i = 0; i < 16; i++) await button(page, 'Larger').click();
    expect(await size(), `${side} largest`).toBeLessThanOrEqual(8_000);
    await button(page, 'Fit').click();
    await button(page, 'Smaller').click();
    expect(await size(), `${side} smaller`).toBeLessThanOrEqual(fitted);
  }
});

test('svg-viewer: a hostile file runs nothing and opens no connection', async ({ page }) => {
  // Counts raw connections: a browser can reveal the visitor without sending a request (ADR-050).
  let connections = 0;
  const server = createServer((socket) => {
    connections++;
    socket.destroy();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const host = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  await page.goto('/svg-viewer');
  await page.waitForLoadState('networkidle');
  const sent: string[] = [];
  page.on('request', (r) => {
    if (!/^(?:data|blob):|\/_astro\//.test(r.url())) sent.push(r.url());
  });
  await upload(
    page,
    `<?xml-stylesheet href="${host}/a.css"?><!DOCTYPE svg SYSTEM "${host}/x.dtd" [<!ENTITY c "red">]>
<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30" onload="parent.__x=1">
<script>top.__x=1</script><script href="${host}/s.js"/><style>@import "${host}/i.css"; @font-face { font-family: f; src: url(${host}/f.woff2) }</style>
<image href="${host}/p.png" width="9" height="9"/><use href="${host}/u.svg#a"/>
<foreignObject width="40" height="30"><iframe xmlns="http://www.w3.org/1999/xhtml" src="${host}/frame"/><img xmlns="http://www.w3.org/1999/xhtml" src="${host}/img" onerror="top.__x=1"/></foreignObject>
<text font-family="f" fill="&c;">x</text><animate attributeName="x" onbegin="top.__x=1" dur="1s"/></svg>`,
  );
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await openResult(page);
  await expect.poll(() => loaded(page)).toEqual([40, 30]);
  await expect(workspace(page)).toContainText('scripts or script attributes');
  await expect(workspace(page)).toContainText('other files');
  await drawing(page).click();
  await page.waitForTimeout(500);
  server.close();
  expect(await page.evaluate(() => (window as unknown as { __x?: number }).__x)).toBeUndefined();
  expect(sent).toEqual([]);
  expect(connections).toBe(0);
  expect(new URL(page.url()).pathname).toBe('/svg-viewer');
});

test('svg-viewer: controls stay inside the panel on a phone with text at 200%', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can change the default text size here.');
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
  await page.goto('/svg-viewer');
  await button(page, 'Sample').click();
  await openResult(page);
  await expect(drawing(page)).toBeVisible();
  const view = page.locator('[data-output-view]');
  expect(await view.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
});
