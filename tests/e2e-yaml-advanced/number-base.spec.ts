import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../e2e/fixtures';

test('number-base-converter: exact values, options, errors, download, 320 px and axe', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto('/number-base-converter');
  await expect(page.locator('h1')).toHaveText('Number Base Converter');
  const ws = page.locator('[data-workspace]');
  const row = (id: string) => ws.locator(`[data-result-row="${id}"] dd > span`);
  const number = ws.getByLabel('Number', { exact: true });

  await expect(row('base16')).toHaveText('FF');
  await number.fill('0xFFFFFFFFFFFFFFFF');
  await expect(row('base10')).toHaveText('18446744073709551615');
  await expect(row('base2')).toHaveText('1'.repeat(64));
  await expect(row('base36')).toHaveText('3W5E11264SGSF');

  await ws.getByLabel('Fixed width').selectOption('64');
  await expect(row('bitsSigned')).toHaveText('-1');
  await ws.getByLabel('Digit groups').selectOption('on');
  await expect(row('base16')).toHaveText('FFFF FFFF FFFF FFFF');
  await ws.getByLabel('Also show').selectOption('3');
  await expect(row('base3')).toBeVisible();
  await expect(row('base36')).toHaveCount(0);

  const waiting = page.waitForEvent('download');
  await ws.getByRole('button', { name: 'Download JSON' }).click();
  const file = await (await waiting).path();
  expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject({
    inputBase: 16,
    values: { Hexadecimal: 'FFFF FFFF FFFF FFFF', '64-bit signed': '-1' },
  });

  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  // From the top: halfway, the sticky header covers a link, which axe counts as a small target.
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await ws.getByLabel('Input base').selectOption('2');
  await number.fill('1012');
  await expect(ws.getByRole('alert')).toContainText('"2" at position 4');
  await expect(ws.getByRole('button', { name: 'Copy all' })).toBeDisabled();
  await ws.getByRole('button', { name: 'Reset' }).click();
  await expect(row('base10')).toHaveText('255');
});
