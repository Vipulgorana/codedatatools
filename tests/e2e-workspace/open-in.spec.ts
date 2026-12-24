import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const input = (page: Page) => page.locator('[data-panel="input"] .cm-content');
const output = (page: Page) => page.locator('[data-panel="output"]');
const status = (page: Page) => page.locator('[data-workspace]').first();

async function start(page: Page, path: string, text: string): Promise<void> {
  await page.goto(path);
  await page
    .locator('[data-panel="input"] input[type=file]')
    .setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
  await page.locator('[data-action="process"]').click();
  await expect(status(page)).toHaveAttribute('data-status', 'success');
}

async function openIn(page: Page, name: string): Promise<void> {
  await output(page).locator('summary', { hasText: 'Open in' }).click();
  await output(page).getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
}

test('a result moves on through three tools without a page load, and back again', async ({
  page,
}) => {
  await start(page, '/json-formatter', '[{"canary":"kept"}]');
  await page.evaluate(() => Object.assign(window, { samePage: true }));
  const sent: string[] = [];
  page.on('request', (r) => sent.push(r.url() + (r.postData() ?? '')));

  await openIn(page, 'JSON to CSV');
  await expect(status(page)).toHaveAttribute('data-status', 'success');
  await expect(page).toHaveURL(/\/json-to-csv$/);
  await expect(page).toHaveTitle(/JSON to CSV/i);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/json-to-csv$/);
  await expect(page.locator('link[rel=canonical]')).toHaveCount(1);
  await expect(page.locator('[data-action="process"]')).toBeFocused();
  await openIn(page, 'CSV to JSON');
  await openIn(page, 'JSON Viewer');
  await expect(page.getByRole('tree')).toContainText('1 key');

  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'CSV to JSON' })).toBeVisible();
  await page.goBack();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'JSON Formatter' })).toBeVisible();
  await expect(input(page)).toContainText('[{"canary":"kept"}]');
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1, name: 'JSON to CSV' })).toBeVisible();

  expect(await page.evaluate(() => (window as { samePage?: boolean }).samePage)).toBe(true);
  expect(sent.filter((r) => /canary|kept/.test(r))).toEqual([]);
  const kept = await page.evaluate(() => ({
    storage: JSON.stringify({ ...localStorage, ...sessionStorage }),
    history: JSON.stringify(history.state),
    recent: localStorage.getItem('cdt:recent'),
  }));
  expect(kept.storage).not.toMatch(/canary|kept/);
  expect(kept.history).toBe('{"cdtStep":1}');
  expect(kept.recent).toContain('json-viewer');
});

test('JSON Diff gets the result on the left and waits for the right side', async ({ page }) => {
  await start(page, '/json-formatter', '{"a":1}');
  await openIn(page, 'JSON Diff');
  await expect(page.getByText('The result of JSON Formatter is on the left')).toBeVisible();
  await expect(page.locator('[data-panel="left"] .cm-content')).toContainText('"a": 1');
  await expect(page.locator('[data-panel="right"] .cm-content')).toBeFocused();
  await page.keyboard.insertText('{"a":2}');
  await page.locator('[data-action="process"]').click();
  await expect(status(page)).toHaveAttribute('data-status', 'success');
  await page.evaluate(() => window.scrollTo(0, 0));
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
});

test('the shared page parts work after the change', async ({ page }) => {
  await start(page, '/case-converter', 'one two two');
  await openIn(page, 'Word Counter');
  await expect(status(page)).toHaveAttribute('data-status', 'success');
  const favorite = page.locator('main [data-favorite-toggle="word-counter"]').first();
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  // A link to a heading does not count as another tool.
  await page.evaluate(() => (location.hash = 'main'));
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Word Counter' })).toBeVisible();
});

test('a tool that cannot be loaded leaves everything as it was', async ({ page, context }) => {
  await start(page, '/json-formatter', '{"a":1}');
  await context.setOffline(true);
  await output(page).locator('summary', { hasText: 'Open in' }).click();
  await output(page).getByRole('button', { name: 'JSON Viewer', exact: true }).click();
  await expect(page.getByText(/JSON Viewer could not be opened/)).toBeVisible();
  await expect(output(page).locator('.cm-content')).toContainText('"a": 1');
  await expect(page).toHaveURL(/\/json-formatter$/);
});
