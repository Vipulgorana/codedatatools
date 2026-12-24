import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../e2e/fixtures';
import { switchSetting } from '../support/settings';
import { startInTheme } from '../support/theme';

/** Where a tool shows its options: ADR-061. CSV to JSON has six, JSON Formatter one. */

const WIDE = { width: 1440, height: 900 };
const LAPTOP = { width: 1100, height: 800 };
const PHONE = { width: 390, height: 844 };

test('three or more options: a panel right of the editors that can be hidden', async ({
  page,
  hasTouch,
}) => {
  await page.setViewportSize(WIDE);
  await page.goto('/csv-to-json');
  const panel = page.getByRole('group', { name: 'Options' });
  await expect(panel).toBeVisible();
  await expect(panel.getByLabel('Header row')).toBeChecked();
  await expect(panel.getByText('The first row holds the column names.')).toBeVisible();

  const output = page.locator('[data-panel=output]');
  const [left, right] = [await output.boundingBox(), await panel.boundingBox()];
  expect(right?.x).toBeGreaterThanOrEqual((left?.x ?? Infinity) + (left?.width ?? 0) - 1);

  // Every option is in view without scrolling inside the panel. Touch controls are taller.
  const hidden = await panel.evaluate((el) =>
    [...el.querySelectorAll('*')].some(
      (n) => n.scrollHeight > n.clientHeight + 1 && n.clientHeight > 200,
    ),
  );
  if (!hasTouch) expect(hidden).toBe(false);

  await page.getByRole('button', { name: 'Hide settings' }).press('Enter');
  await expect(panel).toBeHidden();
  const show = page.getByRole('button', { name: 'Show settings' });
  await expect(show).toBeFocused();
  await show.press('Enter');
  await expect(panel).toBeVisible();
});

test('a narrow laptop gets the options in a row, with an explanation on demand', async ({
  page,
}) => {
  await page.setViewportSize(LAPTOP);
  await page.goto('/csv-to-json');
  await expect(page.getByLabel('Header row', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hide settings' })).toHaveCount(0);

  const about = page.getByRole('button', { name: 'About Header row' });
  const tip = page.getByRole('tooltip').filter({ hasText: 'The first row holds' });
  await about.focus();
  await expect(tip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
  await expect(about).toBeFocused();
});

test('one or two options stay in a row on a wide screen', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await page.goto('/json-formatter');
  await expect(page.getByLabel('Indentation', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hide settings' })).toHaveCount(0);
});

for (const [name, size] of Object.entries({ WIDE, LAPTOP, PHONE }))
  test(`Reset options restores the defaults and keeps the input (${name})`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/csv-to-json');
    await page.getByRole('button', { name: 'Sample', exact: true }).click();
    const reset = page.getByRole('button', { name: /^Reset options/ });
    const open = page.locator('[data-settings-open]');
    await switchSetting(page, 'Header row', false);

    if (name === 'PHONE') await open.click();
    await expect(reset).not.toHaveAttribute('aria-disabled', 'true');
    await reset.click();
    await expect(page.getByLabel('Header row', { exact: true })).toBeChecked();
    await expect(reset).toHaveAttribute('aria-disabled', 'true');
    if (name === 'PHONE') await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.locator('[data-panel=input] .cm-content')).toContainText('Lovelace');
  });

test('phone: the Settings row says what is set and opens a sheet', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/csv-to-json');
  const open = page.locator('[data-settings-open]');
  await expect(open).toContainText('Header row');
  await open.click();
  const sheet = page.getByRole('dialog', { name: 'Settings' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByLabel('Auto-process on input')).toBeVisible();
  await page.waitForTimeout(400); // axe reads colours, so let the sheet arrive
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await sheet.getByLabel('Header row').uncheck();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(open).toBeFocused();
  await expect(open).not.toContainText('Header row');

  await open.click();
  await page.mouse.click(195, 20); // the dimmed page above the sheet
  await expect(sheet).toBeHidden();
});

for (const colorScheme of ['light', 'dark'] as const)
  test(`the panel has no accessibility problems and fits (${colorScheme})`, async ({ page }) => {
    await startInTheme(page, colorScheme);
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const slug of ['csv-to-json', 'password-generator', 'random-string-generator']) {
      await page.goto(`/${slug}`);
      await expect(page.getByRole('group', { name: 'Options' })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    }
  });
