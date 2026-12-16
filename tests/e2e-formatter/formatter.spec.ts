import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../e2e/fixtures';

test('draft candidate, strict CSP, indentation options, errors, limits, reset and prefs', async ({
  page,
  context,
}, info) => {
  test.setTimeout(60_000);
  const isChromium = info.project.name.startsWith('chromium');
  if (isChromium) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  }

  const response = await page.goto('/json-formatter');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['content-security-policy']).toContain("style-src 'self'");
  await expect(page).toHaveTitle('JSON Formatter Online – Beautify JSON | CodeDataTools');
  await expect(page.locator('meta[name=description]')).toHaveAttribute(
    'content',
    /Format, beautify and indent JSON locally/,
  );
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('JSON Formatter');
  await expect(
    page.getByText('Format, beautify and validate JSON without changing its values or key order.'),
  ).toBeVisible();
  if (!info.project.name.includes('mobile')) {
    await expect(page.locator('header [data-search-open="all"]').first()).toContainText(
      'Search tools...',
    );
  }
  await expect(page.locator('astro-dev-toolbar')).toHaveCount(0);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://codedatatools.com/json-formatter',
  );
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);

  // Documentation section order, error reference in initial HTML, non-clipping examples, related links
  const docHeadings = await page.locator('[data-doc="tool"] h2').allInnerTexts();
  expect(docHeadings).toEqual([
    'What does JSON Formatter do?',
    'How to use JSON Formatter',
    'Examples',
    'Options',
    'Common use cases',
    'Formatting options and data preservation',
    'Token preservation vs. identical source text',
    'Limits and resource protection',
    'Common errors and troubleshooting',
    'Frequently asked questions',
    'Related tools & guides',
    'Technical references',
  ]);
  const errorDetails = page.locator('[aria-label="Full error and warning code reference"] details');
  await expect(errorDetails).not.toHaveAttribute('open', '');
  await expect(errorDetails).toContainText('OUTPUT_TOO_LARGE');
  await expect(errorDetails).toContainText('INPUT_TOO_DEEP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  expect(
    await page
      .locator('[data-doc="tool"] figure pre')
      .evaluateAll(
        (els) => els.length === 6 && els.every((el) => el.scrollWidth <= el.clientWidth + 1),
      ),
  ).toBe(true);
  await expect(page.locator('[data-share]')).toHaveAttribute(
    'data-share',
    'https://codedatatools.com/json-formatter',
  );
  await expect(page.locator('[data-doc="tool"] a[href="/json-minifier"]')).toBeVisible();
  await expect(page.locator('[data-doc="tool"] a[href="/guides/json-minification"]')).toBeVisible();

  const auto = page.getByLabel('Auto-process on input');
  await expect(auto).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('cdt:ws:json-formatter'))).toBeNull();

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
    if (!isChromium) return;
    await page.screenshot({
      path: 'test-results/formatter-shots/' + info.project.name + '-' + name + '.png',
      fullPage: true,
      caret: 'initial',
    });
  };

  await shot('empty');

  // Happy path: Sample → Format JSON (default 2-space indent; empty containers inline)
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Format JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  if (isNarrow) {
    await expect(page.getByRole('tab', { name: 'Formatted output' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  }
  const outputEditor = page.locator('[data-panel=output] .cm-content');
  await expect(outputEditor).toContainText('"service": "billing"');
  await expect(outputEditor).toContainText('"tags": []');
  await expect(ws.locator('[data-stats]')).toContainText('Larger by:');
  await shot('success');

  const copyBtn = page.getByRole('button', { name: /^Copy(,|$| )/ }).first();
  const downloadBtn = page.getByRole('button', { name: /^Download(,|$| )/ }).first();
  if (isChromium) {
    await copyBtn.click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('\n  "service": "billing",');
  }
  const [dl] = await Promise.all([page.waitForEvent('download'), downloadBtn.click()]);
  expect(dl.suggestedFilename()).toBe('formatted.json');
  const dlPath = await dl.path();
  expect((await readFile(dlPath)).toString('utf8')).toContain('\n  "service": "billing",');

  // Indentation options: desktop toolbar inline vs. narrow-screen Options popover (no duplicate DOM controls)
  const indentSelect = page.getByLabel('Indentation');
  await expect(indentSelect).toHaveCount(1);
  if (isNarrow) {
    await page.getByText('Options', { exact: true }).first().click();
    await expect(indentSelect).toBeVisible();
    await expect(indentSelect).toHaveValue('2');
    await indentSelect.selectOption('4');
    await page.getByText('Options', { exact: true }).first().click();
  } else {
    const toolbar = page.getByRole('group', { name: 'Processing' });
    await expect(toolbar.getByLabel('Indentation')).toBeVisible();
    await expect(toolbar.getByLabel('Indentation')).toHaveValue('2');
    await toolbar.getByLabel('Indentation').selectOption('4');
  }
  await page.getByRole('button', { name: 'Format JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(outputEditor).toContainText('    "service": "billing"');

  if (isNarrow) {
    await page.getByText('Options', { exact: true }).first().click();
    await indentSelect.selectOption('tab');
    await page.getByText('Options', { exact: true }).first().click();
  } else {
    await expect(indentSelect).toHaveCount(1);
    await indentSelect.selectOption('tab');
  }
  await page.getByRole('button', { name: 'Format JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(outputEditor).toContainText('\t"service": "billing"');

  // Axe WCAG 2.2 AA in light and dark modes
  const lightViolations = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(lightViolations.violations.map((v) => v.id)).toEqual([]);

  await page.emulateMedia({ colorScheme: 'dark' });
  await shot('dark');
  const darkViolations = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(darkViolations.violations.map((v) => v.id)).toEqual([]);
  await page.emulateMedia({ colorScheme: 'light' });

  // Stale output protection
  await showTab('Input JSON');
  await page.locator('[data-panel=input] .cm-content').click();
  await page.keyboard.type(' ');
  await expect(ws).toHaveAttribute('data-stale', 'true');
  await expect(copyBtn).toHaveAttribute('aria-disabled', 'true');
  await expect(downloadBtn).toHaveAttribute('aria-disabled', 'true');

  // Duplicate keys warn while preserving both members; uploaded filename gets .formatted.json
  const file = page.locator('input[type=file]');
  await file.setInputFiles({
    name: 'payload.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"a":1,"\\u0061":2}'),
  });
  await page.getByRole('button', { name: 'Format JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(
    ws.getByText(/Duplicate key detected\. All occurrences are preserved\./),
  ).toBeVisible();
  const [dlNamed] = await Promise.all([page.waitForEvent('download'), downloadBtn.click()]);
  expect(dlNamed.suggestedFilename()).toBe('payload.formatted.json');

  // Worker path (> 128 KiB), trailing comma error, jump, undoable fix, Undo via History
  const worker = page.waitForEvent('worker');
  await file.setInputFiles({
    name: 'large-bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from(' '.repeat(150000) + '{"bad":0,}'),
  });
  await page.getByRole('button', { name: 'Format JSON', exact: true }).click();
  await worker;
  await expect(ws).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toContainText('Error at line 1, column 150009');
  await shot('invalid');

  await page.getByRole('button', { name: /Jump to line 1, col 150009/ }).click();
  await page.getByRole('button', { name: 'Remove trailing comma (undoable)' }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');

  // Oversize upload (> 10 MiB hard limit) rejected cleanly
  await file.setInputFiles({
    name: 'too-big.json',
    mimeType: 'application/json',
    buffer: Buffer.alloc(10 * 1024 * 1024 + 16, 0x20),
  });
  await expect(ws.locator('[data-notice=error]')).toContainText('10.0 MiB');

  // Keyboard Tab-escape check
  await showTab('Input JSON');
  await page.locator('[data-panel=input] .cm-content').focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.closest('[data-editor]') === null)).toBe(
    true,
  );

  // Explicit auto-process persistence and Reset session cleanup
  await auto.check();
  await page.getByText('Options', { exact: true }).first().click();
  await page.getByRole('button', { name: 'Reset and discard undo history' }).click();
  await expect(ws).toHaveAttribute('data-status', 'empty');
  await page.reload();
  await expect(auto).toBeChecked();
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).toContain('cdt:ws:json-formatter');
  expect(stored).not.toContain('billing');
});
