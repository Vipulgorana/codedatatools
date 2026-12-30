import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { enterText } from '../support/editor';
import { savedFile } from '../support/saved-file';
import { chooseSetting, fillSetting, switchSetting } from '../support/settings';

const ws = (page: Page) => page.locator('[data-workspace]');
const figure = (page: Page) => ws(page).locator('[data-figure]');

async function draw(page: Page, slug: string, input: string) {
  await page.goto(`/${slug}`);
  await enterText(page, input);
  await ws(page).locator('[data-action="process"]').click();
  await expect(ws(page)).toHaveAttribute('data-status', 'success');
  await expect(figure(page)).toBeVisible();
}

async function narrowAndAccessible(page: Page) {
  await page.setViewportSize({ width: 320, height: 700 });
  // Polled: the page lays itself out for the narrow window a moment after it is resized.
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
    )
    .toBe(false);
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => `${v.id} ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
}

/** Share of pixels near a color, in a saved PNG. */
const shareOf = (page: Page, png: Buffer, rgb: readonly number[]) =>
  page.evaluate(
    async ([data, [r = 0, g = 0, b = 0]]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d') as CanvasRenderingContext2D;
      context.drawImage(image, 0, 0);
      const { data: p } = context.getImageData(0, 0, image.width, image.height);
      let near = 0;
      for (let i = 0; i < p.length; i += 4)
        if (Math.hypot((p[i] ?? 0) - r, (p[i + 1] ?? 0) - g, (p[i + 2] ?? 0) - b) < 12) near++;
      return near / (p.length / 4);
    },
    [png.toString('base64'), rgb] as const,
  );

const SHOPS = 'Month,Online,Shop\nJan,120,240\nFeb,185,210\nMar,240,195';

test('chart-maker: columns, colors, kinds of chart, PNG and SVG', async ({ page }) => {
  await draw(page, 'chart-maker', SHOPS);
  await expect(figure(page).locator('path')).toHaveCount(6);
  await fillSetting(page, 'Title', 'Sales <b>2025</b>');
  await expect(figure(page).locator('text', { hasText: 'Sales <b>2025</b>' })).toBeVisible();

  // On a wide screen the colors are in a tab of the settings, on a phone below the chart.
  const style = ws(page).getByRole('tab', { name: 'Style' });
  if (await style.isVisible()) await style.click();
  const columns = ws(page).locator('[data-columns]');
  await columns.getByLabel('Color of Shop').fill('#aa00aa');
  await columns.getByRole('checkbox', { name: 'Online' }).uncheck();
  await expect(figure(page).locator('path')).toHaveCount(3);
  await expect(figure(page).locator('path').first()).toHaveAttribute('fill', '#aa00aa');

  const png = await savedFile(page, () =>
    ws(page).getByRole('button', { name: 'Download PNG' }).click(),
  );
  expect(png.name).toBe('Sales-b-2025-b.png');
  expect([png.bytes.readUInt32BE(16), png.bytes.readUInt32BE(20)]).toEqual([1920, 1080]);
  expect(await shareOf(page, png.bytes, [170, 0, 170])).toBeGreaterThan(0.1);
  const svg = await savedFile(page, () =>
    ws(page).getByRole('button', { name: 'Download SVG' }).click(),
  );
  const text = svg.bytes.toString('utf8');
  expect(text).toContain('Sales &lt;b&gt;2025&lt;/b&gt;');
  expect(text).not.toContain('transparent');

  for (const [value, mark] of [
    ['hbar', 'path'],
    ['line', 'circle'],
    ['area', 'path'],
    ['pie', 'path'],
  ] as const) {
    await chooseSetting(page, /^Chart$/, value);
    await expect(ws(page)).toHaveAttribute('data-stale', 'false');
    await expect(figure(page).locator(mark).first()).toBeAttached();
  }
  // The names of columns are the visitor's content and are not kept.
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/Online|Shop|Sales/);

  await ws(page).getByText('Show the values as a table').click();
  await expect(ws(page).getByRole('rowheader', { name: 'Feb' })).toBeVisible();
  await narrowAndAccessible(page);
});

test('chart-maker: values under the pointer, and an opened file', async ({ page, isMobile }) => {
  await draw(page, 'chart-maker', SHOPS);
  if (!isMobile) {
    await figure(page).locator('[data-hit="1"]').hover();
    await expect(ws(page).locator('[data-figure-tip]')).toHaveText('Feb\nOnline: 185\nShop: 210');
  }
  await page.goto('/chart-maker');
  await ws(page)
    .locator('input[type="file"]')
    .setInputFiles({
      name: 'data.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('city;value\nPorto;1,5\nOslo;2,5'),
    });
  await ws(page).locator('[data-action="process"]').click();
  await expect(figure(page).locator('path')).toHaveCount(2);
});

test('pie, bar and line graph makers', async ({ page }) => {
  await draw(page, 'pie-chart-maker', 'Rent,900\nFood,400\nBus,200');
  await expect(figure(page).getByText('60%', { exact: true })).toBeVisible();
  await switchSetting(page, 'Donut with the total');
  await expect(figure(page).getByText('1,500', { exact: true })).toBeVisible();
  await narrowAndAccessible(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await draw(page, 'bar-graph-maker', SHOPS);
  await chooseSetting(page, 'Group', 'percent');
  await expect(figure(page).getByText('33.3%', { exact: true })).toBeVisible();
  await narrowAndAccessible(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await draw(page, 'line-graph-maker', 'date,n\n2025-01-01,1\n2025-01-02,3\n2025-01-05,2');
  await expect(figure(page).locator('circle')).toHaveCount(3);
  await narrowAndAccessible(page);
});

test('venn-diagram-maker: lists, numbers and three circles', async ({ page }) => {
  await page.goto('/venn-diagram-maker');
  const lists = ws(page).getByRole('textbox', { name: /^List of circle/ });
  await lists.nth(0).fill('Anna\nBen\nCleo');
  await lists.nth(1).fill('ben\nDora');
  const parts = ws(page).locator('[data-region]');
  await expect(parts.nth(2)).toContainText('Butterflies and Moths: 1');
  await expect(figure(page).getByText('Ben', { exact: true })).toBeVisible();
  await ws(page).getByRole('button', { name: '3 circles' }).click();
  await expect(parts).toHaveCount(7);
  await ws(page).getByRole('button', { name: 'Numbers' }).click();
  await ws(page).getByRole('textbox', { name: 'Only Butterflies' }).fill('77');
  await expect(figure(page).getByText('77', { exact: true })).toBeVisible();
  const png = await savedFile(page, () =>
    ws(page).getByRole('button', { name: 'Download PNG' }).click(),
  );
  expect(png.name).toMatch(/^Venn-diagram-Butterflies-Moths/);
  await narrowAndAccessible(page);
});

test('word-cloud-generator: words out, back and in another place', async ({ page }) => {
  await draw(page, 'word-cloud-generator', 'river river river bridge bridge boat the the the');
  const words = figure(page).locator('text');
  await expect(words).toHaveText(['river', 'bridge', 'boat']);
  // The largest word stays in the middle; the others move.
  const place = await words.nth(1).getAttribute('y');
  await ws(page).getByRole('button', { name: 'Shuffle' }).click();
  await expect(words.nth(1)).not.toHaveAttribute('y', String(place));
  await ws(page).getByRole('button', { name: 'Leave out bridge' }).click();
  await expect(words).toHaveText(['river', 'boat']);
  await ws(page).getByRole('button', { name: 'Put back 1 removed' }).click();
  await expect(words).toHaveCount(3);
  await narrowAndAccessible(page);
});

test('json-visualizer: boxes open and close with mouse and keyboard', async ({ page }) => {
  await draw(page, 'json-visualizer', '{"user":{"name":"Ada","tags":["a","b"]},"id":7}');
  const info = ws(page).locator('[data-graph-info]');
  await expect(info).toHaveText('3 of 3 boxes open');
  const user = figure(page).locator('[data-path="$.user"]');
  await user.click();
  await expect(info).toHaveText('1 of 3 boxes open');
  await expect(user).toHaveAttribute('aria-expanded', 'false');
  await expect(user).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(info).toHaveText('3 of 3 boxes open');
  await ws(page).getByRole('button', { name: 'Smaller' }).click();
  await expect(ws(page).getByText('75%', { exact: true })).toBeVisible();
  await ws(page).locator('summary', { hasText: 'Save picture' }).click();
  const png = await savedFile(page, () =>
    ws(page).getByRole('button', { name: 'Download PNG' }).click(),
  );
  expect(png.name).toBe('json-diagram.png');
  await ws(page).getByRole('searchbox', { name: 'Find a name or value' }).fill('Ada');
  await expect(figure(page).locator('[data-found]')).toHaveCount(1);
  await narrowAndAccessible(page);
});
