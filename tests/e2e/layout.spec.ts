import AxeBuilder from '@axe-core/playwright';
import { expect, PAGES, test } from './fixtures';
import { startInTheme } from '../support/theme';
import { openFolded } from '../support/docs';

test.describe('layout & navigation', () => {
  test('landmarks, skip link and registry-driven navigation', async ({ page }) => {
    await page.goto('/tools');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
    await expect(page.locator('header')).toHaveCount(1);
    await expect(page.locator('footer')).toHaveCount(1);
    // Only destinations that exist: no drafts, no unbuilt pages, no fake controls.
    const hrefs = await page
      .locator('header a, footer a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(new Set(hrefs)).toEqual(
      new Set([
        '/',
        '/tools',
        '/guides',
        '/base64-decoder',
        '/json-diff',
        '/json-formatter',
        '/json-minifier',
        '/json-to-csv',
        '/json-validator',
        '/json-tools',
        '/image-tools',
        '/developer-tools',
        '/pdf-tools',
        '/csv-tools',
        '/encoding-tools',
        '/about',
        '/contact',
        '/privacy',
        '/terms',
      ]),
    );
    // Search inputs exist only as real, working controls (palette dialog + directory filter).
    for (const el of await page.locator('input[type="search"]').all())
      expect(await el.evaluate((e) => !!e.closest('[data-palette], [data-directory]'))).toBe(true);
  });

  test('visible breadcrumb matches BreadcrumbList JSON-LD', async ({ page }) => {
    await page.goto('/tools');
    const visible = await page.locator('nav[aria-label="Breadcrumb"] li').allInnerTexts();
    const ld = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
    );
    const crumbs = ld['@graph'].find((n: { '@type': string }) => n['@type'] === 'BreadcrumbList');
    expect(visible.map((t) => t.replace('/', '').trim())).toEqual(
      crumbs.itemListElement.map((i: { name: string }) => i.name),
    );
  });

  test('all internal links resolve (no broken links)', async ({ page, request }) => {
    const seen = new Set<string>();
    for (const path of PAGES) {
      await page.goto(path);
      for (const href of await page
        .locator('a[href^="/"]')
        .evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''))) {
        const clean = href.split('#')[0] ?? '';
        if (!clean || seen.has(clean)) continue;
        seen.add(clean);
        expect((await request.get(clean, { maxRedirects: 0 })).status(), clean).toBe(200);
      }
    }
    expect(seen.size).toBeGreaterThan(0);
  });

  test('unknown and draft URLs return a real 404 with the noindex 404 page', async ({
    request,
    page,
  }) => {
    expect((await request.get('/no-such-page')).status()).toBe(404);
    expect((await request.get('/html-minifier')).status()).toBe(404); // draft tool
    await page.goto('/no-such-page');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  for (const width of [320, 390, 768, 1024, 1440]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const path of PAGES) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }

  test('sticky header does not obscure focused elements (WCAG 2.4.11)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.goto('/tools');
    const footerLink = page.locator('footer a').last();
    await footerLink.focus();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const box = await footerLink.boundingBox();
    const header = await page.locator('header').boundingBox();
    expect(box && header && box.y >= header.y + header.height - 1).toBe(true);
  });

  // In groups, so that a longer list of guides doesn't run into the time limit of one test.
  const GROUP = 10;
  for (const scheme of ['light', 'dark'] as const) {
    for (let start = 0; start < PAGES.length; start += GROUP) {
      const pages = PAGES.slice(start, start + GROUP);
      test(`axe: no WCAG 2.2 A/AA violations (${scheme}, from ${pages[0]})`, async ({ page }) => {
        await startInTheme(page, scheme);
        for (const path of pages) {
          await page.goto(path);
          await openFolded(page);
          const result = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze();
          expect(result.violations.map((v) => `${path}: ${v.id} (${v.nodes.length})`)).toEqual([]);
        }
      });
    }
  }
});

test.describe('mobile menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
  });

  test('opens, focuses first link, closes on Escape and restores focus', async ({ page }) => {
    await page.goto('/');
    const button = page.locator('[data-menu-button]');
    const panel = page.locator('[data-mobile-nav]');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toBeHidden();
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(button).toHaveAccessibleName('Close navigation menu');
    await expect(panel).toBeVisible();
    await expect(panel.locator('a').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('Favorites and Recently Used are reachable below desktop width', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-menu-button]').click();
    await page.locator('[data-mobile-nav]').getByRole('button', { name: 'Favorites' }).click();
    await expect(page.getByRole('dialog', { name: 'Search tools' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('header').getByRole('button', { name: 'Favorites' })).toBeVisible();
    await expect(
      page.locator('header').getByRole('button', { name: 'Recently Used' }),
    ).toBeVisible();
  });

  test('the /tools filter shows matching tools, their count and an empty result', async ({
    page,
  }) => {
    await page.goto('/tools');
    const count = page.locator('[data-dir-count]');
    await expect(count).toBeEmpty(); // the total is in the intro line only
    const filter = page.getByRole('searchbox', { name: 'Filter tools' });
    await filter.fill('yaml');
    await expect(count).toHaveText(/^\d+ of \d+$/);
    await expect(page.locator('#yaml-tools')).toBeVisible();
    await expect(page.locator('#text-tools')).toBeHidden();
    await filter.fill('zzzz');
    await expect(page.locator('[data-dir-empty]')).toBeVisible();
    await filter.fill('');
    await expect(page.locator('#text-tools')).toBeVisible();
    await expect(count).toBeEmpty();
  });

  test('menu closes when the viewport grows to desktop', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-menu-button]').click();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator('[data-menu-button]')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('nav[aria-label="Primary"]')).toBeVisible();
  });

  test('touch targets in header are at least 24×24 (WCAG 2.5.8)', async ({ page }) => {
    await page.goto('/');
    for (const el of await page.locator('header button, header a').all()) {
      if (!(await el.isVisible())) continue;
      const b = await el.boundingBox();
      expect(
        b && b.width >= 24 && b.height >= 24,
        (await el.getAttribute('aria-label')) ?? (await el.textContent()) ?? 'element',
      ).toBe(true);
    }
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('navigation stays reachable; JS-only controls are hidden', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('[data-mobile-nav]')).toBeVisible();
    await expect(page.locator('[data-menu-button]')).toBeHidden();
    await expect(page.locator('[data-theme-toggle]')).toBeHidden();
  });
});

test('text follows the size set in the browser, and enlarged text still fits a phone', async ({
  page,
}) => {
  const cdp = await page.context().newCDPSession(page);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/', '/tools', '/contact', '/json-formatter', '/generator-tools']) {
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 16 } });
    await page.goto(path);
    const size = () =>
      page.locator('h1').evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
    const normal = await size();
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
    await expect.poll(size, path).toBe(normal * 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(390);
  }
});
