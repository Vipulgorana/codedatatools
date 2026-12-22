import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test } from '../e2e/fixtures';
import { IMAGES } from '../fixtures/images';

// While it records a trace, Playwright requests a replaced blob: image again from inside the page
// (Network.loadNetworkResource). `connect-src 'self'` blocks that, and the guard fixture fails the test.
test.use({ trace: 'off' });

const PNG = IMAGES[0]?.base64 ?? '';
const workspace = (page: Page) => page.locator('[data-workspace]');
const preview = (page: Page) => page.locator('[data-image-preview]');
const process = (page: Page) => workspace(page).locator('[data-action="process"]').click();
const naturalSize = (page: Page) =>
  preview(page).evaluate((e: HTMLImageElement) => [e.naturalWidth, e.naturalHeight]);

async function upload(page: Page, name: string, mimeType: string, buffer: Buffer) {
  await workspace(page).locator('input[type=file]').setInputFiles({ name, mimeType, buffer });
}

async function choose(page: Page, label: string, value: string) {
  const select = page.getByLabel(label);
  if (!(await select.isVisible())) await page.locator('summary', { hasText: 'Options' }).click();
  await select.selectOption(value);
  await page.keyboard.press('Escape');
}

async function checkPage(page: Page) {
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
}

test('image-to-base64: preview, every output format, download, errors, 320 px and axe', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto('/image-to-base64');
  await expect(page.locator('h1')).toHaveText('Image to Base64');
  const ws = workspace(page);
  const output = ws.locator('[data-panel=output] .cm-content');

  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await process(page);
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(output).toContainText('data:image/svg+xml;base64,PHN2Zy');

  // A wrong file name must not decide the type.
  await upload(page, 'photo.jpg', 'image/jpeg', Buffer.from(PNG, 'base64'));
  await expect(page.locator('[data-image-info]')).toHaveText('PNG image, 7 × 5 px');
  await expect.poll(() => naturalSize(page)).toEqual([7, 5]);
  await process(page);
  await expect(output).toHaveText(`data:image/png;base64,${PNG}`);

  await choose(page, 'Output as', 'html');
  await process(page);
  await expect(output).toHaveText(`<img src="data:image/png;base64,${PNG}" alt="">`);
  await choose(page, 'Output as', 'base64');
  await process(page);
  await expect(output).toHaveText(PNG);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download', exact: true }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('photo.base64.txt');
  expect(readFileSync(await download.path(), 'utf8')).toBe(PNG);
  await checkPage(page);

  await upload(page, 'a.pdf', 'application/pdf', Buffer.from('%PDF-1.7'));
  await expect(preview(page)).toHaveCount(0);
  await process(page);
  await expect(page.getByRole('alert')).toContainText('Use Base64 Encoder');
});

test('base64-to-image: every format, typed download, warnings, failures, 320 px and axe', async ({
  page,
  browserName,
}) => {
  test.setTimeout(120_000);
  await page.goto('/base64-to-image');
  await expect(page.locator('h1')).toHaveText('Base64 to Image');
  const ws = workspace(page);
  const convert = async (text: string) => {
    await upload(page, 'in.txt', 'text/plain', Buffer.from(text));
    await process(page);
  };

  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await process(page);
  await expect(page.locator('[data-image-info]')).toHaveText('PNG image, 48 × 48 px');
  await expect.poll(() => naturalSize(page)).toEqual([48, 48]);
  await checkPage(page);

  for (const image of IMAGES) {
    await convert(image.base64);
    await expect(ws).toHaveAttribute('data-status', 'success');
    await expect(page.locator('[data-image-info]')).toContainText(
      `${image.width} × ${image.height} px`,
    );
    // The browser is the independent judge of the size, where it can read the format.
    if (image.format !== 'avif' || browserName === 'chromium')
      await expect.poll(() => naturalSize(page), image.name).toEqual([image.width, image.height]);
  }

  await convert(`<img src="data:image/gif;base64,${PNG}">`);
  await expect(ws).toContainText('the data is a PNG image');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download', exact: true }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('image.png');
  expect(readFileSync(await download.path()).toString('base64')).toBe(PNG);

  // A small file that claims 50,000 × 50,000 px is never given to the browser's decoder.
  const bomb = Buffer.from(PNG, 'base64');
  bomb.writeUInt32BE(50_000, 16);
  bomb.writeUInt32BE(50_000, 20);
  await convert(bomb.toString('base64'));
  await expect(ws).toContainText('more than 50 million pixels');
  await expect(preview(page)).toHaveCount(0);

  await convert(Buffer.from(PNG, 'base64').subarray(0, 45).toString('base64'));
  await expect(page.locator('[data-image-failed]')).toBeVisible();
  await convert(PNG); // the message must not stay for the next image
  await expect.poll(() => naturalSize(page)).toEqual([7, 5]);

  await convert('aGVsbG8=');
  await expect(page.getByRole('alert')).toContainText('Use Base64 Decoder');
});

test('a hostile SVG runs nothing and contacts no server in either tool', async ({ page }) => {
  const reached: string[] = [];
  const server = createServer((req, res) => {
    reached.push(req.url ?? '');
    res.end();
  });
  server.on('connection', () => reached.push('connection'));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const host = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const svg = `<?xml version="1.0"?>
<?xml-stylesheet href="${host}/style.css" type="text/css"?>
<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30" onload="parent.__cdtXss=1">
<script>parent.__cdtXss=1;fetch('${host}/fetch')</script><script href="${host}/script.js"/>
<style>@import url(${host}/import.css); rect { fill: url(${host}/fill.svg#a) }</style>
<image href="${host}/image.png" width="9" height="9"/><use href="${host}/use.svg#a"/>
<foreignObject width="40" height="30"><iframe xmlns="http://www.w3.org/1999/xhtml" src="${host}/frame"/><img xmlns="http://www.w3.org/1999/xhtml" src="${host}/img"/></foreignObject>
<a href="${host}/link"><rect width="40" height="30"/></a></svg>`;
  try {
    for (const [path, name, body] of [
      ['/image-to-base64', 'x.svg', svg],
      ['/base64-to-image', 'x.txt', Buffer.from(svg).toString('base64')],
    ] as const) {
      await page.goto(path);
      await upload(page, name, 'text/plain', Buffer.from(body));
      await process(page);
      await expect(workspace(page)).toHaveAttribute('data-status', 'success');
      await expect.poll(() => naturalSize(page)).toEqual([40, 30]);
      // Not a blob: address, which would run the SVG in our origin if opened in a new tab.
      expect(await preview(page).getAttribute('src')).toMatch(/^data:image\/svg\+xml;base64,/);
      // On a phone the result tab is open after a run, and this preview is in the input tab.
      const inputTab = page.getByRole('tab', { name: 'Input image or SVG code' });
      if (await inputTab.isVisible()) await inputTab.click();
      await preview(page).click();
      await page.waitForTimeout(500);
      expect(new URL(page.url()).pathname).toBe(path);
      expect(
        await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
      ).toBeUndefined();
    }
    expect(reached).toEqual([]);
  } finally {
    server.close();
  }
});
