import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../e2e/fixtures';

test('builds a cron schedule, follows typed expressions and stays accessible', async ({ page }) => {
  await page.goto('/cron-expression-parser');
  const expression = page.getByLabel('5-field POSIX cron expression');
  const builder = page.locator('[data-cron-builder]');
  const day = (name: string) => builder.getByRole('checkbox', { name });
  const runs = page.locator('[data-panel="output"] ol li');
  await expect(expression).toHaveValue('*/15 9-17 * * 1-5');
  await expect(builder.getByLabel('Every', { exact: true })).toHaveValue('15');
  await expect(day('Sun')).not.toBeChecked();

  // Form to expression
  await builder.getByLabel('Repeat').selectOption('day');
  await builder.getByLabel('Hour', { exact: true }).selectOption('6');
  await builder.getByLabel('Minute', { exact: true }).selectOption('45');
  await expect(expression).toHaveValue('45 6 * * 1-5');
  await expect(runs.first()).toContainText('06:45');
  for (const name of ['Mon', 'Tue', 'Wed', 'Thu']) await day(name).uncheck();
  await expect(expression).toHaveValue('45 6 * * 5');
  await expect(day('Fri')).toBeDisabled();

  // The last hour cannot fall before the first
  await builder.getByLabel('Repeat').selectOption('hours');
  await builder.getByLabel('Last hour (included)').selectOption('12');
  await builder.getByLabel('First hour').selectOption('20');
  await expect(expression).toHaveValue('45 20 * * 5');
  await expect(builder.getByLabel('Repeat')).toHaveValue('hours');

  // Expression to form, and one that the form cannot show
  await expression.fill('0 9 31 * *');
  await expect(builder.getByLabel('Day of the month')).toHaveValue('31');
  await expect(builder).toContainText('Months without a day 31 are skipped.');
  await expression.fill('0 8,20 * * *');
  await expect(builder).toContainText('a form the builder does not cover');
  await expect(builder.getByLabel('Common schedules')).toHaveValue('0 8,20 * * *');

  await builder.getByLabel('Common schedules').selectOption({ label: 'Every Monday at 09:00' });
  await expect(expression).toHaveValue('0 9 * * 1');
  await expect(day('Mon')).toBeChecked();

  // Nothing about the schedule is stored or put in the address
  expect(new URL(page.url()).search).toBe('');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('0 9 * * 1');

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
});

test('reads Quartz and finds a time zone by typing', async ({ page }) => {
  await page.goto('/cron-expression-parser');
  await expect(page.locator('[data-cron-builder]')).toBeVisible();
  const workspace = page.locator('[data-workspace]');
  const runs = page.locator('[data-panel="output"] ol li');

  // The schedule stays the same when the syntax changes, in both directions
  await page.getByLabel('Syntax').selectOption('quartz');
  const quartz = page.getByLabel('Quartz expression with 6 or 7 fields');
  await expect(quartz).toHaveValue('0 */15 9-17 ? * MON-FRI');
  await expect(page.locator('[data-cron-builder]')).toHaveCount(0);
  await expect(runs.first()).toContainText(':00');
  await page.getByLabel('Syntax').selectOption('standard');
  await expect(page.getByLabel('5-field POSIX cron expression')).toHaveValue('*/15 9-17 * * 1-5');

  await page.getByLabel('Syntax').selectOption('quartz');
  await quartz.fill('0 15 10 ? * 6L');
  await expect(workspace).toContainText('on the last Friday of the month');
  await quartz.fill('0 15 10 * * *');
  await expect(page.getByRole('alert')).toContainText('needs ?');
  await quartz.fill('0 15 10 L * ?');

  const zone = page.getByRole('combobox', { name: 'Timezone' });
  const list = page.getByRole('listbox', { name: 'Timezone' });
  await zone.click();
  await expect(list.getByRole('option', { selected: true })).toHaveText('UTC');
  await zone.fill('no such place');
  await expect(list).toContainText('No time zone with this name');
  await zone.press('Escape');
  await expect(list).toBeHidden();
  await expect(zone).toHaveValue('UTC');
  await zone.fill('calcutta');
  const axe = await new AxeBuilder({ page })
    .include('[data-workspace]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await list.getByRole('option', { name: 'Asia/Kolkata' }).click();
  await expect(zone).toHaveValue('Asia/Kolkata');
  await expect(runs.first()).toContainText('+5:30');
});
