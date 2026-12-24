import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { startInTheme } from '../support/theme';

const HOME = '/dev/preview/home';
const TOOLS = '/dev/preview/tools';
const dialog = (p: Page) => p.getByRole('dialog', { name: 'Search tools' });
const input = (p: Page) => p.getByRole('combobox', { name: 'Search tools' });
const options = (p: Page) => dialog(p).getByRole('option');

async function openPalette(page: Page) {
  await page.keyboard.press('Control+k');
  await expect(dialog(page)).toBeVisible();
  await expect(input(page)).toBeFocused();
}

test.describe('command palette with the full fixture catalogue', () => {
  test('Stitch example: "compress json" → JSON Minifier first with alias, plus category', async ({
    page,
  }) => {
    await page.goto(HOME);
    await openPalette(page);
    await input(page).fill('compress json');
    const first = options(page).first();
    await expect(first).toContainText('JSON Minifier');
    await expect(first).toContainText('Alias: compress json');
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await expect(input(page)).toHaveAttribute(
      'aria-activedescendant',
      (await first.getAttribute('id')) ?? '',
    );
    await expect(dialog(page).getByRole('group', { name: 'Tools' })).toBeVisible();
    await expect(page.locator('[data-palette-status]')).toHaveText(/\d+ results?/);
  });

  test('arrow keys move the active option, Enter opens it', async ({ page }) => {
    await page.goto(HOME);
    await openPalette(page);
    await input(page).fill('json');
    await expect(options(page).first()).toHaveAttribute('aria-selected', 'true'); // index loaded
    await page.keyboard.press('ArrowDown');
    const second = options(page).nth(1);
    await expect(second).toHaveAttribute('aria-selected', 'true');
    const href = await second.getAttribute('href');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });

  test('query text is rendered as text, never as HTML', async ({ page }) => {
    await page.goto(HOME);
    await openPalette(page);
    await input(page).fill('<img src=x onerror=alert(1)>');
    await expect(page.locator('[data-palette-message]')).toContainText(
      '<img src=x onerror=alert(1)>',
    );
    await expect(dialog(page).locator('img')).toHaveCount(0);
  });

  test('categories group and multi-term search', async ({ page }) => {
    await page.goto(HOME);
    await openPalette(page);
    await input(page).fill('encoding');
    await expect(dialog(page).getByRole('group', { name: 'Categories' })).toContainText(
      'Encoding Tools',
    );
    await input(page).fill('decoder base64');
    await expect(options(page).first()).toContainText('Base64 Decoder');
  });

  test('Ctrl+K is ignored while typing in a textarea (editor shortcut safety)', async ({
    page,
  }) => {
    await page.goto(HOME);
    await page.evaluate(() => {
      const t = document.createElement('textarea');
      t.setAttribute('aria-label', 'probe');
      document.querySelector('main')?.append(t);
      t.focus();
    });
    await page.keyboard.press('Control+k');
    await expect(dialog(page)).toBeHidden();
  });
});

test.describe('favorites and recently used', () => {
  test('star toggles persist, appear on the homepage and in the palette; clear works', async ({
    page,
  }) => {
    await page.goto(TOOLS);
    const star = page.locator('[data-favorite-toggle="jwt-decoder"]');
    await expect(star).toHaveAttribute('aria-pressed', 'false');
    await star.click();
    await expect(star).toHaveAttribute('aria-pressed', 'true');
    await expect(star).toHaveAccessibleName('Remove JWT Decoder from favorites');
    expect(await page.evaluate(() => localStorage.getItem('cdt:favorites'))).toBe(
      '{"v":1,"ids":["jwt-decoder"]}',
    );

    await page.goto(HOME);
    const favSection = page.locator('[data-favorites-section]');
    await expect(favSection).toBeVisible();
    await expect(favSection.getByRole('link')).toHaveText(['JWT Decoder']);

    const favButton = page.locator('header button[data-search-open="favorites"]');
    if (await favButton.isVisible())
      await favButton.click(); // desktop (≥ lg)
    else await openPalette(page); // mobile: empty-query palette also lists favorites
    await expect(dialog(page).getByRole('group', { name: 'Favorites' })).toContainText(
      'JWT Decoder',
    );
    await page.keyboard.press('Escape');

    await favSection.getByRole('button', { name: 'Clear favorites' }).click();
    await expect(favSection).toBeHidden();
  });

  test('visiting tool pages records real history, deduplicated, most recent first', async ({
    page,
  }) => {
    await page.goto('/dev/preview/tool/json-minifier');
    await page.goto('/dev/preview/tool/uuid-generator');
    await page.goto('/dev/preview/tool/json-minifier');
    await page.goto(HOME);
    const recent = page.locator('[data-recent-section]');
    await expect(recent.getByRole('link')).toHaveText([/JSON Minifier/, /UUID Generator/]);
    await expect(recent).toContainText('now');
    await openPalette(page);
    await expect(
      dialog(page).getByRole('group', { name: 'Recently used' }).getByRole('option'),
    ).toHaveCount(2);
  });

  test('corrupt storage and unpublished IDs are ignored safely', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'cdt:favorites',
        '{"v":1,"ids":["no-such-tool","json-diff","<b>x</b>"]}',
      );
      localStorage.setItem('cdt:recent', 'not json');
    });
    await page.goto(HOME);
    await expect(page.locator('[data-favorites-section]').getByRole('link')).toHaveText([
      'JSON Diff',
    ]);
    await expect(page.locator('[data-recent-section]')).toBeHidden();
  });

  test('changes in another tab sync without reload', async ({ context }) => {
    const a = await context.newPage();
    const b = await context.newPage();
    await a.goto(TOOLS);
    await b.goto(HOME);
    await a.locator('[data-favorite-toggle="regex-tester"]').click();
    await expect(b.locator('[data-favorites-section]').getByRole('link')).toHaveText([
      'Regex Tester',
    ]);
  });
});

test.describe('directory controls', () => {
  test('filter, category, sort, favorites-only, reset and view toggle', async ({ page }) => {
    await page.goto(TOOLS);
    const visibleCards = page.locator('li[data-dir-tool]:visible');
    await expect(visibleCards).toHaveCount(64);
    const count = page.locator('[data-dir-count]');
    await expect(count).toBeHidden();

    await page.getByRole('searchbox', { name: 'Filter tools' }).fill('minif');
    await expect(count).toBeVisible();
    await expect(count).toHaveText(/Showing (\d+) of 64 tools/);
    // Descriptions count too: "Indent minified CSS" is a match.
    const all = page.locator('li[data-dir-tool]');
    const texts = await all.evaluateAll((els) =>
      els.map((el) => ({
        name: el.getAttribute('data-name') ?? '',
        shown: !(el as HTMLElement).hidden,
        matches: /\bminif/i.test(
          ['data-name', 'data-aliases', 'data-description']
            .map((a) => el.getAttribute(a))
            .join('|'),
        ),
      })),
    );
    expect(texts.filter((t) => t.shown)).toEqual(texts.filter((t) => t.matches));
    expect(texts.filter((t) => t.shown && t.name.endsWith(' Minifier'))).toHaveLength(5);

    await page.getByRole('combobox', { name: 'Category' }).selectOption('json-tools');
    await expect(visibleCards.locator('h3')).toHaveText(['JSON Minifier']);

    await page.getByRole('button', { name: 'Reset filters' }).click();
    await expect(visibleCards).toHaveCount(64);
    await expect(count).toBeHidden();
    await expect(page.locator('[data-dir-status]')).toHaveText('Showing all 64 tools');

    await page.getByRole('combobox', { name: 'Sort' }).selectOption('za');
    await expect(count).toBeEmpty();
    await expect(page.getByRole('button', { name: 'Reset filters' })).toBeVisible();
    const names = await visibleCards.locator('h3').allInnerTexts();
    expect(names).toEqual(
      [...names].sort((x, y) => y.localeCompare(x, 'en', { sensitivity: 'base' })),
    );
    await expect(page.locator('section[data-dir-section]:visible')).toHaveCount(0);

    await page.getByRole('button', { name: 'List view' }).click();
    await expect(page.locator('[data-directory]')).toHaveAttribute('data-view', 'list');
    await page.reload();
    await expect(page.locator('[data-directory]')).toHaveAttribute('data-view', 'list');

    await page.locator('[data-favorite-toggle="css-minifier"]').click();
    await page.getByRole('checkbox', { name: 'Favorites only' }).check();
    await expect(visibleCards.locator('h3')).toHaveText(['CSS Minifier']);
    await page.getByRole('searchbox', { name: 'Filter tools' }).fill('zzz');
    await expect(page.locator('[data-dir-empty]')).toBeVisible();
  });

  test('filters never change the URL (no indexable variants)', async ({ page }) => {
    await page.goto(TOOLS);
    await page.getByRole('searchbox', { name: 'Filter tools' }).fill('json');
    await page.getByRole('combobox', { name: 'Sort' }).selectOption('az');
    expect(new URL(page.url()).search).toBe('');
  });
});

test.describe('mobile homepage', () => {
  test('six featured cards with an accessible "View all" link', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(HOME);
    await expect(
      page.locator('section[aria-labelledby="featured-title"] [data-tool-card]:visible'),
    ).toHaveCount(6);
    await expect(page.getByRole('link', { name: /View all 64 tools/ })).toBeVisible();
  });
});

test.describe('accessibility & screenshots', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`axe with palette open and on /tools controls (${scheme})`, async ({ page }, info) => {
      await startInTheme(page, scheme);
      await page.goto(TOOLS);
      await page.locator('[data-favorite-toggle="json-minifier"]').click();
      const tools = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .exclude('astro-dev-toolbar')
        .analyze();
      expect(tools.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
      await page.screenshot({
        path: `test-results/fixture-shots/${info.project.name}-${scheme}-tools-controls.png`,
      });
      await openPalette(page);
      await input(page).fill('compress json');
      await expect(options(page).first()).toBeVisible();
      // Wait for the 150 ms cdt-pop fade-in animation to settle so axe measures full-opacity contrast.
      await page
        .locator('#cdt-search')
        .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
      const pal = await new AxeBuilder({ page })
        .include('#cdt-search')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(pal.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
      await page.screenshot({
        path: `test-results/fixture-shots/${info.project.name}-${scheme}-palette.png`,
      });
    });
  }
});
