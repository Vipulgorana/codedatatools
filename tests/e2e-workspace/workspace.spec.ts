import { readFile } from 'node:fs/promises';
import { expect, test } from '../e2e/fixtures';
import type { Page } from '@playwright/test';
import {
  badge,
  boxOf,
  btn,
  input,
  open,
  outputText,
  setInput,
  showInput,
  showOutput,
  workspace,
} from './helpers';
import { switchSetting } from '../support/settings';
import { startInTheme, switchTheme } from '../support/theme';

/** Undo, Redo, Wrap and Find of the input are in its Edit menu. */
async function openEdit(page: Page) {
  const menu = page.locator('[data-panel="input"] details').filter({ hasText: 'Edit' });
  if ((await menu.getAttribute('open')) === null) await menu.locator('summary').click();
}

test.describe('states and processing', () => {
  test('empty → success with real byte stats, in a worker, under the production CSP', async ({
    page,
  }) => {
    await open(page, '?mode=worker&debounce=50');
    await expect(workspace(page)).toHaveAttribute('data-status', 'empty');
    await expect(btn(page, /Process/)).toHaveAttribute('aria-disabled', 'true');

    await setInput(page, 'héllo   world');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    expect(await outputText(page)).toBe('héllo world');
    const stats = page.locator('[data-stats]');
    await expect(stats).toContainText('Input:15 B'.replace('15', '14'));
    await expect(stats).toContainText('Output:12 B');
    // Savings are for minifiers, and the time only appears when it is long enough to notice.
    await expect(stats).not.toContainText(/Saved|Time/);
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __cdtFixture: { workersCreated: number } }).__cdtFixture
            .workersCreated,
      ),
    ).toBe(1);
  });

  test('manual mode: dirty until Process, then success', async ({ page }) => {
    await open(page, '?debounce=50');
    await switchSetting(page, 'Update as you type', false);
    await setInput(page, 'a   b');
    await expect(workspace(page)).toHaveAttribute('data-status', 'dirty');
    await expect(badge(page)).toContainText(/Edited|Unprocessed|Ready/i);
    expect(await outputText(page)).toBe('');
    await btn(page, /Process/).click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    expect(await outputText(page)).toBe('a b');
  });

  test('invalid input shows an error with a line/column jump and an undoable fix; no export', async ({
    page,
  }) => {
    await open(page, '?debounce=50');
    await setInput(page, 'ok\n  @@invalid');
    await expect(workspace(page)).toHaveAttribute('data-status', 'invalid');
    await expect(page.getByRole('alert')).toContainText(/line 2/i);
    await showOutput(page);
    await expect(btn(page, 'Copy')).toHaveAttribute('aria-disabled', 'true');
    await showOutput(page);
    await expect(btn(page, 'Download')).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: /Remove @@invalid/ }).click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await showInput(page);
    await openEdit(page);
    await btn(page, 'Undo').click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'invalid');
  });

  test('warnings do not block output', async ({ page }) => {
    await open(page, '?debounce=50');
    await setInput(page, 'x @@warn y');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await expect(page.getByText(/produces a warning/)).toBeVisible();
    expect(await outputText(page)).toBe('x @@warn y');
  });

  test('cancel during a slow run → cancelled, worker terminated, nothing exportable', async ({
    page,
  }) => {
    await open(page, '?debounce=50');
    await setInput(page, 'slow @@delay:5000');
    await expect(workspace(page)).toHaveAttribute('data-status', 'processing');
    await btn(page, 'Cancel').click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'cancelled');
    await showOutput(page);
    await expect(btn(page, 'Copy')).toHaveAttribute('aria-disabled', 'true');
    const c = await page.evaluate(
      () =>
        (window as unknown as { __cdtFixture: { workersTerminated: number } }).__cdtFixture
          .workersTerminated,
    );
    expect(c).toBeGreaterThanOrEqual(1);
  });

  test('a run exceeding the timeout fails with TIMEOUT and the next run recovers', async ({
    page,
  }) => {
    await open(page, '?debounce=50&timeout=400');
    await setInput(page, 'x @@delay:3000');
    await expect(workspace(page)).toHaveAttribute('data-status', 'failed');
    await expect(page.getByRole('alert')).toContainText(/longer than/);
    await setInput(page, 'fine   again');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    expect(await outputText(page)).toBe('fine again');
  });

  test('engine exception and worker crash both fail safely and recover', async ({ page }) => {
    await open(page, '?debounce=50');
    await setInput(page, 'a @@throw');
    await expect(workspace(page)).toHaveAttribute('data-status', 'failed');
    await setInput(page, 'a @@crash');
    await expect(workspace(page)).toHaveAttribute('data-status', 'failed');
    await showOutput(page);
    await expect(btn(page, 'Copy')).toHaveAttribute('aria-disabled', 'true');
    await setInput(page, 'ok   now');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    expect(await outputText(page)).toBe('ok now');
  });

  test('DELAYED-RESPONSE REGRESSION: an older slow run never overwrites newer output', async ({
    page,
  }) => {
    await open(page, '?debounce=50');
    await setInput(page, 'OLD @@delay:1500');
    await expect(workspace(page)).toHaveAttribute('data-status', 'processing');
    await setInput(page, 'NEW   value');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await page.waitForTimeout(1800); // well past when the old run would have finished
    expect(await outputText(page)).toBe('NEW value');
    await expect(workspace(page)).toHaveAttribute('data-stale', 'false');
  });

  test('stale output cannot be copied or downloaded after an edit', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, '?debounce=50');
    await switchSetting(page, 'Update as you type', false);
    await setInput(page, 'one   two');
    await btn(page, /Process/).click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await showOutput(page);
    await expect(btn(page, 'Copy')).not.toHaveAttribute('aria-disabled', 'true');
    await showInput(page);
    await input(page).click();
    await page.keyboard.type('x');
    await expect(workspace(page)).toHaveAttribute('data-stale', 'true');
    await showOutput(page);
    await expect(btn(page, 'Copy')).toHaveAttribute('aria-disabled', 'true');
    await showOutput(page);
    await expect(btn(page, 'Download')).toHaveAttribute('aria-disabled', 'true');
    await showOutput(page);
    await btn(page, 'Copy').click({ force: true });
    expect(await page.evaluate(() => navigator.clipboard.readText())).not.toBe('one two');
  });

  test('options re-run processing', async ({ page }) => {
    await open(page, '?debounce=50');
    await setInput(page, 'é');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await switchSetting(page, 'Escape non-ASCII characters');
    await expect.poll(() => outputText(page)).toBe('\\u00e9');
  });
});

test.describe('input handling', () => {
  test('copy writes exactly the output; download saves the exact bytes', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, '?debounce=50');
    await setInput(page, 'a   b\n\n c');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await showOutput(page);
    await btn(page, 'Copy').click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('a b c');
    await showOutput(page);
    const [dl] = await Promise.all([page.waitForEvent('download'), btn(page, 'Download').click()]);
    expect(dl.suggestedFilename()).toBe('fixture-output.txt');
    const path = await dl.path();
    expect((await readFile(path)).toString('utf8')).toBe('a b c');
  });

  test('clipboard failure on paste shows guidance and keeps the input untouched', async ({
    page,
  }) => {
    await open(page);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          readText: () => Promise.reject(new Error('denied')),
          writeText: () => Promise.reject(new Error('denied')),
        },
        configurable: true,
      });
    });
    await setInput(page, 'keep me');
    await showInput(page);
    await btn(page, 'Paste').click();
    await expect(page.locator('[data-notice]')).toContainText(/clipboard|paste/i);
    await expect(input(page)).toContainText('keep me');
  });

  test('upload: valid UTF-8 (BOM stripped), invalid UTF-8 and oversized files', async ({
    page,
  }) => {
    await open(page, '?debounce=50&hard=200');
    const file = page.getByLabel(/Upload a file into/);
    await file.setInputFiles({
      name: 'a.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from([0xef, 0xbb, 0xbf, ...Buffer.from('hi   there')]),
    });
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    expect(await outputText(page)).toBe('hi there');

    await file.setInputFiles({
      name: 'bad.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from([0x61, 0xff, 0x62]),
    });
    await expect(page.locator('[data-notice], [role="alert"]').first()).toContainText(/UTF-8/);
    await showInput(page);
    await expect(input(page)).toContainText('hi   there'); // unchanged

    await file.setInputFiles({
      name: 'big.txt',
      mimeType: 'text/plain',
      buffer: Buffer.alloc(500, 0x61),
    });
    await expect(page.locator('[data-notice], [role="alert"]').first()).toContainText(
      'This tool takes files up to 200 B.',
    );
    await showInput(page);
    await expect(input(page)).toContainText('hi   there');
  });

  test('sample, clear, undo/redo, wrap and expand controls work', async ({ page }) => {
    await open(page, '?debounce=50');
    await showInput(page);
    await btn(page, 'Sample').click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await showInput(page);
    await btn(page, 'Clear').click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'empty');
    await showInput(page);
    await openEdit(page);
    await btn(page, 'Undo').click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await showInput(page);
    await openEdit(page);
    await btn(page, 'Redo').click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'empty');
    await openEdit(page);
    const wrap = page.locator('[data-panel="input"]').getByRole('button', { name: 'Wrap' });
    await wrap.click();
    await expect(wrap).toHaveAttribute('aria-pressed', 'true');
    // The output's menu is there once there is a result.
    await showInput(page);
    await openEdit(page);
    await btn(page, 'Undo').click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await showOutput(page);
    await page.locator('[data-panel="output"] summary', { hasText: 'More' }).click();
    const expand = btn(page, 'Enlarge');
    await expand.click();
    await expect(btn(page, 'Shrink')).toHaveAttribute('aria-pressed', 'true');
  });

  test('oversized input above the soft limit pauses auto-processing until Process is pressed', async ({
    page,
  }) => {
    await open(page, '?debounce=50&soft=40');
    await setInput(page, 'x'.repeat(100));
    await expect(page.getByText(/to update the result/)).toBeVisible();
    await btn(page, /Process/).click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  });
});

test.describe('worker threshold and inline path', () => {
  test('mixed mode: small inputs run inline (no worker), large ones in a worker', async ({
    page,
  }) => {
    await open(page, '?mode=mixed&threshold=20&debounce=50');
    const created = () =>
      page.evaluate(
        () =>
          (window as unknown as { __cdtFixture: { workersCreated: number } }).__cdtFixture
            .workersCreated,
      );
    await setInput(page, 'tiny   input');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    expect(await created()).toBe(0);
    await setInput(page, 'a much   longer input than twenty bytes');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    expect(await created()).toBe(1);
  });
});

test.describe('themes', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`editor colours follow the ${scheme} theme live`, async ({ page }) => {
      await startInTheme(page, scheme);
      await open(page);
      const bg = () =>
        input(page).evaluate(
          (el) => getComputedStyle(el.closest('.cm-editor') ?? el).backgroundColor,
        );
      const first = await bg();
      await switchTheme(page, scheme === 'light' ? 'dark' : 'light');
      await expect.poll(bg).not.toBe(first);
    });
  }
});

test.describe('layout, a11y and privacy', () => {
  test('ad slot is inactive and sits below the whole workspace; docs render below', async ({
    page,
  }) => {
    await open(page);
    const ad = page.locator('[data-ad-slot]');
    await expect(ad).toHaveCount(1);
    await expect(ad).toBeHidden();
    const wsBox = await boxOf(workspace(page));
    const docs = await boxOf(page.getByRole('heading', { name: 'About this fixture' }));
    expect(docs.y).toBeGreaterThan(wsBox.y + wsBox.height);
    const order = await page.evaluate(() => {
      const w = document.querySelector('[data-workspace]');
      const a = document.querySelector('[data-ad-slot]');
      return !!w && !!a && !!(w.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(order).toBe(true);
  });

  test('splitter is keyboard operable and exposes its value', async ({ page }) => {
    test.skip(test.info().project.name === 'mobile', 'the splitter exists only at lg+');
    await open(page);
    const sep = page.getByRole('separator', { name: /Resize/ });
    const before = Number(await sep.getAttribute('aria-valuenow'));
    await sep.focus();
    await page.keyboard.press('ArrowRight');
    expect(Number(await sep.getAttribute('aria-valuenow'))).toBeGreaterThan(before);
    await page.keyboard.press('Home');
    expect(Number(await sep.getAttribute('aria-valuenow'))).toBe(
      Number(await sep.getAttribute('aria-valuemin')),
    );
  });

  test('mobile: input/output tabs with arrow-key navigation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '?debounce=50');
    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(2);
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    await tabs.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toBeVisible();
  });

  test('no horizontal page scroll at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('user content is never persisted and never sent anywhere', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (r) =>
      requests.push(r.method() + ' ' + r.url() + ' ' + (r.postData() ?? '')),
    );
    await open(page, '?debounce=50');
    await setInput(page, 'SECRET-CANARY-12345');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    const storage = await page.evaluate(
      () =>
        JSON.stringify({ ...localStorage }) +
        JSON.stringify({ ...sessionStorage }) +
        document.cookie,
    );
    expect(storage).not.toContain('SECRET-CANARY');
    expect(requests.filter((r) => r.includes('SECRET-CANARY'))).toEqual([]);
    expect(requests.filter((r) => !r.startsWith('GET'))).toEqual([]);
    const idb = await page.evaluate(async () => ((await indexedDB.databases?.()) ?? []).length);
    expect(idb).toBe(0);
  });

  test('production CSP headers are served with the page', async ({ page }) => {
    const res = await page.goto('/dev/workspace');
    const csp = res?.headers()['content-security-policy'] ?? '';
    expect(csp).not.toBe('');
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("style-src 'self'");
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`axe: no WCAG 2.2 A/AA violations in success and invalid states (${scheme})`, async ({
      page,
    }) => {
      const { default: AxeBuilder } = await import('@axe-core/playwright');
      await startInTheme(page, scheme);
      await open(page, '?debounce=50');
      const scan = async () =>
        (
          await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze()
        ).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`);
      expect(await scan()).toEqual([]);
      await setInput(page, 'a   b @@warn');
      await expect(workspace(page)).toHaveAttribute('data-status', 'success');
      expect(await scan()).toEqual([]);
      await setInput(page, '@@invalid');
      await expect(workspace(page)).toHaveAttribute('data-status', 'invalid');
      expect(await scan()).toEqual([]);
    });
  }
});
