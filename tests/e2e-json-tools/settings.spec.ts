import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../e2e/fixtures';
import { switchSetting } from '../support/settings';
import { startInTheme } from '../support/theme';

/** Where a tool shows its options: ADR-111. CSV to JSON has six, JSON Formatter two. */

const WIDE = { width: 1440, height: 900 };
const LAPTOP = { width: 1100, height: 800 };
const PHONE = { width: 390, height: 844 };

test('the options sit in one row above the editors', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await page.goto('/csv-to-json');
  const options = page.getByRole('group', { name: 'Options' });
  await expect(options.getByLabel('Header row', { exact: true })).toBeChecked();

  const [bar, editors] = [
    await options.boundingBox(),
    await page.locator('[data-panels]').boundingBox(),
  ];
  expect((bar?.y ?? 0) + (bar?.height ?? 0)).toBeLessThanOrEqual((editors?.y ?? 0) + 1);
});

test('a narrow laptop gets the options in a row, with an explanation on demand', async ({
  page,
}) => {
  await page.setViewportSize(LAPTOP);
  await page.goto('/csv-to-json');
  await expect(page.getByLabel('Header row', { exact: true })).toBeVisible();

  const about = page.getByRole('button', { name: 'About Header row' });
  const tip = page.getByRole('tooltip').filter({ hasText: 'The first row holds' });
  await about.focus();
  await expect(tip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
  await expect(about).toBeFocused();
});

test('JSON Formatter shows its indentation choices side by side', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await page.goto('/json-formatter');
  await expect(page.getByRole('radio', { name: '2 spaces' })).toBeChecked();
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
    await reset.click();
    await expect(page.getByLabel('Header row', { exact: true })).toBeChecked();
    // With nothing left to reset, the button goes away. The phone's sheet keeps it, switched off.
    if (name === 'PHONE') await expect(reset).toHaveAttribute('aria-disabled', 'true');
    else await expect(reset).toHaveCount(0);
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
  await expect(sheet.getByLabel('Update as you type')).toBeVisible();
  await page.waitForTimeout(400); // axe reads colours, so let the sheet arrive
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await sheet.getByLabel('Header row', { exact: true }).uncheck();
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
