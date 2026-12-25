import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { startManual } from '../support/settings';

const marks = (page: Page) => page.locator('.cm-mark-a, .cm-mark-b');

test.beforeEach(async ({ page }) => {
  await startManual(page);
  await page.goto('/regex-tester');
  await expect(page.locator('.cm-content')).toContainText('2026'); // the sample is loaded
  // Not by keyboard: Ctrl+A did not select the text in the iPhone project (WebKit).
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await page.locator('.cm-content').click();
  await page.keyboard.insertText('ab12 cd345');
});

test('marks the matches in the text until something changes', async ({ page }) => {
  const pattern = page.getByLabel('Regular expression (JavaScript)');
  await pattern.fill('\\d');
  await page.locator('[data-action="process"]').click();
  await expect(marks(page)).toHaveText(['1', '2', '3', '4', '5']);
  await page.getByRole('button', { name: /show match 3 in the text/ }).click();
  await expect(page.locator('.cm-content')).toBeFocused();

  for (const dark of [false, true]) {
    await page.evaluate((on) => document.documentElement.classList.toggle('dark', on), dark);
    await page.evaluate(async () => {
      window.scrollTo(0, 0);
      await Promise.all(document.getAnimations().map((a) => a.finished)); // colors in transition
    });
    expect(
      (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.nodes.map((n) => n.html)),
    ).toEqual([]);
  }
  await pattern.fill('[a-z]+');
  await expect(marks(page)).toHaveCount(0);

  await pattern.fill('(?=\\d)');
  await page.locator('[data-action="process"]').click();
  await expect(page.locator('.cm-mark-empty')).toHaveCount(5);
});

test('the syntax reference writes into the pattern at the cursor', async ({ page }) => {
  const pattern = page.getByLabel('Regular expression (JavaScript)');
  await pattern.fill('cd');
  await page.getByText('Syntax reference', { exact: true }).click();
  await page.getByRole('button', { name: '\\d A digit' }).click();
  await page.getByRole('button', { name: '+ One or more times' }).click();
  await expect(pattern).toHaveValue('cd\\d+');
  await expect(pattern).toBeFocused();
  await pattern.press('Enter');
  await expect(marks(page)).toHaveText(['cd345']);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});
