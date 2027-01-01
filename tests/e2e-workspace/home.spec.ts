import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** The tabs of the homepage show the tools of a kind, each with its picture (ADR-105). */
const tab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Kinds of tools' }).getByRole('link', { name, exact: true });
const tiles = (page: Page) => page.locator('[data-home-tile]');
/** A picture that is missing from the file has no size. So has a tile that a phone leaves out. */
const pictures = (page: Page) =>
  page
    .locator('[data-home-tile]:visible use')
    .evaluateAll((all) => all.map((u) => (u as SVGUseElement).getBBox().width > 0));

test('a tab shows its tools in place, and coming back keeps it', async ({ page }) => {
  await page.goto('/');
  await expect(tab(page, 'Our picks')).toHaveAttribute('aria-current', 'true');
  await expect(tiles(page)).toHaveCount(20); // in the page, on every screen
  await expect.poll(async () => (await pictures(page)).every(Boolean)).toBe(true);

  await tab(page, 'PDF').click();
  await expect(tab(page, 'PDF')).toHaveAttribute('aria-current', 'true');
  await expect(tab(page, 'Our picks')).not.toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('status').filter({ hasText: 'PDF: 20 tools' })).toHaveCount(1);
  await expect(tiles(page)).toHaveCount(20);
  expect(await pictures(page)).not.toContain(false);
  const split = page.getByRole('main').locator('[data-home-tile="split-pdf"]');
  await split.click();
  await expect(page).toHaveURL(/\/split-pdf$/);
  await page.goBack();
  await expect(tab(page, 'PDF')).toHaveAttribute('aria-current', 'true');
  await expect(split).toBeVisible();
  await tab(page, 'Our picks').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(split).toHaveCount(0);
});

test('every tab has pictures, no axe findings and no sideways scrolling', async ({ page }) => {
  await page.goto('/');
  const names = await page.locator('[data-home-tab]').allInnerTexts();
  expect(names.shift()?.trim()).toBe('Your tools'); // hidden until a tool was used
  expect(names).toHaveLength(11);
  for (const name of names) {
    await tab(page, name.trim()).click();
    await expect(tab(page, name.trim())).toHaveAttribute('aria-current', 'true');
    expect(await pictures(page), name).not.toContain(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
});

test('a phone shows ten picks, and every tool of a tab', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(tiles(page).filter({ visible: true })).toHaveCount(10);
  await tab(page, 'PDF').click();
  await expect(tiles(page).filter({ visible: true })).toHaveCount(20);
  await tab(page, 'Our picks').click();
  await expect(tiles(page).filter({ visible: true })).toHaveCount(10);
  await expect(page.getByRole('status').filter({ hasText: 'Our picks: 10 tools' })).toHaveCount(1);
});

test('without the search index a tab opens the page of its category', async ({ page }) => {
  await page.route('**/search-index.json', (route) => route.abort());
  await page.goto('/');
  await tab(page, 'Images').click();
  await expect(page).toHaveURL(/\/image-tools$/);
});

test('the large search opens the palette, and the header takes over when it is gone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const header = page.locator('[data-header-search]');
  await expect(header).toBeHidden();
  await page.locator('[data-hero-search]').click();
  await expect(page.getByRole('combobox', { name: 'Search tools' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-hero-search]')).toBeFocused();
  await page.locator('#categories').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 600);
  await expect(header).toBeVisible();
});

test('categories are open on a wide screen and closed on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const group = page.locator('[data-home-category="json-tools"]');
  await expect(group.getByRole('link', { name: 'JSON Minifier' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(group.getByRole('link', { name: 'JSON Minifier' })).toBeHidden();
  await group.locator('summary').click();
  await expect(group.getByRole('link', { name: 'JSON Minifier' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a category shows six tools, then all of them', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const group = page.locator('[data-home-category="json-tools"]');
  const links = group.locator('li a');
  const all = await links.count();
  await expect(links.filter({ visible: true })).toHaveCount(6);
  await group.getByRole('button', { name: `Show all ${all} JSON Tools` }).press('Enter');
  await expect(links.filter({ visible: true })).toHaveCount(all);
  await expect(links.nth(6)).toBeFocused();
});

test('who has used tools before finds them first', async ({ page }) => {
  await page.goto('/');
  await expect(tab(page, 'Your tools')).toBeHidden();
  await page.evaluate(() =>
    localStorage.setItem(
      'cdt:favorites',
      JSON.stringify({ v: 1, ids: ['json-formatter', 'image-compressor', 'compress-pdf'] }),
    ),
  );
  await page.reload();
  await expect(tab(page, 'Your tools')).toHaveAttribute('aria-current', 'true');
  await expect(tiles(page)).toHaveCount(3);
  await tab(page, 'Our picks').click();
  await expect(tiles(page)).toHaveCount(20);
});

test('the line for new visitors opens a tool with its sample', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-home-new] a').click();
  await expect(page).toHaveURL(/image-compressor/);
  await expect(page.locator('[data-workspace]').first()).toHaveAttribute('data-status', 'success');
});
