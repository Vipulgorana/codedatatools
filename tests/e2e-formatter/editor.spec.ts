import AxeBuilder from '@axe-core/playwright';
import { chooseSetting } from '../support/settings';
import { expect, test, type Page } from '@playwright/test';

const input = (page: Page) => page.locator('[data-panel="input"]');
const output = (page: Page) => page.locator('[data-panel="output"]');

async function format(page: Page, text: string): Promise<void> {
  await input(page)
    .locator('input[type=file]')
    .setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await page.locator('[data-action="process"]').click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/json-formatter');
  await expect(input(page).locator('.cm-content')).toBeAttached();
});

test('find reaches lines that are not drawn, and never opens the browser search', async ({
  page,
}) => {
  await format(
    page,
    JSON.stringify(Array.from({ length: 2_000 }, (_, i) => ({ name: `user ${i}` }))),
  );
  await expect(output(page).locator('.cm-content')).not.toContainText('user 1999');
  await output(page).locator('summary', { hasText: 'More' }).click();
  await output(page).getByRole('button', { name: 'Find', exact: true }).click();
  const field = output(page).getByRole('textbox', { name: 'Find' });
  await expect(field).toBeFocused();
  await field.fill('USER 1999');
  await expect(output(page).getByText('1 found')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(output(page).getByText('1 of 1')).toBeVisible();
  await expect(output(page).locator('.cm-searchMatch-selected')).toBeInViewport();
  for (const dark of [false, true]) {
    await page.evaluate((on) => document.documentElement.classList.toggle('dark', on), dark);
    // Buttons fade between themes; measure the colors once they have arrived.
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
    const axe = await new AxeBuilder({ page }).include('[data-panel="output"]').analyze();
    expect(axe.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
  }

  await output(page).getByRole('button', { name: 'Match case' }).click();
  await expect(output(page).getByText('No matches')).toBeVisible();
  await expect(output(page).getByRole('button', { name: 'Replace' })).toHaveCount(0);
  await field.press('Escape');
  await expect(field).toHaveCount(0);
  await expect(output(page).locator('.cm-content')).toBeFocused();
});

test('replaces text in the input, as one step to undo', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Undo by keyboard');
  await input(page).locator('.cm-content').click();
  await page.keyboard.type('a.b a.b axb');
  await page.keyboard.press('ControlOrMeta+f');
  await input(page).getByRole('textbox', { name: 'Find' }).fill('a.b'); // plain text, no pattern
  await input(page).getByRole('textbox', { name: 'Replace with' }).fill('c');
  await input(page).getByRole('button', { name: 'Replace all' }).click();
  await expect(input(page).locator('.cm-content')).toHaveText('c c axb');
  await page.keyboard.press('Escape');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(input(page).locator('.cm-content')).toHaveText('a.b a.b axb');
});

test('folds a section and opens it again', async ({ page }) => {
  await format(page, '{"a":[1,2],"b":3}');
  const text = output(page).locator('.cm-content');
  // The first cell only measures the column, the second belongs to line 1.
  await output(page).locator('.cm-foldGutter .cm-gutterElement:has(span)').nth(2).click();
  await expect(text).toContainText('"a": […]');
  await output(page).locator('.cm-foldPlaceholder').click();
  await expect(text).toContainText('1,');
});

test('settings are kept for the next visit, and reset removes them', async ({ page, isMobile }) => {
  // Side by side on a wide screen, a dropdown in the phone's sheet.
  const chosen = (value: string) =>
    isMobile
      ? expect(page.getByLabel('Indentation')).toHaveValue(value)
      : expect(page.getByRole('radio', { name: `${value} spaces` })).toBeChecked();
  const open = async () => {
    if (isMobile) await page.locator('[data-settings-open]').click();
  };
  await chooseSetting(page, 'Indentation', '4');
  await open();
  await page.reload();
  await open();
  await chosen('4');
  expect(await page.evaluate(() => localStorage.getItem('cdt:opts:json-formatter'))).toBe(
    '{"indent":"4"}',
  );
  if (isMobile) await page.getByRole('button', { name: 'Done' }).click();
  await format(page, '{"a":1}');
  if (isMobile) await page.getByRole('tab').nth(1).click();
  await expect(output(page).locator('.cm-content')).toContainText('    "a": 1');

  await open();
  await page.getByRole('button', { name: /^Reset options/ }).click();
  await chosen('2');
  expect(await page.evaluate(() => localStorage.getItem('cdt:opts:json-formatter'))).toBeNull();
});

test('JSON Lines are formatted record by record', async ({ page }) => {
  await format(page, '{"a":1}\n{"a":2}');
  await expect(page.getByText(/Read as JSON Lines: 2 records/)).toBeVisible();
});
