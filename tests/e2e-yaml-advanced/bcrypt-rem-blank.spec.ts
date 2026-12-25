import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { enterText } from '../support/editor';

async function narrowAndAccessible(page: Page) {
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
}

test('bcrypt-generator: a hash that fits, a wrong password, cancel', async ({ page }) => {
  await page.goto('/bcrypt-generator');
  const ws = page.locator('[data-workspace]');
  await ws.getByRole('button', { name: 'Make hash' }).click();
  await expect(ws.getByRole('alert')).toContainText('Enter a password.');

  await ws.getByLabel('Password', { exact: true }).fill('tide');
  await ws.getByLabel('Cost').selectOption('4');
  await ws.getByLabel('Prefix').selectOption('2y');
  await ws.getByRole('button', { name: 'Make hash' }).click();
  const hash = ws.locator('output');
  await expect(hash).toHaveText(/^\$2y\$04\$[./A-Za-z0-9]{53}$/);

  await ws.getByLabel('Hash', { exact: true }).fill(await hash.innerText());
  await ws.getByLabel('Password to check').fill('tide');
  await ws.getByRole('button', { name: 'Check password' }).click();
  await expect(ws.getByText('The password matches this hash.')).toBeVisible();
  await ws.getByLabel('Password to check').fill('Tide');
  await expect(ws.getByText('The password matches this hash.')).toHaveCount(0);
  await ws.getByRole('button', { name: 'Check password' }).click();
  await expect(ws.getByText('The password does not match this hash.')).toBeVisible();
  await narrowAndAccessible(page);

  await ws.getByLabel('Cost').selectOption('15');
  await ws.getByRole('button', { name: 'Make hash' }).click();
  await ws.getByRole('button', { name: 'Cancel' }).click();
  await expect(ws).toHaveAttribute('data-status', 'empty');
});

test('px-to-rem: one size, a list, another root', async ({ page }) => {
  await page.goto('/px-to-rem');
  const ws = page.locator('[data-workspace]');
  await expect(ws.locator('[data-result-row="rem"]')).toContainText('1.5rem');
  await ws.getByLabel('Root font size (px)').fill('10');
  await expect(ws.locator('[data-result-row="rem"]')).toContainText('2.4rem');
  await ws.getByRole('button', { name: 'A type scale' }).click();
  await expect(ws.getByRole('row')).toHaveCount(11);
  await narrowAndAccessible(page);
});

test('invisible-character: copy, paste and check', async ({ page, context, browserName }) => {
  if (browserName === 'chromium')
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/invisible-character');
  const ws = page.locator('[data-workspace]');
  const field = ws.getByLabel('Paste here to check what you have');
  if (browserName === 'chromium') {
    await ws.getByLabel('How many').fill('3');
    await ws.getByRole('button', { name: 'Copy Hangul filler' }).click();
    await expect(ws).toContainText('Copied 3 × Hangul filler.');
    // Read instead of pasted: the browser on the CI machine has no clipboard for the keyboard.
    await field.fill(await page.evaluate(() => navigator.clipboard.readText()));
    await expect(ws.locator('[data-blank-report]')).toContainText('3 × Hangul filler (U+3164)');
  }
  await field.fill('\u00a0');
  await expect(ws).toContainText('counts as empty');
  await narrowAndAccessible(page);
});

test('invisible-character-detector: list, codes and clean text', async ({ page }) => {
  await page.goto('/invisible-character-detector');
  const ws = page.locator('[data-workspace]');
  await enterText(page, 'a\u200bb');
  await ws.locator('[data-action="process"]').click();
  await expect(ws).toContainText('Zero width space, U+200B: once.');
  await expect(ws.locator('.cm-content').last()).toHaveText('ab');
  await narrowAndAccessible(page);
});
