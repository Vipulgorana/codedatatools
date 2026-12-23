import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';

test('color-converter: formats, pickers, contrast, errors, 320 px and axe', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/color-converter');
  await expect(page.locator('h1')).toHaveText('Color Converter');
  const ws = page.locator('[data-workspace]');
  const row = (id: string) => ws.locator(`[data-result-row="${id}"] dd > span`);
  const color = ws.getByLabel('Color', { exact: true });
  const violations = async () =>
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations.map((v) => v.id);

  await expect(row('rgb')).toHaveText('rgb(15, 118, 110)');
  await expect(row('contrast')).toHaveText('5.47:1');
  expect(await violations()).toEqual([]);

  await color.fill('#ff000080');
  await expect(row('rgb')).toHaveText('rgba(255, 0, 0, 0.5)');
  await ws.getByLabel('RGB and HSL notation').selectOption('spaces');
  await expect(row('hsl')).toHaveText('hsl(0 100% 50% / 0.5)');
  await expect(ws.locator('[data-color-preview] > span').last()).toHaveCSS(
    'color',
    'rgba(255, 0, 0, 0.5)',
  );

  // The picker has no alpha, so the typed one stays.
  await ws.getByLabel('Pick color').fill('#0000ff');
  await expect(color).toHaveValue('#0000ff80');
  await ws.getByLabel('Pick background').fill('#000000');
  await expect(ws.getByLabel('Background for the contrast ratio')).toHaveValue('#000000');

  await color.fill('oklch(70% 0.3 150)');
  await expect(ws).toContainText('outside sRGB');
  const waiting = page.waitForEvent('download');
  await ws.getByRole('button', { name: 'Download JSON' }).click();
  const file = JSON.parse(readFileSync(await (await waiting).path(), 'utf8')) as { hex: string };
  expect(file.hex).toMatch(/^#[\da-f]{6}$/);

  await color.fill('rgb(1 2');
  await expect(page.getByRole('alert')).toContainText('closing bracket');
  await expect(ws.getByLabel('Pick color')).toBeVisible();

  // The sample shows the visitor's own colors, so use a pair that is readable.
  await color.fill('teal');
  await ws.getByLabel('Background for the contrast ratio').fill('white');
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  expect(await violations()).toEqual([]);
});
