import AxeBuilder from '@axe-core/playwright';
import {
  test as base,
  chromium,
  expect,
  type BrowserContext,
  type Page,
  type Worker,
} from '@playwright/test';
import { resolve } from 'node:path';

const SITE = 'http://localhost:8801';
const EXTENSION = resolve('dist-extension/e2e');

const test = base.extend<{ context: BrowserContext; worker: Worker; id: string }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires the first argument to be a pattern
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      // E2E_CHROMIUM names an installed Chromium; the headless shell cannot run extensions.
      ...(process.env['E2E_CHROMIUM']
        ? { executablePath: process.env['E2E_CHROMIUM'] }
        : { channel: 'chromium' }),
      viewport: { width: 1280, height: 800 },
      args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
    });
    await use(context);
    await context.close();
  },
  worker: async ({ context }, use) => {
    await use(context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker')));
  },
  id: async ({ worker }, use) => {
    await use(new URL(worker.url()).host);
  },
});

/** A page of another site, with `html` as its body. */
async function otherSite(context: BrowserContext, html: string): Promise<Page> {
  const page = await context.newPage();
  await page.route('http://localhost:9/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: `<!doctype html><body>${html}` }),
  );
  await page.goto('http://localhost:9/');
  return page;
}

/** Chooses a menu item the way the browser reports it; the menu itself belongs to the browser. */
async function choose(
  context: BrowserContext,
  worker: Worker,
  menuItemId: string,
  selectionText: string,
): Promise<Page> {
  const opened = context.waitForEvent('page');
  await worker.evaluate(
    async ([item, text]) => {
      type Api = {
        tabs: { query(q: object): Promise<unknown[]> };
        contextMenus: { onClicked: { dispatch(...args: unknown[]): void } };
      };
      const { tabs, contextMenus } = (globalThis as unknown as { chrome: Api }).chrome;
      const [tab] = await tabs.query({ active: true, lastFocusedWindow: true });
      contextMenus.onClicked.dispatch(
        { menuItemId: item, selectionText: text, frameId: 0, editable: false },
        tab,
      );
    },
    [menuItemId, selectionText] as const,
  );
  const page = await opened;
  await page.waitForLoadState('domcontentloaded');
  return page;
}

const stored = (worker: Worker, area: 'local' | 'session') =>
  worker.evaluate(
    (name) =>
      (
        globalThis as unknown as {
          chrome: { storage: Record<string, { get(): Promise<Record<string, unknown>> }> };
        }
      ).chrome.storage[name]?.get(),
    area,
  );
const selection = (page: Page) => page.locator('[data-selection]');
const input = (page: Page) => page.locator('[data-panel="input"] .cm-content');

const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
const TOKEN = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'canary-7' })}.c2lnbmF0dXJl`;

test('a selected token opens decoded, and leaves no trace outside the page', async ({
  context,
  worker,
}) => {
  const requests: string[] = [];
  context.on('request', (r) => requests.push(r.url() + (r.postData() ?? '')));
  const source = await otherSite(context, `<p>Authorization: Bearer ${TOKEN}</p>`);
  await source.locator('p').selectText();
  const page = await choose(context, worker, 'jwt-decoder', 'unused');

  await expect(page).toHaveURL(`${SITE}/jwt-decoder`);
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-panel="output"]')).toContainText('canary-7');
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-stale', 'false');
  await expect(input(page)).toHaveText(TOKEN);
  await expect(selection(page)).toContainText('Filled in from the text you selected.');

  const middle = TOKEN.slice(40, 60);
  expect(requests.filter((r) => r.includes(middle))).toEqual([]);
  expect(JSON.stringify(await stored(worker, 'session'))).toBe('{}');
  expect(JSON.stringify(await stored(worker, 'local'))).not.toContain(middle);
  const kept = await page.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }, history.state]),
  );
  expect(kept).not.toContain(middle);

  const results = await new AxeBuilder({ page }).include('[data-workspace]').analyze();
  expect(results.violations).toEqual([]);

  await page.getByRole('button', { name: 'Clear', exact: true }).first().click();
  await expect(selection(page)).toHaveCount(0);

  await page.reload();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'empty');
  await expect(selection(page)).toHaveCount(0);
});

test('line breaks survive, and each action reaches its tool', async ({ context, worker }) => {
  const source = await otherSite(context, '<textarea>{"a":\n[1,\n2]}</textarea>');
  await source.locator('textarea').selectText();
  const json = await choose(context, worker, 'json-formatter', '{"a": [1, 2]}');
  await expect(json.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(json.locator('[data-panel="input"] .cm-line')).toHaveCount(3);
  await expect(selection(json)).toBeVisible();

  const plain = await otherSite(context, '<p>nothing selected</p>');
  for (const [id, text, result] of [
    ['base64-decoder', 'Y2FuYXJ5', 'canary'],
    ['url-decoder', 'a%20canary', 'a canary'],
  ] as const) {
    await plain.bringToFront();
    const page = await choose(context, worker, id, text);
    await expect(page.locator('[data-panel="output"]')).toContainText(result);
    await expect(selection(page)).toBeVisible();
  }
  await plain.bringToFront();
  const time = await choose(context, worker, 'unix-timestamp-converter', ' 86400 ');
  await expect(time.locator('#fc-value')).toHaveValue('86400');
  await expect(time.locator('[data-workspace]')).toContainText('1970-01-02T00:00:00');
  await expect(selection(time)).toBeVisible();
  const results = await new AxeBuilder({ page: time }).include('[data-workspace]').analyze();
  expect(results.violations).toEqual([]);
  await time.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(time.locator('#fc-value')).toHaveValue('');
});

test('a selection that cannot be read asks for a paste', async ({ context, worker }) => {
  await otherSite(context, '<p>nothing selected</p>');
  const jwt = await choose(context, worker, 'jwt-decoder', '');
  await expect(selection(jwt)).toContainText('The selected text could not be read.');
  await expect(input(jwt)).toBeFocused();
  await jwt.keyboard.insertText(TOKEN);
  await expect(selection(jwt)).toHaveCount(0);

  const time = await choose(context, worker, 'unix-timestamp-converter', '');
  await expect(selection(time)).toContainText('could not be read');
});

test('a page opened by hand gets nothing, even while a text waits for another tab', async ({
  context,
  worker,
}) => {
  await worker.evaluate(() =>
    (
      globalThis as unknown as {
        chrome: { storage: { session: { set(v: object): Promise<void> } } };
      }
    ).chrome.storage.session.set({ 'tab-999999': { slug: 'jwt-decoder', text: 'canary' } }),
  );
  const page = await context.newPage();
  await page.goto(`${SITE}/jwt-decoder`);
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'empty');
  await expect(selection(page)).toHaveCount(0);
});

test('the popup searches, opens tools in a tab and shows the stars of the site', async ({
  context,
  id,
  worker,
}) => {
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 480, height: 560 });
  const errors: string[] = [];
  popup.on('pageerror', (e) => errors.push(e.message));
  await popup.goto(`chrome-extension://${id}/popup.html`);
  await expect(popup.getByRole('combobox')).toBeFocused();
  await expect(popup.getByRole('combobox')).toHaveAttribute('placeholder', /^Search \d+ tools/);
  const featured = popup.getByRole('group', { name: 'Featured tools' }).getByRole('option');
  await expect(featured).toHaveCount(6);
  await expect(featured.first()).toHaveAttribute('aria-selected', 'true');
  await expect(popup.locator('#extra')).toContainText('right-click it');
  // Nothing is cut off before the first scroll.
  expect(await popup.locator('main').evaluate((m) => m.scrollHeight <= m.clientHeight)).toBe(true);
  expect((await new AxeBuilder({ page: popup }).analyze()).violations).toEqual([]);

  await popup.keyboard.type('jwt');
  const options = popup.getByRole('option');
  await expect(options.first()).toContainText('JWT Decoder');
  await popup.keyboard.press('ArrowDown');
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(popup.getByRole('combobox')).toHaveAttribute('aria-activedescendant', 'option-1');
  await popup.keyboard.press('ArrowUp');
  expect((await new AxeBuilder({ page: popup }).analyze()).violations).toEqual([]);

  const opened = context.waitForEvent('page');
  // The popup closes itself, sometimes before the key press is reported back.
  await popup.keyboard.press('Enter').catch(() => undefined);
  const tool = await opened;
  await expect(tool).toHaveURL(`${SITE}/jwt-decoder`);
  const favorites = async () => (await stored(worker, 'local'))?.['cdt:favorites'];
  // The page sends its list, still empty, right after it starts to listen for clicks on stars.
  await expect.poll(favorites).toBeDefined();
  await tool.locator('[data-favorite-toggle="jwt-decoder"]').first().click();
  await expect.poll(favorites).toContain('jwt-decoder');

  const again = await context.newPage();
  await again.goto(`chrome-extension://${id}/popup.html`);
  await expect(again.getByRole('group', { name: 'Recently used' })).toContainText('JWT Decoder');
  await expect(again.getByRole('group', { name: 'Favorites' })).toContainText('JWT Decoder');
  // The tool above is not repeated among the featured ones, which fill the rest of the view.
  await expect(again.getByRole('option')).toHaveCount(6);
  await expect(again.getByRole('group', { name: 'Featured tools' })).not.toContainText(
    'JWT Decoder',
  );
  await again.getByRole('button', { name: 'Clear history' }).click();
  await expect(again.getByRole('group', { name: 'Recently used' })).toHaveCount(0);
  await expect(again.getByRole('group', { name: 'Favorites' })).toBeVisible();

  await again.getByRole('combobox').fill('zzzz');
  await expect(again.locator('#extra')).toContainText('No tools match “zzzz”.');
  await expect(again.getByRole('link', { name: 'See all tools' })).toHaveAttribute(
    'href',
    `${SITE}/tools`,
  );
  expect(errors).toEqual([]);
});

/** Whether the menu entry exists: the browser refuses to update one that does not. */
const inMenu = (worker: Worker, item: string) =>
  worker.evaluate(
    (id) =>
      (
        globalThis as unknown as {
          chrome: { contextMenus: { update(id: string, v: object): Promise<void> } };
        }
      ).chrome.contextMenus
        .update(id, {})
        .then(
          () => true,
          () => false,
        ),
    item,
  );

test('settings are kept and change the menu and the popup', async ({ context, id, worker }) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${id}/options.html`);
  const url = page.getByRole('switch', { name: 'Decode URL' });
  await expect(url).toBeChecked();
  await expect.poll(() => inMenu(worker, 'url-decoder')).toBe(true);
  await url.uncheck();
  await expect.poll(() => inMenu(worker, 'url-decoder')).toBe(false);
  await expect.poll(() => inMenu(worker, 'jwt-decoder')).toBe(true);
  await page.getByText('Dark', { exact: true }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.reload();
  await expect(url).not.toBeChecked();
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  expect(await stored(worker, 'local')).toEqual({ 'menu-hidden': ['url-decoder'] });

  await page.goto(`chrome-extension://${id}/popup.html`);
  await expect(page.locator('html')).toHaveClass('dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(11, 15, 20)');
});
