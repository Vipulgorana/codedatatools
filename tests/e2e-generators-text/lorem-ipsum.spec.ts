import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../e2e/fixtures';
import { chooseSetting, fillSetting, switchSetting } from '../support/settings';

test('lorem-ipsum-generator: units, tags, start, limits, download, 320 px and axe', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto('/lorem-ipsum-generator');
  await expect(page.locator('h1')).toHaveText('Lorem Ipsum Generator');
  const ws = page.locator('[data-workspace]');
  const items = ws.locator('[data-panel="output"] li p');
  await expect(items).toHaveCount(3);
  await expect(items.first()).toHaveText(/^Lorem ipsum dolor,? sit,? amet/);

  const before = await items.last().innerText();
  await ws.getByRole('button', { name: 'New text', exact: true }).click();
  await expect(items.last()).not.toHaveText(before);

  await chooseSetting(page, 'Count by', 'words');
  await fillSetting(page, 'Amount', '250');
  await expect(items).toHaveCount(1);
  await expect(ws.locator('[data-generate-metric="Words"]')).toContainText('250');

  await chooseSetting(page, 'Count by', 'paragraphs');
  await expect(ws.getByRole('alert')).toContainText('from 1 to 100 for paragraphs');
  await fillSetting(page, 'Amount', '2');
  await switchSetting(page, 'HTML tags');
  await expect(items).toHaveText([/^<p>Lorem.*\.<\/p>$/, /^<p>[A-Z].*\.<\/p>$/]);

  const waiting = page.waitForEvent('download');
  await ws.getByRole('button', { name: 'Download', exact: true }).click();
  const text = readFileSync(await (await waiting).path(), 'utf8');
  expect(text).toMatch(/^<p>Lorem[^\n]*<\/p>\n\n<p>[^\n]*<\/p>\n$/);

  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});
