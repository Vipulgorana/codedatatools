import { expect, test } from './fixtures';
import { PUBLISHED_COUNT } from '../support/catalogue';

/** Production build: palette searches the real published index (the draft is excluded). */
test.describe('command palette — production catalogue', () => {
  test('index is fetched only on open; lists published tool; Esc restores focus', async ({
    page,
  }) => {
    const fetched: string[] = [];
    page.on('request', (r) => {
      if (r.url().endsWith('/search-index.json')) fetched.push(r.url());
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/tools');
    expect(fetched).toHaveLength(0);
    const trigger = page.locator('header a[data-search-open]').first();
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Search tools' });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Search tools' })).toBeFocused();
    await expect(dialog.locator('[data-palette-message]')).toBeVisible();
    await page.getByRole('combobox', { name: 'Search tools' }).fill('json');
    await expect(dialog.locator('[role="option"]').first()).toContainText('JSON');
    await expect(dialog.locator('[data-option-tool="json-minifier"]')).toBeVisible();
    expect(fetched).toHaveLength(1);
    await page.keyboard.press('Escape'); // first Escape clears the active query
    await page.keyboard.press('Escape'); // second Escape closes the dialog and restores focus
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('Ctrl+K opens, matches json-minifier and hides unmatched/draft queries', async ({
    page,
  }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: 'Search tools' })).toBeVisible();
    await page.keyboard.type('compress json');
    await expect(page.locator('#cdt-search [role="option"]').first()).toContainText(
      'JSON Minifier',
    );
    await page.locator('#cdt-search input[type="search"]').fill('html minifier');
    await expect(page.locator('[data-palette-message]')).toContainText('No tools match');
  });

  test('a misspelled name lists the closest matches', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Search tools' });
    await page.getByRole('combobox', { name: 'Search tools' }).fill('jason formater');
    await expect(dialog.getByText('Closest matches')).toBeVisible();
    await expect(dialog.locator('[role="option"]').first()).toContainText('JSON Formatter');
  });

  test('without JavaScript the search entry links to the directory', async ({ browser }) => {
    const ctx = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 1280, height: 800 },
    });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.locator('[data-hero-search]').click();
    await expect(page).toHaveURL(/\/tools$/);
    await ctx.close();
  });

  test('search index contains only published tools and never draft tools', async ({ request }) => {
    const res = await request.get('/search-index.json');
    expect(res.status()).toBe(200);
    expect(res.headers()['x-robots-tag']).toContain('noindex');
    const data = await res.json();
    expect(data.v).toBe(1);
    expect(data.tools).toHaveLength(PUBLISHED_COUNT);
    expect(data.tools.every((t: { draft?: boolean }) => t.draft === undefined)).toBe(true);
    expect(data.categories.map((c: { id: string }) => c.id)).toEqual([
      'json-tools',
      'csv-tools',
      'chart-tools',
      'xml-tools',
      'sql-tools',
      'encoding-tools',
      'html-tools',
      'css-tools',
      'image-tools',
      'pdf-tools',
      'video-tools',
      'generator-tools',
      'text-tools',
      'yaml-tools',
      'developer-tools',
    ]);
  });
});
