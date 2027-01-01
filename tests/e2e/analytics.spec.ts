/**
 * Google Analytics with consent (ADR-066). Analytics runs on the production host only, so these tests
 * open https://codedatatools.com and answer every request from the tested build, headers included.
 * Google's script is a stand-in that behaves like it where it matters here: it sets the two cookies
 * and reports to google-analytics.com, both only while it is not disabled.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type BrowserContext, type Page } from '@playwright/test';
import { GA_MEASUREMENT_ID, NO_ANALYTICS_TOOL_IDS } from '../../src/analytics/config';
import { startInTheme } from '../support/theme';

const SITE = 'https://codedatatools.com';
const ID = 'G-TEST123456';
const GOOGLE_SCRIPT = `
  window.__report = (host) => fetch('https://' + host + '/g/collect', { method: 'POST', mode: 'no-cors' });
  if (!window['ga-disable-${ID}']) {
    document.cookie = '_ga=GA1.1.1.1; path=/; domain=codedatatools.com';
    document.cookie = '_ga_TEST123456=GS1; path=/; domain=codedatatools.com';
    window.__report('region1.google-analytics.com');
  }`;

const test = base.extend<{ country: string; outside: string[] }>({
  /** What Cloudflare reports for the visitor; empty when it reports nothing. */
  country: ['DE', { option: true }],
  /** Every request to another host, in order. */
  outside: [
    async ({ context, baseURL, country }, use) => {
      const outside: string[] = [];
      await context.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.origin === new URL(baseURL ?? SITE).origin && url.origin !== SITE)
          return route.continue();
        if (url.origin !== SITE) {
          outside.push(url.href);
          return url.hostname === 'www.googletagmanager.com'
            ? route.fulfill({ contentType: 'text/javascript', body: GOOGLE_SCRIPT })
            : route.fulfill({ status: 204 });
        }
        if (url.pathname === '/cdn-cgi/trace')
          return country
            ? route.fulfill({ contentType: 'text/plain', body: `ip=203.0.113.1\nloc=${country}\n` })
            : route.abort();
        const response = await route.fetch({ url: `${baseURL}${url.pathname}${url.search}` });
        if (!url.pathname.endsWith('.js')) return route.fulfill({ response });
        const body = (await response.text()).replaceAll(GA_MEASUREMENT_ID, ID);
        return route.fulfill({ response, body });
      });
      await use(outside);
      // The page may still be keeping files for offline use (ADR-104) when a test ends.
      await context.unrouteAll({ behavior: 'ignoreErrors' });
    },
    { auto: true }, // without it a test would reach the live site
  ],
});

const banner = (page: Page) => page.getByRole('region', { name: 'Allow Google Analytics?' });
const cookies = async (context: BrowserContext) =>
  (await context.cookies()).map((c) => c.name).filter((name) => name.startsWith('_ga'));
/** The commands given to Google's script, as plain arrays. */
const commands = (page: Page) =>
  page.evaluate(() =>
    ((window as unknown as { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? []).map((c) =>
      Array.from(c),
    ),
  );
const results = async (page: Page) => (await commands(page)).filter((c) => c[0] === 'event');
const settled = (page: Page) => page.waitForLoadState('networkidle');

test('nothing is loaded from Google before an answer, or after a no', async ({
  page,
  context,
  outside,
}) => {
  await page.goto(`${SITE}/json-formatter`);
  await expect(banner(page)).toBeVisible();
  await expect(banner(page)).not.toBeFocused();
  await settled(page);
  expect(outside).toEqual([]);

  await banner(page).getByRole('button', { name: 'Decline' }).click();
  await expect(banner(page)).toHaveCount(0);
  await page.goto(`${SITE}/tools`);
  await settled(page);
  await expect(banner(page)).toHaveCount(0);
  expect(outside).toEqual([]);
  expect(await cookies(context)).toEqual([]);
});

test('after a yes, pages are reported without tool input or unknown parameters', async ({
  page,
  context,
  outside,
}) => {
  await page.goto(`${SITE}/json-formatter?utm_source=test&q=CANARY#CANARY`);
  await banner(page).getByRole('button', { name: 'Allow' }).click();
  await expect.poll(() => outside.length).toBe(2);
  expect(outside[0]).toBe(`https://www.googletagmanager.com/gtag/js?id=${ID}`);
  expect((await cookies(context)).sort()).toEqual(['_ga', '_ga_TEST123456']);

  await page
    .locator('[data-workspace] input[type=file]')
    .first()
    .setInputFiles({
      name: 'CANARY.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"marker":"CANARY"}'),
    });
  await page.locator('[data-action="process"]:visible').first().click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');

  const sent = await commands(page);
  expect(sent[0]).toEqual([
    'consent',
    'default',
    {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    },
  ]);
  expect(sent.map((c) => c[0])).toEqual(['consent', 'js', 'config']);
  expect(sent[2]?.[2]).toMatchObject({
    page_location: `${SITE}/json-formatter?utm_source=test`,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  expect(JSON.stringify(sent)).not.toContain('CANARY');
  expect(outside.join(' ')).not.toContain('CANARY');

  // Taking the result reports the name of the tool, once, and nothing else (ADR-126).
  await context.grantPermissions(['clipboard-write']);
  const copy = page.getByRole('button', { name: 'Copy', exact: true }).first();
  await copy.click();
  await copy.click();
  await expect.poll(() => results(page)).toHaveLength(1);
  expect(await results(page)).toEqual([
    ['event', 'tool_result', { tool: 'json-formatter', page_location: `${SITE}/json-formatter` }],
  ]);
  expect(JSON.stringify(await commands(page))).not.toContain('CANARY');

  await page.goto(`${SITE}/guides`);
  await expect.poll(() => outside.length).toBe(4);
  await expect(banner(page)).toHaveCount(0);
});

test.describe('a result counts', () => {
  test.use({ country: 'IN' });

  test('not for our sample, then once the visitor has typed something', async ({
    page,
    context,
    outside,
  }) => {
    await context.grantPermissions(['clipboard-write']);
    await page.goto(`${SITE}/json-formatter`);
    await expect.poll(() => outside.length).toBe(2);
    await page
      .getByRole('button', { name: /^(Try a )?sample$/i })
      .first()
      .click();
    await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
    const copy = page.getByRole('button', { name: 'Copy', exact: true }).first();
    await copy.click();
    await expect(page.getByText('Copied the output to the clipboard.').first()).toBeAttached();
    expect(await results(page)).toEqual([]);

    // Select all with the keyboard first: on a phone, `fill` alone can add to the sample
    // instead of replacing it.
    const input = page.locator('.cm-content').first();
    await input.click();
    await input.press('ControlOrMeta+a');
    await page.keyboard.insertText('{"marker":"CANARY"}');
    await page.locator('[data-action="process"]:visible').first().click();
    await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
    await copy.click();
    await expect.poll(() => results(page)).toHaveLength(1);
    expect(JSON.stringify(await commands(page))).not.toContain('CANARY');
  });

  test('when it is shown, in a tool with nothing to take away', async ({ page, outside }) => {
    await page.goto(`${SITE}/json-diff`);
    await expect.poll(() => outside.length).toBe(2);
    await page.locator('.cm-content').nth(0).fill('{"a":"CANARY"}');
    // A phone shows one of the two texts at a time.
    if ((page.viewportSize()?.width ?? 0) < 640)
      await page.getByRole('button', { name: /^Changed/ }).click();
    await page.locator('.cm-content').nth(1).fill('{"a":2}');
    await page.locator('[data-action="process"]:visible').first().click();
    await expect
      .poll(() => results(page))
      .toEqual([
        ['event', 'tool_result', { tool: 'json-diff', page_location: `${SITE}/json-diff` }],
      ]);
  });

  test('not after a no', async ({ page, context, outside }) => {
    await context.grantPermissions(['clipboard-write']);
    await page.addInitScript(() =>
      localStorage.setItem(
        'cdt:consent',
        JSON.stringify({ v: 1, analytics: false, t: Date.now() }),
      ),
    );
    await page.goto(`${SITE}/uuid-generator`);
    await settled(page);
    await page.getByRole('button', { name: /^Copy/ }).first().click();
    expect(await results(page)).toEqual([]);
    expect(outside).toEqual([]);
  });
});

test('the policy lets the page reach Google Analytics and no other company', async ({
  page,
  outside,
}) => {
  await page.goto(`${SITE}/json-formatter`);
  await banner(page).getByRole('button', { name: 'Allow' }).click();
  await expect.poll(() => outside.length).toBe(2);
  const blocked = await page.evaluate(() =>
    (window as unknown as { __report: (h: string) => Promise<unknown> })
      .__report('collector.example')
      .then(() => false)
      .catch(() => true),
  );
  expect(blocked).toBe(true);
  expect(outside).toHaveLength(2);
});

test('sensitive tools and the 404 page never load it, even after a yes', async ({
  page,
  outside,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('cdt:consent', JSON.stringify({ v: 1, analytics: true, t: Date.now() })),
  );
  for (const path of [...NO_ANALYTICS_TOOL_IDS, 'no-such-page']) {
    const response = await page.goto(`${SITE}/${path}`);
    await settled(page);
    expect(outside, path).toEqual([]);
    await expect(page.getByRole('button', { name: 'Privacy choices' })).toBeVisible();
    if (path === 'no-such-page') continue;
    expect(response?.headers()['content-security-policy'], path).not.toContain('google');
  }
});

test('sensitive tools do not ask', async ({ page, outside }) => {
  await page.goto(`${SITE}/jwt-decoder`);
  await settled(page);
  await expect(banner(page)).toHaveCount(0);
  expect(outside).toEqual([]);
});

test('Privacy choices withdraws consent, stops the script and deletes its cookies', async ({
  page,
  context,
  outside,
}) => {
  await page.goto(`${SITE}/tools`);
  await banner(page).getByRole('button', { name: 'Allow' }).click();
  await expect.poll(async () => (await cookies(context)).length).toBe(2);

  const choices = page.getByRole('button', { name: 'Privacy choices' });
  await choices.click();
  await expect(banner(page)).toBeFocused();
  await expect(banner(page)).toContainText('Analytics is on in this browser.');
  await page.keyboard.press('Escape');
  await expect(choices).toBeFocused();

  await choices.click();
  await banner(page).getByRole('button', { name: 'Decline' }).click();
  await expect(choices).toBeFocused();
  expect(await cookies(context)).toEqual([]);
  expect(
    await page.evaluate(
      (k) => (window as unknown as Record<string, unknown>)[k],
      `ga-disable-${ID}`,
    ),
  ).toBe(true);

  const before = outside.length;
  await page.goto(`${SITE}/guides`);
  await settled(page);
  expect(outside).toHaveLength(before);
});

test('Clear stored data on the Privacy Policy also stops analytics', async ({ page, context }) => {
  await page.goto(`${SITE}/privacy`);
  await banner(page).getByRole('button', { name: 'Allow' }).click();
  await expect.poll(async () => (await cookies(context)).length).toBe(2);
  await page.reload();
  await page.getByRole('button', { name: 'Clear stored data' }).click();
  await expect.poll(() => cookies(context)).toEqual([]);
  expect(
    await page.evaluate(
      (k) => (window as unknown as Record<string, unknown>)[k],
      `ga-disable-${ID}`,
    ),
  ).toBe(true);
});

test.describe('where no question is needed', () => {
  test.use({ country: 'IN' });

  test('analytics starts without a banner, survives a sensitive tool, and can be turned off', async ({
    page,
    context,
    outside,
  }) => {
    await page.goto(`${SITE}/tools`);
    await expect.poll(() => outside.length).toBe(2);
    await expect(banner(page)).toHaveCount(0);

    await page.goto(`${SITE}/jwt-decoder`);
    await settled(page);
    expect(outside).toHaveLength(2);
    expect(await cookies(context)).toHaveLength(2);

    await page.goto(`${SITE}/guides`);
    await expect.poll(() => outside.length).toBe(4);
    await page.getByRole('button', { name: 'Privacy choices' }).click();
    await expect(banner(page)).toContainText('Analytics is on in this browser.');
    await banner(page).getByRole('button', { name: 'Decline' }).click();
    expect(await cookies(context)).toEqual([]);

    await page.goto(`${SITE}/tools`);
    await settled(page);
    expect(outside).toHaveLength(4);
    expect(await cookies(context)).toEqual([]);
  });

  test('Global Privacy Control keeps it off', async ({ page, outside }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }),
    );
    await page.goto(`${SITE}/tools`);
    await settled(page);
    expect(outside).toEqual([]);
  });
});

test.describe('without a country', () => {
  test.use({ country: '' });
  test('the visitor is asked', async ({ page, outside }) => {
    await page.goto(`${SITE}/tools`);
    await expect(banner(page)).toBeVisible();
    await settled(page);
    expect(outside).toEqual([]);
  });
});

test('Global Privacy Control counts as a no, which the visitor can change', async ({
  page,
  outside,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }),
  );
  await page.goto(`${SITE}/tools`);
  await settled(page);
  await expect(banner(page)).toHaveCount(0);
  expect(outside).toEqual([]);
  await page.getByRole('button', { name: 'Privacy choices' }).click();
  await expect(banner(page)).toContainText('Your browser asks sites not to share your data');
  await banner(page).getByRole('button', { name: 'Allow' }).click();
  await expect.poll(() => outside.length).toBe(2);
});

test('any other host has no banner, no button and no analytics', async ({ page, baseURL }) => {
  await page.goto(`${baseURL}/tools`);
  await settled(page);
  await expect(banner(page)).toHaveCount(0);
  await expect(page.locator('[data-privacy-choices]')).toBeHidden();
});

for (const scheme of ['light', 'dark'] as const)
  test(`the banner fits a small phone and passes axe (${scheme})`, async ({ page, outside }) => {
    await startInTheme(page, scheme);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${SITE}/json-formatter`);
    await expect(banner(page)).toBeVisible();
    const box = await banner(page).boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
    expect(box?.height).toBeLessThanOrEqual(260);
    const [decline, allow] = await Promise.all(
      ['Decline', 'Allow'].map((name) => banner(page).getByRole('button', { name }).boundingBox()),
    );
    expect(allow?.width).toBeCloseTo(decline?.width ?? 0, 0);
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axe.violations).toEqual([]);
    // The end of the page can be scrolled out from under the banner.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const choices = await page.locator('[data-privacy-choices]').boundingBox();
    const top = (await banner(page).boundingBox())?.y ?? 0;
    expect((choices?.y ?? 0) + (choices?.height ?? 0)).toBeLessThanOrEqual(top);
    expect(outside).toEqual([]);
  });
