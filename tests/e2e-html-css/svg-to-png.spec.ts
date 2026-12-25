/** ADR-058: checks the downloaded file itself, because only the browser can make the PNG. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { expect, test } from '../e2e/fixtures';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const info = (page: Page) => page.locator('[data-png-info]');

async function openResult(page: Page) {
  const tab = page.getByRole('tab', { name: 'PNG image' });
  if (await tab.isVisible()) await tab.click();
}

async function upload(page: Page, text: string, size = ' px') {
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(text) });
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await openResult(page);
  await expect(info(page)).toContainText(size); // the last image stays until the new one is ready
}

/** The downloaded PNG: its name, size and the colors at some points. */
async function save(page: Page, points: [number, number][] = []) {
  await expect(info(page)).toContainText(' px, ');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Download PNG').click(),
  ]);
  const file = readFileSync(await download.path());
  expect(file.subarray(1, 4).toString()).toBe('PNG');
  const colors = await page.evaluate(
    async ({ base64, at }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context?.drawImage(image, 0, 0);
      return at.map(([x, y]) => [...(context?.getImageData(x, y, 1, 1).data ?? [])].join());
    },
    { base64: file.toString('base64'), at: points },
  );
  return {
    name: download.suggestedFilename(),
    size: [file.readUInt32BE(16), file.readUInt32BE(20)],
    colors,
  };
}

const HALF = '<svg viewBox="0 0 40 20"><path fill="#f00" d="M0 0h20v20H0z"/></svg>';
const RED = '255,0,0,255';

test('svg-to-png: size, background, download, limits, 320 px and axe', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/svg-to-png');
  await expect(page.locator('h1')).toHaveText('SVG to PNG');
  await button(page, 'Sample').click();
  await openResult(page);
  await expect(info(page)).toContainText('64 × 64 px');
  // The text output would be the SVG, so its buttons are not there.
  await expect(button(page, 'Download')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Copy SVG' })).toHaveCount(0);

  await upload(page, HALF, '40 × 20 px');
  expect(await save(page, [[5, 5]])).toMatchObject({ name: 'logo-40x20.png', size: [40, 20] });

  await page.getByLabel('Width').fill('4000');
  await expect(page.getByLabel('Height')).toHaveValue('2000');
  // Sharp: the shapes are drawn at the new size, not enlarged.
  expect(
    await save(page, [
      [1998, 1000],
      [2001, 1000],
    ]),
  ).toEqual({ name: 'logo-4000x2000.png', size: [4000, 2000], colors: [RED, '0,0,0,0'] });

  await page.getByLabel('Width').fill('9000');
  await expect(info(page)).toContainText('8,192');
  await expect(page.getByRole('button', { name: /^Download PNG/ })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await page.getByLabel('Height').fill('');
  await expect(info(page)).toContainText('whole number');

  await button(page, '3×').click();
  await expect(button(page, '3×')).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Background').selectOption('white');
  expect(await save(page, [[100, 30]])).toMatchObject({
    size: [120, 60],
    colors: ['255,255,255,255'],
  });
  await page.getByLabel('Background').selectOption('color');
  await page.getByLabel('Color', { exact: true }).fill('#0000ff');
  await expect(info(page)).toContainText(' px, ');
  expect(await save(page, [[100, 30]])).toMatchObject({ colors: ['0,0,255,255'] });

  const violations = async () =>
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations.map((v) => v.id);
  expect(await violations()).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  await openResult(page);
  await expect(button(page, 'Download PNG')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  expect(await violations()).toEqual([]);

  // The next file keeps the chosen settings.
  await upload(page, '<svg width="10" height="10"><path d="M0 0h1"/></svg>', '30 × 30 px');
  expect(await save(page)).toMatchObject({ size: [30, 30] });
});

test('svg-to-png: a picture inside the SVG is in the PNG', async ({ page }) => {
  await page.goto('/svg-to-png');
  const pixel = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 8;
    const context = canvas.getContext('2d');
    if (context) context.fillStyle = '#f00';
    context?.fillRect(0, 0, 8, 8);
    return canvas.toDataURL();
  });
  await upload(
    page,
    `<svg viewBox="0 0 20 20"><image href="${pixel}" width="20" height="20"/></svg>`,
  );
  expect(await save(page, [[10, 10]])).toMatchObject({ colors: [RED] });
});

test('svg-to-png: HTML gives an image or a message, and nothing is loaded', async ({ page }) => {
  let connections = 0;
  const server = createServer((socket) => {
    connections++;
    socket.destroy();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const host = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  await page.goto('/svg-to-png');
  await upload(
    page,
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30" onload="parent.__x=1"><script>top.__x=1</script>
<style>@import "${host}/i.css";</style><image href="${host}/p.png" width="9" height="9"/>
<foreignObject width="40" height="30"><img xmlns="http://www.w3.org/1999/xhtml" src="${host}/img" onerror="top.__x=1"/></foreignObject></svg>`,
  );
  await expect(info(page)).toContainText(/40 × 30 px, |foreignObject/);
  await page.waitForTimeout(300);
  server.close();
  expect(await page.evaluate(() => (window as unknown as { __x?: number }).__x)).toBeUndefined();
  expect(connections).toBe(0);
});
