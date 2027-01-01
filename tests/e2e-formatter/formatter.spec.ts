import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../e2e/fixtures';
import { enterText } from '../support/editor';
import { chooseSetting, clearAll, switchSetting } from '../support/settings';
import { switchTheme } from '../support/theme';
import { openFolded } from '../support/docs';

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
    /Format JSON with 2 spaces, 4 spaces or tabs/,
  );
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('JSON Formatter');
  await expect(
    page.getByText(
      'Turn one-line JSON into indented text you can read, without changing its values.',
    ),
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
  await openFolded(page);
  const docHeadings = await page.locator('[data-doc="tool"] article h2').allInnerTexts();
  expect(docHeadings).toEqual([
    'New spacing, same data',
    'How to format JSON',
    'From one line to readable JSON',
    'Indentation and key order',
    'Reading a large response',
    'What formatting does not change',
    'Formatting JSON from the command line',
    'Troubleshooting: JSON that cannot be formatted',
    'Limits and privacy',
    'Frequently asked questions',
    'References',
  ]);
  const errorDetails = page.locator('details[data-messages]');
  await expect(errorDetails).not.toHaveAttribute('open', '');
  await expect(errorDetails.locator('[data-code=OUTPUT_TOO_LARGE]')).toHaveCount(1);
  await expect(errorDetails.locator('[data-code=INPUT_TOO_DEEP]')).toHaveCount(1);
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

  const auto = page.getByLabel('Update as you type');
  await expect(auto).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('cdt:ws:json-formatter'))).toBeNull();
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
    await expect(
      page.getByRole('tab', { name: /^Formatted (JSON|XML|CSS|HTML|SQL|YAML)$/ }),
    ).toHaveAttribute('aria-selected', 'true');
  }
  const outputEditor = page.locator('[data-panel=output] .cm-content');
  await expect(outputEditor).toContainText('"service": "billing"');
  await expect(outputEditor).toContainText('"tags": []');
  await expect(ws.locator('[data-stats]')).toContainText('Output:');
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

  // Indentation: in the options row on desktop, in the Settings sheet on a phone (one control only)

  if (isNarrow) await expect(page.locator('[data-settings-open]')).toContainText('2 spaces');
  else await expect(page.getByRole('radio', { name: '2 spaces' })).toBeChecked();
  await chooseSetting(page, 'Indentation', '4');
  await page.getByRole('button', { name: 'Format JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(outputEditor).toContainText('    "service": "billing"');

  await chooseSetting(page, 'Indentation', 'tab');
  await page.getByRole('button', { name: 'Format JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(outputEditor).toContainText('\t"service": "billing"');

  // Axe WCAG 2.2 AA in light and dark modes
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
  await expect(ws.getByText(/This key is used twice in the same object\./)).toBeVisible();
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
  await page.getByRole('button', { name: 'Remove trailing comma' }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');

  // Oversize upload (above the hard limit of 50 MB) rejected cleanly
  await file.setInputFiles({
    name: 'too-big.json',
    mimeType: 'application/json',
    buffer: Buffer.alloc(50_100_000, 0x20),
  });
  await expect(ws.locator('[data-notice=error]')).toContainText('up to 50 MB');

  // Keyboard Tab-escape check
  await showTab('Input JSON');
  await page.locator('[data-panel=input] .cm-content').focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.closest('[data-editor]') === null)).toBe(
    true,
  );

  // Explicit auto-process persistence and Reset cleanup
  await switchSetting(page, 'Update as you type');
  await clearAll(page);
  await expect(ws).toHaveAttribute('data-status', 'empty');
  await page.reload();
  await expect(auto).toBeChecked();
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).toContain('cdt:ws:json-formatter');
  expect(stored).not.toContain('billing');
});

test('the result can be read as a tree, with long numbers kept', async ({ page, isMobile }) => {
  await page.goto('/json-formatter');
  await enterText(page, '{"a":{"id":9007199254740993}}');
  if (isMobile) await page.getByRole('tab').nth(1).click();
  await page.getByRole('button', { name: 'Tree', exact: true }).click();
  const tree = page.getByRole('region', { name: 'Result as a tree' });
  await tree.getByText('a:').click();
  await expect(tree).toContainText('9007199254740993');
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await expect(tree).toHaveCount(0);
});
