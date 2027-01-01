/** Help for a first visit (ADR-127): everyday words, the fix beside an error, next steps. */
import { expect, test, type Page } from '@playwright/test';

const input = (page: Page) => page.getByRole('textbox', { name: 'Input JSON' });
async function write(page: Page, text: string): Promise<void> {
  await input(page).click();
  await page.keyboard.insertText(text);
}

test('the search offers common jobs, understands them, and offers groups when nothing fits', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await page.locator('[data-hero-search]').click();
  const dialog = page.getByRole('dialog', { name: 'Search tools' });
  const options = dialog.getByRole('option');
  await expect(dialog.getByText('Common jobs')).toBeVisible();
  await expect(options).toHaveCount(isMobile ? 6 : 7);
  const box = page.getByRole('combobox', { name: 'Search tools' });
  await box.fill('fix broken json');
  await expect(options.first()).toContainText('JSON Repair');
  await box.fill('translate my letter');
  await expect(dialog.getByText('We have no tool for')).toBeVisible();
  await expect(dialog.getByRole('option', { name: 'All tools' })).toHaveAttribute('href', '/tools');
});

test('“Repair it” takes a broken text to JSON Repair, and Back brings it again', async ({
  page,
}) => {
  await page.goto('/json-formatter');
  await write(page, "{'a': 1,}");
  await page.getByRole('button', { name: 'Repair it' }).click();
  await expect(page).toHaveURL(/\/json-repair$/);
  // On a phone the repaired result is in front, so the input is there but out of view.
  const broken = page.getByRole('textbox', { name: 'Broken JSON', includeHidden: true });
  await expect(broken).toHaveText("{'a': 1,}");
  await page.goBack();
  await expect(input(page)).toHaveText("{'a': 1,}");
});

test('CSV in a JSON tool is named, with the tool that takes it', async ({ page }) => {
  await page.goto('/json-formatter');
  await write(page, 'name,city\nAna,Pune\nRavi,Delhi');
  await expect(page.getByRole('alert')).toContainText('This looks like CSV, not JSON');
  await expect(page.getByRole('button', { name: 'Repair it' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Turn it into JSON' }).click();
  await expect(page).toHaveURL(/\/csv-to-json$/);
  const csv = page.getByRole('textbox', { name: 'Input CSV', includeHidden: true });
  await expect(csv).toContainText('Ravi,Delhi');
});

test('a result shows the next tools', async ({ page }) => {
  await page.goto('/json-formatter');
  await write(page, '{"id":1}');
  const next = page.getByRole('group', { name: 'Use this result' });
  await next.getByRole('button', { name: 'Minify' }).click();
  await expect(page).toHaveURL(/\/json-minifier$/);
});

test('JSON Diff on a phone shows one text at a time', async ({ page, isMobile }) => {
  await page.goto('/json-diff');
  const tabs = page.getByRole('group', { name: 'Text shown' });
  if (!isMobile) {
    await expect(page.locator('[data-panel="right"]')).toBeVisible();
    await expect(tabs).toHaveCount(0);
    return;
  }
  await expect(page.locator('[data-panel="right"]')).toBeHidden();
  await page
    .locator('[data-panel="left"] input[type=file]')
    .setInputFiles({
      name: 'a.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"a":1}'),
    });
  await expect(page.getByText('Now add the changed version.')).toBeVisible();
  await expect(page.locator('[data-panel="left"]')).toBeHidden();
  await page
    .locator('[data-panel="right"] input[type=file]')
    .setInputFiles({
      name: 'b.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"a":2}'),
    });
  await tabs.getByRole('button', { name: /Original/ }).click();
  await expect(page.locator('[data-panel="left"]')).toBeVisible();
  await page.getByRole('button', { name: 'Compare JSON', exact: true }).click();
  await expect(page.getByText('1 difference', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Swap sides' })).toBeHidden();
});
