/**
 * Phones and tablets: every tool must work with a finger. Controls are tall enough, tapping a field
 * must not make iOS zoom the page (it does below 16px), and toolbar menus stay inside the screen.
 */
import { readdirSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';

const TOOLS = readdirSync('src/registry/tools').flatMap((f) => {
  const src = readFileSync(`src/registry/tools/${f}`, 'utf8');
  return /^ {2}engine: /m.test(src) ? [f.replace(/\.ts$/, '')] : [];
});

/** Opens every toolbar menu in turn and returns those that leave the viewport. */
async function menusOutsideViewport(page: Page): Promise<string[]> {
  const outside: string[] = [];
  const width = page.viewportSize()?.width ?? 0;
  for (const summary of await page
    .locator('[data-workspace] details:not([data-reference]) > summary') // that one opens in the page
    .all()) {
    if (!(await summary.isVisible())) continue;
    await summary.click();
    const panel = summary.locator('xpath=following-sibling::div');
    await expect(panel).toBeVisible();
    await expect
      .poll(async () => {
        const box = await panel.boundingBox();
        return box !== null && box.x >= 0 && box.x + box.width <= width;
      })
      .toBe(true)
      .catch(() => outside.push(`${page.url()} ${width}px`));
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
  }
  return outside;
}

test.describe('phone', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'touch emulation is Chromium-only');
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true });

  for (const id of TOOLS) {
    test(`${id}: touch sizes, field text and menus at 320px`, async ({ page }) => {
      await page.goto(`/${id}`);
      await expect(page.locator('[data-workspace]')).toBeVisible();
      const problems = await page.evaluate(() => {
        const visible = (e: Element) =>
          e.checkVisibility({ visibilityProperty: true }) && !e.closest('.sr-only');
        const small = [
          ...document.querySelectorAll('[data-workspace] :is(button, summary), header button'),
        ]
          .filter((e) => visible(e) && !e.closest('[role="tree"], p, li'))
          .filter((e) => e.getBoundingClientRect().height < 40)
          .map((e) => `small: ${e.textContent?.trim() || e.getAttribute('aria-label')}`);
        const zooms = [
          ...document.querySelectorAll(
            'select, textarea, input:not([type="checkbox"], [type="radio"], [type="file"])',
          ),
        ]
          .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16)
          .map((e) => `zooms: ${e.id || e.getAttribute('aria-label')}`);
        return [...small, ...zooms];
      });
      expect(problems).toEqual([]);
      expect(await menusOutsideViewport(page)).toEqual([]);
    });
  }

  test('a tap outside closes a toolbar menu', async ({ page }) => {
    await page.goto('/json-formatter');
    const menu = page.locator('[data-workspace] details').first();
    await menu.locator('summary').tap();
    await expect(menu).toHaveAttribute('open', '');
    await page.getByRole('heading', { level: 1 }).tap();
    await expect(menu).not.toHaveAttribute('open', '');
  });
});

test('toolbar menus stay on screen when the toolbar wraps at 1024px', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  for (const id of ['json-formatter', 'base64-decoder', 'jwt-decoder', 'markdown-viewer']) {
    await page.goto(`/${id}`);
    await expect(page.locator('[data-workspace]')).toBeVisible();
    expect(await menusOutsideViewport(page)).toEqual([]);
  }
});

for (const width of [1024, 1280]) {
  test(`panel toolbars keep one row at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const id of ['json-formatter', 'json-repair', 'image-to-base64', 'jwt-decoder']) {
      await page.goto(`/${id}`);
      const toolbars = page.locator('[data-panel] > div:first-child');
      await expect(toolbars).toHaveCount(2);
      for (const toolbar of await toolbars.all())
        expect((await toolbar.boundingBox())?.height, id).toBeLessThan(48);
      // Wrap is in the Edit menu of the input, except in the JWT Decoder's own workspace.
      if (id !== 'jwt-decoder')
        await page.locator('[data-panel="input"] summary', { hasText: 'Edit' }).click();
      await expect(
        page.locator('[data-panel="input"]').getByRole('button', { name: 'Wrap' }),
      ).toBeVisible();
    }
  });
}

test('JSON Diff rows share the same columns', async ({ page }) => {
  await page.goto('/json-diff');
  await page.getByRole('button', { name: 'Sample' }).click();
  await page.getByRole('button', { name: 'Compare JSON' }).click();
  await page.getByRole('button', { name: 'List', exact: true }).click();
  const starts = await page
    .locator('[data-diff-results] li button')
    .evaluateAll((rows) =>
      rows.map((row) =>
        [...row.children].map((c) => Math.round(c.getBoundingClientRect().left)).join(),
      ),
    );
  expect(starts.length).toBeGreaterThan(2);
  expect(new Set(starts).size).toBe(1);
});
