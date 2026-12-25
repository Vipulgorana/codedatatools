import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { enterText } from '../support/editor';

const workspace = (page: Page) => page.locator('[data-workspace]');

async function accessible(page: Page) {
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

for (const [id, input, expected] of [
  ['csv-to-sql', 'id,zip\n1,02139', "(1, '02139')"],
  ['csv-to-markdown', 'a,b\n1,2', '|   1 |   2 |'],
  ['html-to-markdown', '<h2>Hi</h2>', '## Hi'],
  ['json-to-excel', '[{"id":"00712"}]', '00712'],
  ['morse-code-translator', 'SOS', '... --- ...'],
] as const)
  test(`${id}: converts`, async ({ page }) => {
    await page.goto(`/${id}`);
    await enterText(page, input);
    await workspace(page).locator('[data-action="process"]').click();
    await expect(workspace(page)).toContainText(expected);
    await accessible(page);
  });

for (const [id, field, input, expected] of [
  ['roman-numeral-converter', 'Number or Roman numeral', '2024', 'MMXXIV'],
  ['data-size-converter', 'Size', '2', '2,000,000,000,000 B'],
  ['color-contrast-checker', 'Text color', '#000000', '21:1'],
] as const)
  test(`${id}: converts while typing`, async ({ page }) => {
    await page.goto(`/${id}`);
    await workspace(page).getByRole('textbox', { name: field, exact: true }).fill(input);
    await expect(workspace(page)).toContainText(expected);
    await accessible(page);
  });

for (const [id, query, row] of [
  ['ascii-table', '0x41', '65'],
  ['http-status-codes', 'bad gateway', '502'],
] as const)
  test(`${id}: searches`, async ({ page }) => {
    await page.goto(`/${id}`);
    await workspace(page).getByRole('searchbox').fill(query);
    await expect(workspace(page).locator(`[data-row="${row}"]`)).toBeVisible();
    await accessible(page);
  });

test('discord-timestamp: a date in a zone', async ({ page }) => {
  await page.goto('/discord-timestamp');
  await workspace(page).getByLabel('Date and time', { exact: true }).fill('2026-01-16T20:00');
  await expect(workspace(page).locator('[data-style="F"]')).toContainText(/<t:\d{10}:F>/);
  await accessible(page);
});

test('css-gradient-generator: add a color and keep the middle colorful', async ({ page }) => {
  await page.goto('/css-gradient-generator');
  await workspace(page).getByRole('button', { name: 'Add color' }).click();
  await expect(workspace(page).locator('[data-stop]')).toHaveCount(3);
  await workspace(page).getByLabel('Keep the middle colorful').check();
  await expect(workspace(page).locator('[data-css]')).toContainText('in oklch');
  await accessible(page);
});

for (const [id, expected] of [
  ['random-number-generator', 'Number'],
  ['age-calculator', 'Born on a'],
  ['date-calculator', 'Days between'],
  ['aspect-ratio-calculator', '16:9'],
  ['hex-calculator', '0x104'],
  ['time-zone-converter', 'UTC'],
] as const)
  test(`${id}: shows a result on load`, async ({ page }) => {
    await page.goto(`/${id}`);
    await expect(workspace(page)).toContainText(expected);
    await accessible(page);
  });

for (const [id, expected] of [
  ['fancy-text-generator', 'Bold italic'],
  ['text-repeater', 'Repeated text'],
  ['caesar-cipher', 'Uryyb, Jbeyq!'],
  ['color-palette-generator', 'Triadic'],
  ['keyboard-tester', 'Keys tested'],
  ['password-strength-checker', 'Password'],
] as const)
  test(`${id}: shows its workspace`, async ({ page }) => {
    await page.goto(`/${id}`);
    await expect(workspace(page)).toContainText(expected);
    await accessible(page);
  });

test('keyboard-tester: marks a pressed key', async ({ page }) => {
  await page.goto('/keyboard-tester');
  await workspace(page).getByRole('application').focus();
  await page.keyboard.press('a');
  await expect(workspace(page).locator('[data-key="KeyA"]')).toHaveAttribute(
    'data-state',
    'tested',
  );
});

test('qr-code-scanner: reads a picture', async ({ page }) => {
  await page.goto('/qr-code-scanner');
  await workspace(page).locator('input[type="file"]').setInputFiles('tests/fixtures/qr-code.png');
  await expect(workspace(page).locator('[data-result-row="host"]')).toContainText('example.org');
  await accessible(page);
});

test('csv-viewer: sorts and filters', async ({ page }) => {
  await page.goto('/csv-viewer');
  await workspace(page).getByRole('button', { name: 'total' }).click();
  await expect(workspace(page).locator('tbody tr').first()).toContainText('Grace');
  await workspace(page).getByLabel('Filter rows').fill('london');
  await expect(workspace(page).locator('tbody tr')).toHaveCount(1);
  await accessible(page);
});

for (const [id, button, file] of [
  ['barcode-generator', 'Download SVG', 'barcode.svg'],
  ['barcode-generator', 'Download PNG', 'barcode.png'],
  ['base64-to-pdf', 'Download PDF', 'document.pdf'],
  ['text-to-pdf', 'Download PDF', 'text.pdf'],
] as const)
  test(`${id}: ${button}`, async ({ page }) => {
    await page.goto(`/${id}`);
    if (id === 'base64-to-pdf')
      await workspace(page).getByLabel('Base64 text').fill('JVBERi0xLjcKJSVFT0Y=');
    if (id === 'text-to-pdf') await workspace(page).getByLabel('Your text').fill('Hello');
    const download = page.waitForEvent('download');
    await workspace(page).getByRole('button', { name: button }).click();
    expect((await download).suggestedFilename()).toBe(file);
    await accessible(page);
  });

test('markdown-to-pdf: prints only the preview', async ({ page }) => {
  await page.goto('/markdown-to-pdf');
  await expect(workspace(page).locator('[data-print-area]')).toContainText('Meeting notes');
  await accessible(page);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-print-area]')).toBeVisible();
  await expect(page.locator('header').first()).toBeHidden();
  await expect(workspace(page).locator('textarea')).toBeHidden();
});
