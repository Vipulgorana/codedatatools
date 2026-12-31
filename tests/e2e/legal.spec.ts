import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { startInTheme } from '../support/theme';

/** Section links that worked before the sections were renamed (2026-12-22), in page order. */
const OLD_ANCHORS = {
  '/privacy': [
    'what-you-put-in-a-tool',
    'see-for-yourself',
    'what-stays-in-your-browser',
    'what-cloudflare-sees',
    'google-analytics', // added 2026-12-24 (ADR-066)
    'if-you-email-us',
    'ads-analytics-and-selling-data',
    'your-rights',
    'children',
    'who-is-responsible',
  ],
  '/terms': [
    'using-the-tools',
    'where-results-can-surprise-you',
    'passwords-and-other-secrets',
    'things-we-ask-you-not-to-do',
    'when-the-site-is-down',
    'no-warranty',
    'liability',
    'who-owns-what',
    'law-and-changes',
  ],
};
const MARKER = 'CANARY7f3a';

for (const [path, anchors] of Object.entries(OLD_ANCHORS)) {
  test.describe(path, () => {
    test('old section links open the matching section below the header', async ({ page }) => {
      await page.goto(path);
      const order = await page
        .locator('.cdt-legal h2')
        .evaluateAll((all) => all.map((h) => h.querySelector('span')?.id ?? h.id));
      expect(order).toEqual(anchors);
      for (const id of anchors.slice(0, 4)) {
        await page.goto(`${path}#${id}`);
        const heading = page.locator(`h2#${id}, h2:has(#${id})`);
        await expect(heading).toBeInViewport();
        const header = (await page.locator('header').first().boundingBox())?.height ?? 0;
        expect((await heading.boundingBox())?.y).toBeGreaterThanOrEqual(header);
      }
    });

    test('loads no editor, workspace or third-party code', async ({ page }) => {
      const scripts: string[] = [];
      page.on('response', async (r) => {
        if (r.url().endsWith('.js')) scripts.push(await r.text().catch(() => ''));
      });
      await page.goto(path, { waitUntil: 'networkidle' });
      expect(scripts.length).toBeGreaterThan(0);
      expect(scripts.join('')).not.toMatch(/react-dom|CodeMirror|cm-editor|new Worker/);
    });

    for (const colorScheme of ['light', 'dark'] as const)
      test(`reflows from 320 to 1440 px and passes axe (${colorScheme})`, async ({ page }) => {
        await startInTheme(page, colorScheme);
        for (const width of [320, 375, 390, 768, 1024, 1280, 1440]) {
          await page.setViewportSize({ width, height: 800 });
          await page.goto(path);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
          if (width !== 320 && width !== 1280) continue;
          const axe = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze();
          expect(axe.violations, `${width}px`).toEqual([]);
        }
      });

    test('the table scrolls inside its own box with the keyboard', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      const region = page.getByRole('region', { name: /storage keys|tool behavior/ });
      await region.focus();
      await expect(region).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      expect(await region.locator('th').count()).toBe(4);
    });
  });
}

test('the contents list marks the section in view', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the list is not beside the text on a phone');
  await page.goto('/terms#liability');
  test.skip(
    !(await page.evaluate(() => CSS.supports('scroll-target-group: auto'))),
    'no browser support: the list stays a plain list of links',
  );
  const weight = (name: string) =>
    page
      .getByRole('navigation', { name: 'Sections' })
      .getByRole('link', { name })
      .evaluate((a) => getComputedStyle(a).fontWeight);
  await expect.poll(() => weight('Limitation of liability')).toBe('600');
  expect(await weight('Using the tools')).toBe('400');
});

test('links to sections of the About, Contact, Privacy and Terms pages have a target', async ({
  page,
}) => {
  const paths = ['/about', '/contact', '/privacy', '/terms'];
  const links = new Set<string>();
  for (const path of paths) {
    await page.goto(path);
    const hrefs = await page
      .locator('main a[href*="#"]')
      .evaluateAll((all) => (all as HTMLAnchorElement[]).map((a) => a.pathname + a.hash));
    for (const href of hrefs) if (paths.includes(href.split('#')[0] ?? '')) links.add(href);
  }
  expect([...links]).toContain('/about#built-with-open-source');
  expect([...links]).toContain('/contact#reporting-a-security-problem');
  for (const link of links) {
    const [path = '', id = ''] = link.split('#');
    await page.goto(path);
    expect(await page.locator(`[id="${id}"]`).count(), link).toBe(1);
  }
});

test('blocked storage is not reported as empty', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    }),
  );
  await page.goto('/privacy');
  const panel = page.locator('[data-stored-here]');
  await expect(panel.getByRole('status')).toContainText('blocks access to storage');
  await expect(panel.getByRole('button')).toHaveCount(0);
});

test('Clear favorites and Clear history remove the keys the policy names', async ({ page }) => {
  await page.goto('/json-diff');
  await page.evaluate(() => localStorage.setItem('cdt:favorites', '{"v":1,"ids":["json-diff"]}'));
  await page.goto('/');
  await page.locator('[data-hero-search]').click();
  await page.getByRole('button', { name: 'Clear history' }).click();
  await page.getByRole('button', { name: 'Clear favorites' }).click();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

// The Privacy Policy says that Share passes on the address of the page and nothing else.
for (const native of [true, false])
  test(`Share sends only the page address (${native ? 'share menu' : 'clipboard'})`, async ({
    page,
  }) => {
    await page.addInitScript((hasShare) => {
      const shared: unknown[] = [];
      Object.assign(window, { __shared: shared });
      const record = async (data: unknown) => void shared.push(data);
      // The share menu is for touch screens; a computer copies the link (ADR-124).
      const real = window.matchMedia.bind(window);
      window.matchMedia = (query) =>
        query === '(pointer: coarse)'
          ? (Object.assign(new EventTarget(), { matches: hasShare }) as MediaQueryList)
          : real(query);
      Object.defineProperty(navigator, 'share', { value: hasShare ? record : undefined });
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: record } });
    }, native);
    const sent: string[] = [];
    page.on('request', async (r) => {
      sent.push(`${r.url()} ${JSON.stringify(await r.allHeaders())} ${r.postData() ?? ''}`);
    });
    await page.goto('/json-formatter');
    await page
      .locator('[data-workspace] input[type=file]')
      .first()
      .setInputFiles({
        name: `${MARKER}.json`,
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({ marker: MARKER })),
      });
    await page.locator('[data-action="process"]:visible').first().click();
    await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
    await page.locator('[data-share]').click();
    const url = 'https://codedatatools.com/json-formatter';
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __shared: unknown[] }).__shared))
      .toEqual([native ? { url } : url]);
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.filter((request) => request.includes(MARKER))).toEqual([]);
  });
