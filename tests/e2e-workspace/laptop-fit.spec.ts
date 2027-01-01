/** On a laptop at 100% zoom, everything a visitor sets or presses is in view (ADR-122). */
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

// Read as text: Playwright does not provide the import.meta.glob the registry module uses.
const TOOLS = readdirSync('src/registry/tools').flatMap((f) =>
  readFileSync(`src/registry/tools/${f}`, 'utf8').includes("status: 'published'")
    ? [f.replace(/\.ts$/, '')]
    : [],
);

/** 1366 × 768 with the bars of the browser and of Windows. */
test.use({ viewport: { width: 1366, height: 637 } });
test.skip(({ isMobile }) => isMobile, 'a phone scrolls');

/**
 * Names of the controls that need the page to scroll. Rows of a result, such as the units of a
 * converter, may continue below, and so may a list that scrolls by itself.
 */
const belowScreen = (page: Page) =>
  page.evaluate(() => {
    const results =
      'dl, li, table, tr, details, dialog, [role=dialog], [data-region], [data-result-row], .cm-editor';
    const nameOf = (el: Element) =>
      (el.getAttribute('aria-label') ?? el.closest('label')?.innerText ?? '') ||
      (el as HTMLElement).innerText ||
      el.id;
    return [...document.querySelectorAll('[data-workspace] :is(button, select, input, textarea)')]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        if (box.width < 8 || box.height < 8 || !el.checkVisibility() || el.closest(results))
          return false;
        if (box.bottom <= innerHeight) return false;
        for (let up = el.parentElement; up && up.tagName !== 'MAIN'; up = up.parentElement) {
          const scrolls = /auto|scroll/.test(getComputedStyle(up).overflowY);
          if (scrolls && up.getBoundingClientRect().bottom <= innerHeight) return false;
        }
        return true;
      })
      .map(nameOf);
  });

const PARTS = 8;
for (let part = 0; part < PARTS; part++)
  test(`the controls of every tool fit, part ${part + 1}`, async ({ page }) => {
    test.setTimeout(180_000);
    const slugs = TOOLS.filter((_, i) => i % PARTS === part);
    for (const slug of slugs) {
      await page.goto(`/${slug}`);
      const workspace = page.locator('[data-workspace]').first();
      await expect(workspace, slug).toBeVisible();
      expect.soft(await belowScreen(page), `${slug}, empty`).toEqual([]);
      const sample = workspace.getByRole('button', { name: /^(Try a )?sample$/i }).first();
      if (!(await sample.isVisible())) continue;
      await sample.click();
      await expect(workspace, slug).not.toHaveAttribute('data-status', /empty|running|processing/);
      expect.soft(await belowScreen(page), `${slug}, with its sample`).toEqual([]);
    }
  });
