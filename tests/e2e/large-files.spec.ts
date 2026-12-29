import { expect, test, type Page } from '@playwright/test';

/** Large files in the text tools (ADR-120). */
const csv = (rows: number) =>
  Buffer.from(
    `id,city\n${Array.from({ length: rows }, (_, i) => `${i},"Trujillo Alto"`).join('\n')}`,
  );
const open = async (page: Page, buffer: Buffer, name = 'cities.csv') => {
  await page
    .locator('[data-workspace] input[type=file]')
    .first()
    .setInputFiles({ name, mimeType: 'text/csv', buffer });
};

test('an opened file of several MB is converted and shown without a notice', async ({ page }) => {
  await page.goto('/csv-to-sql');
  const ws = page.locator('[data-workspace]');
  const file = csv(300_000);
  expect(file.length).toBeGreaterThan(5_000_000); // above the limit for updates while typing
  await expect(ws).toHaveAttribute('data-status', 'empty');
  await open(page, file);
  await expect(ws).toHaveAttribute('data-status', 'success', { timeout: 30_000 });
  await expect(ws.getByText('to update the result')).toHaveCount(0);
  await expect(ws.locator('[data-partial-output]')).toHaveCount(0);
  const output = ws.locator('[data-panel=output]');
  await page.evaluate(() => {
    const tab = document.querySelector<HTMLElement>('#ws-tab-output');
    tab?.click();
  });
  await expect(output.getByText('CREATE TABLE')).toBeVisible();
});

test('typing in a large text waits for the button and says so', async ({ page }) => {
  await page.goto('/csv-to-sql');
  const ws = page.locator('[data-workspace]');
  await expect(ws).toHaveAttribute('data-status', 'empty');
  await open(page, csv(300_000));
  await expect(ws).toHaveAttribute('data-status', 'success', { timeout: 30_000 });
  await page.evaluate(() => document.querySelector<HTMLElement>('#ws-tab-input')?.click());
  await ws.locator('[data-panel=input] .cm-content').click({ position: { x: 40, y: 10 } });
  await page.keyboard.type('x');
  await expect(ws.getByText('Select Convert to SQL to update the result')).toBeVisible();
  await ws.locator('[data-action=process]').click();
  await expect(ws).toHaveAttribute('data-status', 'success', { timeout: 30_000 });
  await expect(ws.getByText('to update the result')).toHaveCount(0);
});

test('a file above the limit is refused with both sizes, and the message stays', async ({
  page,
}) => {
  await page.goto('/yaml-formatter');
  const ws = page.locator('[data-workspace]');
  await expect(ws).toHaveAttribute('data-status', 'empty');
  await open(page, Buffer.alloc(12_340_000, 97), 'big.yaml');
  const message = ws.locator('[data-notice=error]');
  await expect(message).toHaveText('This file is 12.3 MB. This tool takes files up to 10 MB.');
  await page.waitForTimeout(6500); // other notices go after 6 s
  await expect(message).toBeVisible();
});

test('CSV Viewer names a large file instead of putting it in the text box', async ({ page }) => {
  await page.goto('/csv-viewer');
  const ws = page.locator('[data-workspace]');
  await open(page, csv(100_000));
  await expect(ws.locator('[data-opened-file]')).toContainText('cities.csv');
  await expect(ws.locator('textarea')).toHaveCount(0);
  await expect(ws.getByText('100,000', { exact: false }).first()).toBeVisible();
  await ws.getByRole('button', { name: 'Close file' }).click();
  await expect(ws.locator('textarea')).toHaveValue('');
});
