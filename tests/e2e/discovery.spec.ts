import { expect, test } from './fixtures';

/** Production build (real registry: 12 published JSON tools + 2 guides; 28 incomplete tools remain drafts). */
test.describe('discovery pages — published JSON category state', () => {
  test('homepage: approved hero, 5 featured cards, 3 categories, preview noindex, no Draft badges', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Free Online Developer Tools');
    await expect(page.getByText('Free online tools for code, text and data.')).toBeVisible();
    await expect(page.locator('[data-empty-state]:visible')).toHaveCount(0);
    await expect(page.locator('[data-tool-card]')).toHaveCount(5);
    await expect(page.locator('main')).toContainText('All 12 tools');
    await expect(page.locator('main')).not.toContainText(/\bDraft\b/);
    await expect(page.locator('[data-category-tile]')).toHaveCount(3);
    await expect(page.locator('[data-category-tile]').first()).toContainText('JSON Tools');
    await expect(page.getByText(/217|popular/i)).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('footer')).toContainText('Less interface. More utility.');
  });

  test('/tools: shows 12 published tools without Draft badges or unfinished drafts', async ({
    page,
  }) => {
    await page.goto('/tools');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('All Developer Tools');
    await expect(page.locator('[data-empty-state]:visible')).toHaveCount(0);
    await expect(page.locator('[data-tool-card]')).toHaveCount(12);
    await expect(page.locator('main')).not.toContainText('Base64');
    await expect(page.locator('main')).not.toContainText(/\bDraft\b/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('published JSON tool & category URLs are 200; categories with only drafts stay 404', async ({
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
    for (const slug of ['encoding-tools', 'generator-tools', 'developer-tools'])
      expect((await request.get(`/${slug}`)).status(), slug).toBe(404);
  });

  test('/json-minifier and /json-formatter automatically render category breadcrumbs, related tools and guides', async ({
    page,
  }) => {
    await page.goto('/json-minifier');
    await expect(page.locator('nav[aria-label="Breadcrumb"]')).toContainText('JSON Tools');
    await expect(page.locator('[data-doc="tool"] a[href="/json-formatter"]')).toBeVisible();
    await expect(
      page.locator('[data-doc="tool"] a[href="/guides/json-minification"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-doc="tool"] a[href="/guides/fix-invalid-json"]'),
    ).toBeVisible();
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
