import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';

test('remove-duplicate-lines: options, notes, download, 320 px and axe', async ({ page }) => {
  test.setTimeout(40_000);
  await page.goto('/remove-duplicate-lines');
  await expect(page.locator('h1')).toHaveText('Remove Duplicate Lines');
  const ws = page.locator('[data-workspace]');
  const run = async () => {
    await ws.locator('[data-action="process"]').click();
    await expect(ws).toHaveAttribute('data-status', 'success');
    const waiting = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download', exact: true }).first().click();
    const download = await waiting;
    expect(download.suggestedFilename()).toBe('list.clean.txt');
    return readFileSync(await download.path(), 'utf8');
  };
  const violations = async () =>
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations.map((v) => v.id);

  await page.locator('input[type=file]').setInputFiles({
    name: 'list.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('item 10\nitem 2\nitem 10\nItem 2 \n'),
  });
  expect(await run()).toBe('item 10\nitem 2\nItem 2 \n');
  await expect(ws).toContainText('1 line removed, 3 lines left.');
  expect(await violations()).toEqual([]);

  await page.locator('summary', { hasText: 'Options' }).click();
  await page.getByLabel('Ignore upper and lower case').check();
  await page.getByLabel('Trim spaces').check();
  // Desktop shows this choice in the toolbar, phones under Options.
  await page.getByRole('combobox', { name: 'Sort' }).selectOption('asc');
  expect(await run()).toBe('item 2\nitem 10\n');

  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  expect(await violations()).toEqual([]);
});
