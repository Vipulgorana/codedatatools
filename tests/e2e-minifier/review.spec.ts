import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../e2e/fixtures';
import { clearAll, switchSetting } from '../support/settings';
import { switchTheme } from '../support/theme';
import { openFolded } from '../support/docs';

test('draft candidate, strict CSP, local processing, errors, reset and preferences', async ({
  page,
  context,
}, info) => {
  test.setTimeout(60_000);
  const isChromium = info.project.name.startsWith('chromium');
  if (isChromium) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  }

  const response = await page.goto('/json-minifier');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['content-security-policy']).toContain("style-src 'self'");
  await expect(page).toHaveTitle('JSON Minifier – Compress JSON Online | CodeDataTools');
  await expect(page.locator('meta[name=description]')).toHaveAttribute(
    'content',
    /Minify JSON online by removing spaces and line breaks/,
  );
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('JSON Minifier');
  await expect(page.locator('astro-dev-toolbar')).toHaveCount(0);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://codedatatools.com/json-minifier',
  );
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);

  // Documentation section order + initial-HTML expandable full error reference + zero horizontal overflow
  await openFolded(page);
  const docHeadings = await page.locator('[data-doc="tool"] article h2').allInnerTexts();
  expect(docHeadings).toEqual([
    'Smaller JSON with every digit intact',
    'How to minify JSON',
    'JSON minification examples',
    'When a one-line JSON file helps',
    'What stays the same and what changes',
    'JSON minifier errors and troubleshooting',
    'Limits and privacy',
    'Frequently asked questions',
    'References',
  ]);
  const errorDetails = page.locator('details[data-messages]');
  await expect(errorDetails).not.toHaveAttribute('open', '');
  await expect(errorDetails.locator('[data-code=JSON_INVALID_NUMBER]')).toHaveCount(1);
  await expect(errorDetails.locator('[data-code=INPUT_TOO_LARGE]')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  // All before/after JSON examples wrap cleanly within their cards without horizontal clipping
  expect(
    await page
      .locator('[data-doc="tool"] figure pre')
      .evaluateAll(
        (els) => els.length === 6 && els.every((el) => el.scrollWidth <= el.clientWidth + 1),
      ),
  ).toBe(true);
  await expect(page.locator('[data-share]')).toHaveAttribute(
    'data-share',
    'https://codedatatools.com/json-minifier',
  );
  await expect(page.getByRole('link', { name: 'Limits and privacy' })).toHaveAttribute(
    'href',
    '#validation-and-file-handling',
  );

  const auto = page.getByLabel('Update as you type');
  await expect(auto).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('cdt:ws:json-minifier'))).toBeNull();
  await switchSetting(page, 'Update as you type', false);

  const ws = page.locator('[data-workspace]');
  await expect(ws).toHaveAttribute('data-status', 'empty');

  const isNarrow = info.project.name.includes('mobile');
  const showTab = async (name: string) => {
    const tab = page.getByRole('tab', { name });
    if (
      (await tab.count()) > 0 &&
      (await tab.isVisible()) &&
      (await tab.getAttribute('aria-selected')) !== 'true'
    ) {
      await tab.click();
    }
  };
  const shot = async (name: string) => {
    // Playwright's WebKit screenshot preparation injects inline CSS to sync animations.
    // Capture reference images in Chromium. Every browser runs the same CSP and UI assertions.
    if (!isChromium) return;
    await page.screenshot({
      path: 'test-results/minifier-shots/' + info.project.name + '-' + name + '.png',
      fullPage: true,
      caret: 'initial',
    });
  };

  await shot('empty');

  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Minify JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  if (isNarrow) {
    await expect(page.getByRole('tab', { name: /^Minified (JSON|XML|CSS|SQL)$/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  }
  await expect(page.locator('[data-panel=output] .cm-content')).toContainText(
    '{"orderId":90071992547409931,"currency":"EUR","total":49.90,"items":[{"sku":"MUG-01","qty":2,"note":"gift  wrap"},{"sku":"TEE-M","qty":1,"note":null}]}',
  );
  await expect(page.locator('[data-ad-slot]')).toBeHidden();
  await shot('success-ad-unavailable');

  const copyBtn = page.getByRole('button', { name: /^Copy(,|$| )/ }).first();
  const downloadBtn = page.getByRole('button', { name: /^Download(,|$| )/ }).first();
  await expect(copyBtn).not.toHaveAttribute('aria-disabled', 'true');
  await expect(downloadBtn).not.toHaveAttribute('aria-disabled', 'true');

  if (isChromium) {
    await copyBtn.click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      '{"orderId":90071992547409931,"currency":"EUR","total":49.90,"items":[{"sku":"MUG-01","qty":2,"note":"gift  wrap"},{"sku":"TEE-M","qty":1,"note":null}]}',
    );
  }
  const [dl] = await Promise.all([page.waitForEvent('download'), downloadBtn.click()]);
  expect(dl.suggestedFilename()).toBe('minified.json');
  const dlPath = await dl.path();
  expect((await readFile(dlPath)).toString('utf8')).toBe(
    '{"orderId":90071992547409931,"currency":"EUR","total":49.90,"items":[{"sku":"MUG-01","qty":2,"note":"gift  wrap"},{"sku":"TEE-M","qty":1,"note":null}]}',
  );

  // Axe in light mode (success state)
  const lightViolations = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(lightViolations.violations.map((v) => v.id)).toEqual([]);

  await switchTheme(page, 'dark');
  await shot('dark');
  const darkViolations = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(darkViolations.violations.map((v) => v.id)).toEqual([]);
  await switchTheme(page, 'light');

  // Stale output protection: editing in manual mode marks output out of date and blocks export
  await showTab('Input JSON');
  await page.locator('[data-panel=input] .cm-content').click();
  await page.keyboard.type(' ');
  await expect(ws).toHaveAttribute('data-stale', 'true');
  await expect(copyBtn).toHaveAttribute('aria-disabled', 'true');
  await expect(downloadBtn).toHaveAttribute('aria-disabled', 'true');

  // Duplicate keys emit a warning while preserving both members
  const file = page.locator('input[type=file]');
  await file.setInputFiles({
    name: 'dup.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ "a": 1, "\\u0061": 2 }'),
  });
  await page.getByRole('button', { name: 'Minify JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(ws.getByText(/This key is used twice in the same object\./)).toBeVisible();
  await expect(page.locator('[data-panel=output] .cm-content')).toContainText(
    '{"a":1,"\\u0061":2}',
  );

  // Worker path (> 256 KiB), trailing-comma error, jump, undoable fix, Undo via History
  const worker = page.waitForEvent('worker');
  await file.setInputFiles({
    name: 'unicode.json',
    mimeType: 'application/json',
    buffer: Buffer.from(' '.repeat(300000) + '{"bad":0,}'),
  });
  await page.getByRole('button', { name: 'Minify JSON', exact: true }).click();
  await worker;
  await expect(ws).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toContainText('Error at line 1, column 300009');
  await shot('invalid');

  await page.getByRole('button', { name: /Jump to line 1, col 300009/ }).click();
  await page.getByRole('button', { name: 'Remove trailing comma' }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await showTab('Input JSON');
  await page.locator('summary', { hasText: 'Edit' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(ws).toHaveAttribute('data-status', 'dirty');
  await expect(ws).toHaveAttribute('data-stale', 'true');
  await page.getByRole('button', { name: 'Minify JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'invalid');

  // Keyboard Tab-escape check: editor focus does not trap Tab navigation
  await showTab('Input JSON');
  const inputBox = page.locator('[data-panel=input] .cm-content');
  await inputBox.focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.closest('[data-editor]') === null)).toBe(
    true,
  );

  // Auto-process preference persists only on explicit change; Reset clears session state
  await auto.check();
  await clearAll(page);
  await expect(ws).toHaveAttribute('data-status', 'empty');
  await page.reload();
  await expect(auto).toBeChecked();
  await expect(ws).toHaveAttribute('data-status', 'empty');

  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).toContain('cdt:ws:json-minifier');
  expect(stored).not.toContain('unicode');
  expect(stored).not.toContain('service');
});
