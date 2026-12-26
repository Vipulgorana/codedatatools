import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** The tabs of the homepage show the tools of a kind, each with its picture (ADR-105). */
const tab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Kinds of tools' }).getByRole('link', { name, exact: true });
const tiles = (page: Page) => page.locator('[data-home-tile]');
/** A picture that is missing from the file has no size. */
const pictures = (page: Page) =>
  page
    .locator('[data-home-tile] use')
    .evaluateAll((all) => all.map((u) => (u as SVGUseElement).getBBox().width > 0));

test('a tab shows its tools in place, and coming back keeps it', async ({ page }) => {
  await page.goto('/');
  await expect(tab(page, 'Our picks')).toHaveAttribute('aria-current', 'true');
  await expect(tiles(page)).toHaveCount(20);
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
  expect(names).toHaveLength(10);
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

test('without the search index a tab opens the page of its category', async ({ page }) => {
  await page.route('**/search-index.json', (route) => route.abort());
  await page.goto('/');
  await tab(page, 'Images').click();
  await expect(page).toHaveURL(/\/image-tools$/);
});
