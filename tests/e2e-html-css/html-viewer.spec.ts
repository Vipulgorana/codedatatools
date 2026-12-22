/** ADR-050: HTML Viewer renders user HTML, so this spec is the release gate for its isolation. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createServer, type AddressInfo } from 'node:net';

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
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  const phone = page.getByRole('button', { name: 'Phone width', exact: true });
  await phone.click();
  await expect(phone).toHaveAttribute('aria-pressed', 'true');
  expect((await frame.boundingBox())?.width).toBeLessThanOrEqual(390);
  await expect(frameOf(page).locator('body')).toHaveCSS('margin-left', '8px');

  await preview(page, '<p id="p" style="color: rgb(1, 2, 3)">second</p>');
  await expect(frameOf(page).locator('#p')).toHaveCSS('color', 'rgb(1, 2, 3)');
  expect(await page.evaluate(() => history.length), 'Back must leave the page').toBe(entries);

  await ws.locator('[data-panel=input] .cm-content').press('x');
  await expect(ws).toHaveAttribute('data-stale', 'true');
  await expect(page.locator('[data-stale-badge]')).toBeVisible();

  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);

  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(frame).toHaveCount(0);
});

test('html-viewer: only this route gets the relaxed style policy', async ({ request }) => {
  const policy = async (path: string) =>
    ((await request.get(path)).headers()['content-security-policy'] ?? '').split('; ');
  const site = await policy('/html-formatter');
  const viewer = await policy('/html-viewer');
  expect(site).toContain("style-src 'self'");
  expect(viewer.filter((d) => !site.includes(d))).toEqual([
    "style-src 'self' 'unsafe-inline'",
    "frame-src 'none'",
  ]);
  expect(site.filter((d) => !viewer.includes(d))).toEqual(["style-src 'self'"]);
});

test('html-viewer: a hostile page runs nothing, sends nothing and cannot leave', async ({
  page,
}) => {
  // Counts raw connections, so preconnects and failed TLS handshakes are noticed too.
  let connections = 0;
  const tracker = createServer((socket) => {
    connections++;
    socket.destroy();
  });
  await new Promise<void>((resolve) => tracker.listen(0, '127.0.0.1', resolve));
  const REMOTE = `https://127.0.0.1:${(tracker.address() as AddressInfo).port}`;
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
  const loads = ['/leak', `${REMOTE}/leak`]
    .map(
      (u) => `
      <link rel="preconnect" href="${u}"><link rel="stylesheet" href="${u}-css"><link rel="preload" as="image" href="${u}-preload">
      <link rel="prerender" href="${u}-prerender"><link rel="prefetch" href="${u}-prefetch"><link rel="icon" href="${u}-icon">
      <link rel="modulepreload" href="${u}-module"><link rel="manifest" href="${u}-manifest">
      <style>@import "${u}-import"; @font-face { font-family: f; src: url("${u}-font"); }
        body { font-family: f, serif; background: url("${u}-bg"); }</style>
      <img src="${u}-img" srcset="${u}-srcset 2x"><svg><image href="${u}-svg"/></svg>
      <video src="${u}-video" poster="${u}-poster" autoplay></video><audio src="${u}-audio" autoplay></audio>
      <object data="${u}-object"></object><embed src="${u}-embed"><iframe src="${u}-frame"></iframe>
      <iframe srcdoc="<img src='${u}-nested'><script>parent.parent.postMessage(1,'*')</script>"></iframe>`,
    )
    .join('');
  const hostile = `<!doctype html>
    <meta http-equiv="Content-Security-Policy" content="default-src * 'unsafe-inline'">
    <base href="${REMOTE}/"><meta http-equiv="refresh" content="0;url=${REMOTE}/leak-refresh">
    <script>top.postMessage(1, '*'); alert(1); top.location = '/leak-top'; fetch('/leak-fetch')</script>
    ${loads}
    <img src="x" onerror="top.postMessage(1, '*')"><svg onload="top.postMessage(1, '*')"></svg>
    <form action="/leak-form" target="_top"><input name="q" value="1"><button id="submit">s</button></form>
    <a id="self" href="${REMOTE}/leak-self">a</a> <a id="top" target="_top" href="${REMOTE}/leak-top">b</a>
    <a id="blank" target="_blank" href="${REMOTE}/leak-blank">c</a>
    <a id="ping" href="#x" ping="${REMOTE}/leak-ping">d</a>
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

  await preview(page, `<frameset><frame src="${REMOTE}/leak-frameset"></frameset>`);
  await page.waitForTimeout(500);
  tracker.close();
  expect(sent).toEqual([]);
  expect(connections, 'connections to another host').toBe(0);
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
