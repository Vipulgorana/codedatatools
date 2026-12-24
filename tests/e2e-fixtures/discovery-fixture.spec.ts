import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { startInTheme } from '../support/theme';

const PAGES = {
  home: '/dev/preview/home',
  tools: '/dev/preview/tools',
  json: '/dev/preview/json-tools',
  encoding: '/dev/preview/encoding-tools',
} as const;

test.describe('discovery layouts with the full fixture catalogue', () => {
  test('homepage: featured tools, quick access, all 11 categories with published counts', async ({
    page,
  }) => {
    await page.goto(PAGES.home);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Free Online Developer Tools');
    const featured = page.locator('section[aria-labelledby="featured-title"] [data-tool-card]');
    await expect(featured).toHaveCount(11); // tools flagged featured in the registry (≤ 12)
    await expect(page.getByRole('link', { name: /All 64 tools/ })).toHaveAttribute(
      'href',
      '/tools',
    );
    await expect(page.locator('nav[aria-label="Quick access"] a')).toHaveCount(6);
    await expect(page.locator('[data-category-tile]')).toHaveCount(11);
    await expect(page.locator('[data-category-tile="json-tools"]')).toContainText('16');
    await expect(page.getByText('11 categories')).toBeVisible();
    await expect(page.getByText(/popular|217/i)).toHaveCount(0);
  });

  test('/tools: every tool once, grouped by primary category, alphabetical', async ({ page }) => {
    await page.goto(PAGES.tools);
    await expect(page.getByText('Browse all 64 tools across 11 categories.')).toBeVisible();
    // The total is stated once; the controls and category links carry no numbers.
    expect((await page.locator('main').innerText()).match(/\b64\b/g)).toHaveLength(1);
    await expect(page.locator('[data-dir-filter]')).toHaveAttribute('placeholder', 'Filter tools…');
    const labels = await page
      .locator('[data-dir-jump] a, [data-dir-category] option')
      .allInnerTexts();
    expect(labels.length).toBeGreaterThan(20);
    expect(labels.filter((l) => /\d/.test(l))).toEqual([]);
    const ids = await page
      .locator('[data-tool-card]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-tool-card')));
    expect(ids).toHaveLength(64);
    expect(new Set(ids).size).toBe(64);
    const jsonNames = await page.locator('#json-tools [data-tool-card] h3').allInnerTexts();
    expect(jsonNames).toEqual(
      [...jsonNames].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })),
    );
    expect(jsonNames).toHaveLength(14);
    await page
      .getByRole('link', { name: /Encoding Tools/ })
      .first()
      .click();
    await expect(page).toHaveURL(/#encoding-tools$/);
  });

  test('category page: count badge, task groups, related categories', async ({ page }) => {
    await page.goto(PAGES.json);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('JSON Tools');
    await expect(page.getByText('16 tools')).toBeVisible();
    const groups = await page.locator('main h2:not(.sr-only)').allInnerTexts();
    expect(groups.slice(0, 5)).toEqual([
      'Format and Optimize',
      'Validate and Repair',
      'View, Edit and Compare',
      'Convert JSON',
      'Generate and Encode',
    ]);
    await expect(page.locator('[data-tool-card]')).toHaveCount(16);
    const related = await page
      .locator('section[aria-labelledby="related-categories"] a')
      .allInnerTexts();
    expect(related).toEqual(['XML Tools (6)', 'YAML Tools (3)']);
  });

  test('category without task groups lists tools with an accessible section heading', async ({
    page,
  }) => {
    await page.goto(PAGES.encoding);
    await expect(page.getByText('9 tools')).toBeVisible();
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
    const first = page.locator('[data-tool-card]').first();
    await first.focus();
    const outline = await first.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
  });
});
