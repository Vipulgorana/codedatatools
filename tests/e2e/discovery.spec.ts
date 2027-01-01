import type { Page } from '@playwright/test';
import { GUIDES, expect, test } from './fixtures';
import { CATEGORY_COUNT, PUBLISHED_COUNT } from '../support/catalogue';
import { openFolded } from '../support/docs';

/** Preview builds carry a noindex tag. Production builds must not (PUBLIC_SITE_ENV, SEO.md §2). */
async function expectRobotsTag(page: Page) {
  const robots = page.locator('meta[name="robots"]');
  if (process.env.PUBLIC_SITE_ENV === 'production') await expect(robots).toHaveCount(0);
  else await expect(robots).toHaveAttribute('content', /noindex/);
}

/** Production build (real registry: published tools and guides; one tool is a draft). */
test.describe('discovery pages — published catalogue', () => {
  test('homepage: approved hero, every tool linked under its category, four guides, robots tag', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Free Online Tools for PDF, Images, Data and Code',
    );
    await expect(page.getByRole('main').getByText('Your files stay on your device.')).toBeVisible();
    await expect(page.locator('[data-empty-state]:visible')).toHaveCount(0);
    const groups = page.locator('[data-home-category]');
    await expect(groups).toHaveCount(CATEGORY_COUNT);
    await expect(groups.locator('h3')).toHaveCount(CATEGORY_COUNT);
    await expect(groups.locator('p a')).toHaveCount(CATEGORY_COUNT);
    await expect(groups.first().locator('p a')).toHaveAttribute('href', '/pdf-tools');
    const tools = await groups
      .locator('li a')
      .evaluateAll((all) => all.map((a) => a.getAttribute('href')));
    expect(tools).toHaveLength(PUBLISHED_COUNT);
    expect(new Set(tools).size).toBe(PUBLISHED_COUNT);
    await expect(page.locator('#guides li a')).toHaveCount(4);
    await expect(page.locator('main')).not.toContainText(/\bDraft\b/);
    await expect(page.getByText(/217|popular/i)).toHaveCount(0);
    await expectRobotsTag(page);
    await expect(page.locator('footer')).toContainText(
      'Free tools for PDFs, photos, data and code.',
    );
  });

  test('/tools: shows all published tools without Draft badges or unfinished drafts', async ({
    page,
  }) => {
    await page.goto('/tools');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('All Developer Tools');
    await expect(page.locator('[data-empty-state]:visible')).toHaveCount(0);
    await expect(page.locator('[data-tool-link]')).toHaveCount(PUBLISHED_COUNT);
    await expect(page.locator('main')).not.toContainText('HTML Minifier');
    await expect(page.locator('main')).not.toContainText(/\bDraft\b/);
    await expectRobotsTag(page);
  });

  test('every published tool, category and site page is 200; the draft tool is 404', async ({
    request,
  }) => {
    for (const slug of [
      '/json-tools',
      '/xml-tools',
      '/yaml-tools',
      '/json-minifier',
      '/json-formatter',
      '/json-validator',
      '/json-escape',
      '/json-unescape',
      '/json-to-csv',
      '/json-to-yaml',
      '/json-to-xml',
      '/json-viewer',
      '/json-diff',
      '/json-to-typescript',
      '/json-repair',
    ]) {
      expect((await request.get(slug)).status(), slug).toBe(200);
    }
    const index = await (await request.get('/search-index.json')).json();
    for (const { path } of [...index.tools, ...index.categories])
      expect((await request.get(path)).status(), path).toBe(200);
    for (const slug of ['/privacy', '/terms', '/about', '/contact'])
      expect((await request.get(slug)).status(), slug).toBe(200);
    expect((await request.get('/html-minifier')).status()).toBe(404);
  });

  test('legal and site pages: section links work and nothing widens a 320px page', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const path of ['/privacy', '/terms', '/about', '/contact']) {
      await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
      const targets = await page
        .locator('nav[aria-label="Sections"] a')
        .evaluateAll((links) =>
          links.map((a) => !!document.getElementById((a as HTMLAnchorElement).hash.slice(1))),
        );
      expect(targets.length > 0, path).toBe(path === '/privacy' || path === '/terms');
      expect(targets, path).not.toContain(false);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });

  test('the privacy policy shows and clears what this browser has stored', async ({ page }) => {
    await page.goto('/json-diff');
    await page.goto('/privacy');
    const panel = page.locator('[data-stored-here]');
    await expect(panel).toContainText('stores 1 entry');
    await expect(panel).toContainText('cdt:recent');
    await panel.getByRole('button', { name: 'Clear stored data' }).click();
    await expect(panel.getByRole('status')).toHaveText(/^Stored data cleared/);
    await expect(panel.getByRole('status')).toBeFocused();
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test('/json-minifier and /json-formatter automatically render category breadcrumbs, related tools and guides', async ({
    page,
  }) => {
    await page.goto('/json-minifier');
    await expect(page.locator('nav[aria-label="Breadcrumb"]')).toContainText('JSON Tools');
    await openFolded(page);
    await expect(page.locator('[data-doc="tool"] a[href="/json-formatter"]').first()).toBeVisible();
    await expect(
      page.locator('[data-doc="tool"] a[href="/guides/json-minification"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-doc="tool"] a[href="/guides/fix-invalid-json"]'),
    ).toBeVisible();
  });

  test('the long documentation is folded, and a link into it opens it (ADR-117)', async ({
    page,
  }) => {
    await page.goto('/json-minifier');
    const parts = page.locator('details.cdt-more');
    await expect(parts).toHaveCount(3);
    for (const part of await parts.all()) await expect(part).not.toHaveAttribute('open', '');
    await expect(page.getByRole('heading', { name: 'How to minify JSON' })).toBeVisible();

    await page.getByRole('link', { name: 'Limits and privacy' }).click();
    await expect(page.locator('#validation-and-file-handling')).toBeInViewport();

    // The same address opened directly, such as from a shared link.
    await page.goto('/about');
    await page.goto('/json-minifier#validation-and-file-handling');
    await expect(page.locator('#validation-and-file-handling')).toBeInViewport();
  });

  test('/guides lists every guide once, under topic headings', async ({ page }) => {
    await page.goto('/guides');
    await expect(page.locator('main h2')).toHaveText([
      'JSON, YAML and XML',
      'Text and characters',
      'Web pages, code and SQL',
      'Encoding and security',
      'Times, IDs and servers',
      'Images and colors',
      'PDF files',
      'File sizes and sending files',
    ]);
    const links = await page
      .locator('main section a[href^="/guides/"]')
      .evaluateAll((all) => all.map((a) => a.getAttribute('href')));
    expect(links.sort()).toEqual([...GUIDES].sort());
  });

  test('a guide shows its related tools before more guides on a phone, and beside the text on a computer', async ({
    page,
  }) => {
    await page.goto('/guides/read-cron-expressions');
    const tools = page.getByRole('navigation', { name: 'Related tools' });
    const more = page.getByRole('region', { name: 'More guides' });
    const article = page.locator('[data-doc="guide"]');
    await expect(tools.locator('li').first()).toContainText('see when it runs next');
    const top = async (part: typeof tools) => (await part.boundingBox())?.y ?? NaN;

    await page.setViewportSize({ width: 390, height: 844 });
    expect(await top(tools)).toBeGreaterThan(await top(article));
    expect(await top(more)).toBeGreaterThan(await top(tools));

    await page.setViewportSize({ width: 1280, height: 900 });
    const text = await article.boundingBox();
    const side = await tools.boundingBox();
    expect(side?.x).toBeGreaterThan((text?.x ?? NaN) + (text?.width ?? NaN));
    expect((await more.boundingBox())?.x).toBe(text?.x);
    // Nothing pushes the two parts of the left column apart.
    expect((await top(more)) - ((text?.y ?? NaN) + (text?.height ?? NaN))).toBeLessThan(80);
  });

  test('discovery and guide pages load no React runtime, dev toolbar, or third-party resources', async ({
    page,
  }) => {
    const scripts: string[] = [];
    page.on('request', (r) => {
      if (r.resourceType() === 'script') scripts.push(new URL(r.url()).pathname);
    });
    for (const path of ['/', '/tools', '/json-tools', '/xml-tools', '/yaml-tools', '/guides']) {
      await page.goto(path);
      await expect(page.locator('astro-dev-toolbar')).toHaveCount(0);
    }
    expect(scripts.some((s) => /client\.|react/i.test(s))).toBe(false);
  });
});
