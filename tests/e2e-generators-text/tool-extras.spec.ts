import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';

const output = (page: Page) => page.locator('[data-panel="output"]');

async function run(page: Page, text: string) {
  await page.locator('[data-panel="input"] .cm-content').click();
  await page.keyboard.insertText(text);
  await page.locator('[data-action="process"]').click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
}

/** Settings are beside the editors, or in a sheet on a phone. */
async function withSettings(page: Page, isMobile: boolean, change: () => Promise<void>) {
  if (isMobile) await page.getByRole('button', { name: 'Change' }).click();
  await change();
  if (isMobile) await page.getByRole('button', { name: 'Done' }).click();
}

async function expectAccessible(page: Page) {
  // A control half under the sticky header counts as too small to tap.
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200); // the editor scrolls once more after it is drawn
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  }).toPass();
  const { violations } = await new AxeBuilder({ page })
    .include('[data-workspace]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
}

test('URL Decoder lists the parts of an address', async ({ page }) => {
  await page.goto('/url-decoder');
  await run(page, 'caf%C3%A9');
  await expect(page.getByRole('button', { name: 'Parts', exact: true })).toHaveCount(0);
  await page.goto('/url-decoder');
  await run(page, 'https://shop.example/a%20b?q=x%26y&next=https%3A%2F%2Fx.io');
  await expect(output(page)).toContainText('q=x&y');
  await page.getByRole('button', { name: 'Parts', exact: true }).click();
  await expect(page.locator('[data-part="q"]')).toContainText('x&y');
  await expect(page.locator('[data-part="next"]')).toContainText('https://x.io');
  await expect(page.locator('[data-part="Path"]')).toContainText('/a b');
  await expectAccessible(page);
});

test('Hash Generator gives all hashes and an HMAC, and does not store the key', async ({
  page,
  isMobile,
}) => {
  await page.goto('/hash-generator');
  await withSettings(page, isMobile, async () => {
    await page.getByLabel('Algorithm').selectOption('all');
    await page.getByLabel('Secret key (HMAC)', { exact: true }).fill('my-secret-key');
  });
  await run(page, 'abc');
  await expect(page.locator('[data-part="HMAC-SHA-256"]')).toContainText(/[0-9a-f]{64}/);
  await expect(page.locator('[data-part="HMAC-MD5"]')).toBeVisible();
  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  expect(stored).toContain('cdt:opts:hash-generator');
  expect(stored).not.toContain('my-secret-key');
  expect(page.url()).not.toContain('my-secret-key');
  await expectAccessible(page);
});

test('Word Counter lists the most used words', async ({ page }) => {
  await page.goto('/word-counter');
  await run(page, 'The fox and the dog. The fox!');
  const rows = page.locator('[data-top-words] tbody tr');
  await expect(rows.first()).toContainText('fox');
  await expect(rows).toHaveCount(2);
  await page.getByLabel('Leave out common English words').uncheck();
  await expect(rows.first()).toContainText('the');
  await expectAccessible(page);
});

test('UUID Generator reads a UUID', async ({ page }) => {
  await page.goto('/uuid-generator');
  const reader = page.locator('[data-uuid-reader]');
  await reader.getByLabel('UUID to read').fill('not a uuid');
  await expect(reader).toContainText('This is not a UUID.');
  await reader.getByLabel('UUID to read').fill('017F22E2-79B0-7CC3-98C4-DC0C0C07398F');
  await expect(reader.locator('[data-part="Created (UTC)"]')).toContainText('2022-02-22T19:22:22');
  const { violations } = await new AxeBuilder({ page }).include('[data-uuid-reader]').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test('Password Generator makes passphrases', async ({ page, isMobile }) => {
  await page.goto('/password-generator');
  await withSettings(page, isMobile, async () => {
    await expect(page.getByLabel('Length')).toBeVisible();
    await page.getByLabel('Made of').selectOption('words');
    await expect(page.getByLabel('Length')).toHaveCount(0);
    await page.getByLabel('Between words').selectOption('.');
  });
  await expect(output(page).locator('li code').first()).toHaveText(/^[a-z-]+(\.[a-z-]+){5}$/);
  await expect(page.locator('[data-generate-metric="Strength"]')).toContainText('77.5 bits');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('words');
  await expectAccessible(page);
});

test('Case Converter keeps small words lowercase', async ({ page, isMobile }) => {
  await page.goto('/case-converter');
  await withSettings(page, isMobile, async () => {
    await page.getByRole('combobox', { name: 'Case style' }).selectOption('title');
    await page.getByRole('checkbox', { name: 'Small words lowercase' }).check();
  });
  await run(page, 'the lord of the rings');
  await expect(output(page)).toContainText('The Lord of the Rings');
});
