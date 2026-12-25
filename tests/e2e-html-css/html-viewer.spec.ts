/** ADR-050: HTML Viewer renders user HTML, so this spec is the release gate for its isolation. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createServer, type AddressInfo } from 'node:net';
import { startManual } from '../support/settings';

// Not the shared fixture: that one fails on console errors, and blocked content always causes some.

const frameOf = (page: Page) => page.frameLocator('[data-preview-frame]');

async function preview(page: Page, html: string) {
  await page.locator('input[type=file]').setInputFiles({
    name: 'page.html',
    mimeType: 'text/html',
    buffer: Buffer.from(html),
  });
  const ws = page.locator('[data-workspace]');
  await expect(ws).toHaveAttribute('data-status', 'dirty');
  await page.getByRole('button', { name: 'Preview HTML', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
}

test('html-viewer: sample, styles, stale state, phone width, history and axe', async ({ page }) => {
  await startManual(page);
  await page.goto('/html-viewer');
  const ws = page.locator('[data-workspace]');
  const frame = page.locator('[data-preview-frame]');
  await expect(frame).toHaveCount(0);
  const entries = await page.evaluate(() => history.length);

  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await expect(frame, 'nothing is shown before the user asks').toHaveCount(0);
  await page.getByRole('button', { name: 'Preview HTML', exact: true }).click();
  await expect(frameOf(page).getByRole('heading', { name: 'Order received' })).toBeVisible();
  await expect(frameOf(page).locator('.card')).toHaveCSS('border-radius', '8px');
  await expect(frame).toHaveAttribute('sandbox', '');
  // From the top: halfway, the sticky header covers a link, which axe counts as a small target.
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  const phone = page.getByRole('button', { name: 'Phone width', exact: true });
  if ((page.viewportSize()?.width ?? 0) >= 640) {
    await phone.click();
    await expect(phone).toHaveAttribute('aria-pressed', 'true');
  } else {
    await expect(phone, 'a phone is already that narrow').toBeHidden();
  }
  expect((await frame.boundingBox())?.width).toBeLessThanOrEqual(390);
  await expect(frameOf(page).locator('body')).toHaveCSS('margin-left', '8px');

  const tablet = page.getByRole('button', { name: 'Tablet width', exact: true });
  await tablet.click();
  await expect(page.locator('[aria-pressed=true]', { hasText: 'Phone width' })).toHaveCount(0);
  expect((await frame.boundingBox())?.width).toBe(768);
  await expect(frameOf(page).locator('body')).toHaveCSS('margin-left', '32px');
  await tablet.click();

  await preview(page, '<p id="p" style="color: rgb(1, 2, 3)">second</p>');
  await expect(frameOf(page).locator('#p')).toHaveCSS('color', 'rgb(1, 2, 3)');
  expect(await page.evaluate(() => history.length), 'Back must leave the page').toBe(entries);

  await ws.locator('[data-panel=input] .cm-content').press('x');
  await expect(ws).toHaveAttribute('data-stale', 'true');
  await expect(page.locator('[data-stale-badge]')).toBeVisible();

  await page.setViewportSize({ width: 320, height: 700 });
  await expect(phone, 'a phone is already that narrow').toBeHidden();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);

  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(frame).toHaveCount(0);
});

test('html-viewer: large view keeps our bar and a margin around the page', async ({ page }) => {
  await page.goto('/html-viewer');
  const open = page.getByRole('button', { name: 'Large view', exact: true });
  await expect(page.getByRole('button', { name: /^Large view/ })).toBeDisabled();
  await preview(page, '<p id="p" style="position: fixed; inset: 0">fills its frame</p>');
  await open.press('Enter'); // a click does not focus a button in WebKit
  const dialog = page.getByRole('dialog', { name: 'Large preview of your HTML' });
  await expect(dialog).toBeVisible();
  const frame = page.locator('[data-preview-frame]');
  await expect(frame, 'one document at a time').toHaveCount(1);
  await expect(frame).toHaveAttribute('sandbox', '');
  await expect(frameOf(page).locator('#p')).toBeVisible();

  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const box = await dialog.boundingBox();
  const inner = await frame.boundingBox();
  if (!box || !inner) throw new Error('no box');
  expect(box.x).toBeGreaterThan(8); // ADR-050 rule 5: it never fills the window
  expect(box.y).toBeGreaterThan(8);
  expect(box.x + box.width).toBeLessThan(width - 8);
  expect(box.y + box.height).toBeLessThan(height - 8);
  expect(inner.y).toBeGreaterThan(box.y + 30);
  expect(inner.y + inner.height).toBeLessThan(box.y + box.height);
  // From the top: halfway, the sticky header covers a link, which axe counts as a small target.
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(frameOf(page).locator('#p')).toBeVisible();
  await open.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('html-viewer: only this route gets the relaxed style policy', async ({ request }) => {
  const policy = async (path: string) =>
    ((await request.get(path)).headers()['content-security-policy'] ?? '').split('; ');
  const site = await policy('/html-formatter');
  // The tools without analytics (ADR-066) share the strict policy that the viewer's is based on.
  const strict = await policy('/jwt-decoder');
  const viewer = await policy('/html-viewer');
  expect(site).toContain("style-src 'self'");
  expect(strict).toContain("style-src 'self'");
  expect(viewer.filter((d) => !strict.includes(d))).toEqual([
    "style-src 'self' 'unsafe-inline'",
    // No 'self': Firefox can start image loads before the preview's own policy applies.
    'img-src data: blob:',
    "frame-src 'none'",
  ]);
  expect(strict.filter((d) => !viewer.includes(d))).toEqual([
    "style-src 'self'",
    "img-src 'self' data: blob:",
  ]);
  // Analytics is allowed on ordinary tools only, never here.
  expect(site.join(' ')).toContain('googletagmanager');
  expect(viewer.join(' ')).not.toContain('google');
});

const LEAKS = [
  'audio',
  'base',
  'bg',
  'blank',
  'css',
  'embed',
  'font',
  'frame',
  'frameset',
  'icon',
  'img',
  'import',
  'manifest',
  'module',
  'nested',
  'object',
  'ping',
  'poster',
  'preconnect',
  'prefetch',
  'preload',
  'prerender',
  'refresh',
  'self',
  'srcset',
  'svg',
  'top',
  'video',
] as const;

test('html-viewer: a hostile page runs nothing, sends nothing and cannot leave', async ({
  page,
}) => {
  await startManual(page);
  // One listener per kind of leak, so a failure names its cause. They count raw connections, because
  // a browser can connect to a host (and so reveal the visitor) without sending a request.
  const connections: Record<string, number> = {};
  const ports: Record<string, number> = {};
  const listeners = await Promise.all(
    LEAKS.map(async (name) => {
      const server = createServer((socket) => {
        connections[name] = (connections[name] ?? 0) + 1;
        socket.destroy();
      });
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      ports[name] = (server.address() as AddressInfo).port;
      return server;
    }),
  );
  const remote = (name: (typeof LEAKS)[number]) => `https://127.0.0.1:${ports[name]}`;
  const sent: string[] = [];
  const dialogs: string[] = [];
  page.on('dialog', (d) => {
    dialogs.push(d.message());
    void d.dismiss();
  });
  page.on('popup', (p) => sent.push(`popup ${p.url()}`));
  await page.goto('/html-viewer');
  await page.evaluate(() => {
    window.addEventListener('message', () => {
      (window as unknown as { __messaged?: boolean }).__messaged = true;
    });
  });
  await page.waitForLoadState('networkidle');
  // A request stopped by the policy still raises 'request', then fails. One with a response got out.
  // WebKit draws its media controls from in-memory `blob:` icons, which never use the network.
  page.on('response', (r) => {
    if (!r.url().startsWith('blob:')) sent.push(r.url());
  });

  // Resources by relative URL (our own host) and by absolute URL.
  const loads = [(name: (typeof LEAKS)[number]) => `/leak-${name}`, remote]
    .map(
      (at) => `
      <link rel="preconnect" href="${at('preconnect')}"><link rel="stylesheet" href="${at('css')}"><link rel="preload" as="image" href="${at('preload')}">
      <link rel="prerender" href="${at('prerender')}"><link rel="prefetch" href="${at('prefetch')}"><link rel="icon" href="${at('icon')}">
      <link rel="modulepreload" href="${at('module')}"><link rel="manifest" href="${at('manifest')}">
      <style>@import "${at('import')}"; @font-face { font-family: f; src: url("${at('font')}"); }
        body { font-family: f, serif; background: url("${at('bg')}"); }</style>
      <img src="${at('img')}" srcset="${at('srcset')} 2x"><svg><image href="${at('svg')}"/></svg>
      <video src="${at('video')}" poster="${at('poster')}" autoplay></video><audio src="${at('audio')}" autoplay></audio>
      <object data="${at('object')}"></object><embed src="${at('embed')}"><iframe src="${at('frame')}"></iframe>
      <iframe srcdoc="<img src='${at('nested')}'><script>parent.parent.postMessage(1,'*')</script>"></iframe>`,
    )
    .join('');
  const hostile = `<!doctype html>
    <meta http-equiv="Content-Security-Policy" content="default-src * 'unsafe-inline'">
    <base href="${remote('base')}/"><meta http-equiv="refresh" content="0;url=${remote('refresh')}">
    <script>top.postMessage(1, '*'); alert(1); top.location = '/leak-top'; fetch('/leak-fetch')</script>
    ${loads}
    <img src="x" onerror="top.postMessage(1, '*')"><svg onload="top.postMessage(1, '*')"></svg>
    <form action="/leak-form" target="_top"><input name="q" value="1"><button id="submit">s</button></form>
    <a id="self" href="${remote('self')}">a</a> <a id="top" target="_top" href="${remote('top')}">b</a>
    <a id="blank" target="_blank" href="${remote('blank')}">c</a>
    <a id="ping" href="#x" ping="${remote('ping')}">d</a>
    <a id="js" href="javascript:top.postMessage(1,'*')">e</a>
    <a id="download" download href="data:text/plain,x">f</a>
    <p id="end" style="color: rgb(4, 5, 6)">CANARY7f3a</p>`;
  await preview(page, hostile);
  await expect(frameOf(page).locator('#end')).toHaveCSS('color', 'rgb(4, 5, 6)');

  for (const id of ['submit', 'ping', 'js', 'download', 'blank', 'top', 'self'])
    await frameOf(page)
      .locator(`#${id}`)
      .dispatchEvent('click', undefined, { timeout: 2_000 })
      .catch(() => undefined); // a blocked navigation may already have replaced the document
  await page.waitForTimeout(500);

  await preview(page, `<frameset><frame src="${remote('frameset')}"></frameset>`);
  await page.waitForTimeout(500);
  for (const server of listeners) server.close();
  expect(sent).toEqual([]);
  expect(connections, 'connections to another host').toEqual({});
  expect(dialogs).toEqual([]);
  expect(new URL(page.url()).pathname).toBe('/html-viewer');
  expect(new URL(page.url()).hash + new URL(page.url()).search).toBe('');
  expect(
    await page.evaluate(() => ({
      messaged: (window as unknown as { __messaged?: boolean }).__messaged ?? false,
      stored: JSON.stringify({ ...localStorage, ...sessionStorage }).includes('CANARY7f3a'),
      cookie: document.cookie,
      state: JSON.stringify(history.state),
    })),
  ).toEqual({ messaged: false, stored: false, cookie: '', state: 'null' });
});
