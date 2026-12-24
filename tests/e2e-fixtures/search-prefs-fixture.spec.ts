import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { startInTheme } from '../support/theme';
import { TOOL_COUNT } from '../support/catalogue';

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
  test('star toggles persist, appear in the palette; clear works', async ({ page }) => {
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
    const favButton = page.locator('header button[data-search-open="favorites"]');
    if (await favButton.isVisible())
      await favButton.click(); // desktop (≥ lg)
    else await openPalette(page); // mobile: empty-query palette also lists favorites
    await expect(dialog(page).getByRole('group', { name: 'Favorites' })).toContainText(
      'JWT Decoder',
    );
    await dialog(page).getByRole('button', { name: 'Clear favorites' }).click();
    await expect(dialog(page).getByRole('group', { name: 'Favorites' })).toHaveCount(0);
    await expect(dialog(page).getByRole('button', { name: 'Clear favorites' })).toHaveCount(0);
  });

  test('visiting tool pages records real history, deduplicated, most recent first', async ({
    page,
  }) => {
    await page.goto('/dev/preview/tool/json-minifier');
    await page.goto('/dev/preview/tool/uuid-generator');
    await page.goto('/dev/preview/tool/json-minifier');
    await page.goto(HOME);
    await openPalette(page);
    await expect(
      dialog(page).getByRole('group', { name: 'Recently used' }).getByRole('option'),
    ).toHaveText([/JSON Minifier/, /UUID Generator/]);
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
    await openPalette(page);
    await expect(dialog(page).getByRole('option')).toHaveText([/JSON Diff/]);
    await expect(dialog(page).getByRole('group', { name: 'Recently used' })).toHaveCount(0);
  });

  test('changes in another tab sync without reload', async ({ context }) => {
    const a = await context.newPage();
    const b = await context.newPage();
    await a.goto(TOOLS);
    await b.goto(TOOLS);
    await a.locator('[data-favorite-toggle="regex-tester"]').click();
    await expect(b.locator('[data-favorite-toggle="regex-tester"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

test.describe('directory controls', () => {
  test('text filter and favorites only', async ({ page }) => {
    await page.goto(TOOLS);
    const rows = page.locator('li[data-dir-tool]:visible');
    await expect(rows).toHaveCount(TOOL_COUNT);
    const count = page.locator('[data-dir-count]');
    await expect(count).toBeEmpty();

    const filter = page.getByRole('searchbox', { name: 'Filter tools' });
    await filter.fill('minif');
    await expect(count).toHaveText(new RegExp(`^\\d+ of ${TOOL_COUNT}$`));
    // Descriptions count too: "Indent minified CSS" is a match.
    const texts = await page.locator('li[data-dir-tool]').evaluateAll((els) =>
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

    await filter.fill('');
    await expect(rows).toHaveCount(TOOL_COUNT);
    await page.locator('[data-favorite-toggle="css-minifier"]').click();
    await page.getByRole('checkbox', { name: 'Favorites only' }).check();
    await expect(rows.locator('h3')).toHaveText(['CSS Minifier']);
    await filter.fill('zzz');
    await expect(page.locator('[data-dir-empty]')).toBeVisible();
  });

  test('filters never change the URL (no indexable variants)', async ({ page }) => {
    await page.goto(TOOLS);
    await page.getByRole('searchbox', { name: 'Filter tools' }).fill('json');
    expect(new URL(page.url()).search).toBe('');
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
