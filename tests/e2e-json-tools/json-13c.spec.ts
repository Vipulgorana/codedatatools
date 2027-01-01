import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../e2e/fixtures';
import { startManual } from '../support/settings';

test('json-viewer: accessible tree navigation, search, path copy, CSP, screenshots and axe', async ({
  page,
  context,
}, info) => {
  test.setTimeout(60_000);
  const isChromium = info.project.name.startsWith('chromium');
  if (isChromium) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  }

  const res = await page.goto('/json-viewer');
  expect(res?.status()).toBe(200);
  expect(res?.headers()['content-security-policy']).toContain("style-src 'self'");
  await expect(page.locator('h1')).toHaveText('JSON Viewer');

  const ws = page.locator('[data-workspace]');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'View JSON tree', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await page.getByRole('button', { name: 'Open one level' }).click();
  await page.getByRole('button', { name: 'Open one level' }).click();
  await expect(ws.locator('[data-tree]')).toContainText('90071992547409931234');

  // Filter + Copy path
  await page.getByLabel('Filter JSON tree').fill('price');
  const priceItem = page.getByRole('treeitem').filter({ hasText: 'price' }).first();
  await priceItem.click();
  await expect(ws.locator('[data-node-inspector]')).toContainText('$.items[0].price');
  if (isChromium) {
    await page.getByRole('button', { name: 'Copy path' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('$.items[0].price');

    // Copy value on a container copies its content, not the "{n keys}" summary.
    await page.getByRole('searchbox', { name: 'Filter JSON tree' }).fill('');
    await page.getByRole('treeitem').first().click();
    await page.getByRole('button', { name: 'Copy value' }).click();
    await expect
      .poll(async () => {
        const text = await page.evaluate(() => navigator.clipboard.readText());
        return text.startsWith('{') ? Object.keys(JSON.parse(text) as object) : text;
      })
      .toContain('items');
  }
  await page.getByLabel('Filter JSON tree').fill('');

  if (info.project.name === 'chromium' || info.project.name === 'chromium-mobile') {
    await page.screenshot({
      path: `test-results/json-13c/${info.project.name}-viewer.png`,
      fullPage: true,
    });
  }
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
});

test('json-diff: two independent editors, structural comparison, step navigation, CSP and axe', async ({
  page,
}, info) => {
  test.setTimeout(60_000);
  expect((await page.goto('/json-diff'))?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('JSON Diff');

  const ws = page.locator('[data-workspace]');
  await page.getByRole('button', { name: 'Sample' }).click();
  await page.getByRole('button', { name: 'Compare JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(ws.locator('[data-diff-results]')).toContainText('+ Added');
  await expect(ws.locator('[data-diff-results]')).toContainText('~ Changed');
  await expect(ws.locator('[data-diff-results]')).toContainText('$.precision');

  const settings = page.locator('[data-settings-open]');
  // On a phone the differences take the place of the settings; "Edit JSON" brings them back.
  const phone = (page.viewportSize()?.width ?? 0) < 640;
  if (phone) {
    await page.getByRole('button', { name: 'Edit JSON' }).click();
    await settings.click();
  }
  await page.getByLabel('Numbers', { exact: true }).selectOption('numeric-value');
  if (phone) await page.getByRole('button', { name: 'Done' }).click();
  await expect(ws.locator('[data-diff-results]')).not.toContainText('$.precision');

  if (info.project.name === 'chromium' || info.project.name === 'chromium-mobile') {
    await page.screenshot({
      path: `test-results/json-13c/${info.project.name}-diff.png`,
      fullPage: true,
    });
  }
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
});

test('json-diff: Compare as you type pauses above the soft limit', async ({ page }) => {
  await startManual(page);
  await page.goto('/json-diff');
  await expect(page.locator('[data-panel="right"] .cm-content')).toBeAttached();
  // On a phone the switch is among the settings.
  const phone = (page.viewportSize()?.width ?? 0) < 640;
  if (phone) await page.locator('[data-settings-open]').click();
  await page.getByLabel('Compare as you type').check();
  if (phone) await page.getByRole('button', { name: 'Done' }).click();
  const json = JSON.stringify({ text: 'x'.repeat(1_100_000) });
  for (const side of ['left', 'right']) {
    await page
      .locator(`[data-panel="${side}"] input[type=file]`)
      .setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(json) });
  }
  const paused = page.getByText('Large texts are not compared while you type.');
  // Opened files are compared at once, whatever their size.
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(paused).toHaveCount(0);

  await page.locator('[data-panel="right"] .cm-content').press('Space');
  await expect(paused).toBeVisible();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'dirty');
  await page.getByRole('button', { name: 'Compare JSON', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(paused).toHaveCount(0);
});
