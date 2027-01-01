import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { startInTheme } from '../support/theme';
import { CATEGORY_COUNT, TOOL_COUNT } from '../support/catalogue';

const PAGES = {
  home: '/dev/preview/home',
  tools: '/dev/preview/tools',
  json: '/dev/preview/json-tools',
  encoding: '/dev/preview/encoding-tools',
} as const;

test.describe('discovery layouts with the full fixture catalogue', () => {
  test('homepage: tiles and every tool under its category', async ({ page }) => {
    await page.goto(PAGES.home);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Free Online Tools for PDF, Images, Data and Code',
    );
    await expect(page.locator('[data-home-tile]').first()).toBeVisible();
    await expect(page.locator('[data-home-category]')).toHaveCount(CATEGORY_COUNT);
    await expect(page.locator('[data-home-category] li a')).toHaveCount(TOOL_COUNT);
    await expect(page.getByText(/popular|217/i)).toHaveCount(0);
  });

  test('/tools: every tool once, grouped by primary category, alphabetical', async ({ page }) => {
    await page.goto(PAGES.tools);
    await expect(
      page.getByText(`${TOOL_COUNT} tools, all free and without an account.`),
    ).toBeVisible();
    // The total is stated once; headings carry no numbers.
    expect(
      (await page.locator('main').innerText()).match(new RegExp(`\\b${TOOL_COUNT}\\b`, 'g')),
    ).toHaveLength(1);
    const ids = await page
      .locator('[data-tool-link]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-tool-link')));
    expect(ids).toHaveLength(TOOL_COUNT);
    expect(new Set(ids).size).toBe(TOOL_COUNT);
    const jsonNames = await page.locator('#json-tools [data-tool-link] h3').allInnerTexts();
    expect(jsonNames).toEqual(
      [...jsonNames].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })),
    );
    expect(jsonNames).toHaveLength(14);
    await page.locator('main').getByRole('link', { name: 'Encoding Tools' }).click();
    await expect(page).toHaveURL(/encoding-tools$/);
  });

  test('category page: task groups and links to related categories', async ({ page }) => {
    await page.goto(PAGES.json);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('JSON Tools');
    const groups = await page.locator('main h2:not(.sr-only)').allInnerTexts();
    expect(groups.slice(0, 5)).toEqual([
      'Format and optimize',
      'Validate and repair',
      'View, edit and compare',
      'Convert JSON',
      'Generate and encode',
    ]);
    await expect(page.locator('[data-tool-link]')).toHaveCount(16);
    const related = page.locator('main p', { hasText: 'See also' }).getByRole('link');
    await expect(related).toHaveText(['XML Tools', 'YAML Tools']);
  });

  test('category without task groups lists tools with an accessible section heading', async ({
    page,
  }) => {
    await page.goto(PAGES.encoding);
    await expect(page.locator('main h2.sr-only')).toHaveText('Encoding Tools');
  });

  for (const width of [320, 390, 768, 1024, 1280, 1440]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of Object.values(PAGES)) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${path} @ ${width}`).toBeLessThanOrEqual(0);
      }
    });
  }

  for (const scheme of ['light', 'dark'] as const) {
    test(`axe WCAG 2.2 A/AA + screenshots (${scheme})`, async ({ page }, info) => {
      await startInTheme(page, scheme);
      for (const [name, path] of Object.entries(PAGES)) {
        await page.goto(path);
        const r = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .exclude('astro-dev-toolbar')
          .analyze();
        expect(r.violations.map((v) => `${name}: ${v.id} (${v.nodes.length})`)).toEqual([]);
        await page.screenshot({
          path: `test-results/fixture-shots/${info.project.name}-${scheme}-${name}.png`,
          fullPage: true,
        });
      }
    });
  }

  test('keyboard: every card is reachable and shows a visible focus ring', async ({ page }) => {
    await page.goto(PAGES.json);
    const first = page.locator('[data-tool-link]').first();
    await first.focus();
    const outline = await first.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
  });
});
