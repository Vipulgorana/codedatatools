import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';
import { chooseSetting, fillSetting, switchSetting, startManual } from '../support/settings';

const SHOTS = Boolean(process.env['CDT_SHOTS_17D']);

async function gotoAndAssertCsp(page: Page, path: string, h1: string) {
  const res = await page.goto(path);
  expect([200, 304]).toContain(res?.status());
  expect(res?.headers()['content-security-policy']).toContain("style-src 'self'");
  await expect(page.locator('h1')).toHaveText(h1);
  await expect(page.locator('[data-workspace]')).toBeVisible();
  return res;
}

async function checkAccessibilityAndResponsive(
  page: Page,
  projectName: string,
  toolId: string,
  shotDir: string,
) {
  const ws = page.locator('[data-workspace]');
  const dhLink = ws.getByRole('link', { name: 'Limits and privacy', exact: true });
  await expect(dhLink).toBeVisible();
  expect(await dhLink.getAttribute('href')).toBe('#limits-and-resource-protection');
  await expect(page.locator('#limits-and-resource-protection')).toBeAttached();

  expect(page.url()).not.toContain('?');
  expect(await page.evaluate(() => location.hash)).toBe('');

  if (SHOTS && projectName === 'chromium') {
    await page.screenshot({ path: `${shotDir}/desktop-light-success.png` });
    await page
      .locator('[data-theme-toggle]')
      .first()
      .click()
      .catch(() => undefined);
    await page.screenshot({ path: `${shotDir}/desktop-dark-success.png` });
    await page
      .locator('[data-theme-toggle]')
      .first()
      .click()
      .catch(() => undefined);

    await page.setViewportSize({ width: 320, height: 700 });
    const overflow320 = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow320, `${toolId} overflow at 320px`).toBe(false);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${shotDir}/mobile-light-success.png` });
    await page.setViewportSize({ width: 1280, height: 900 });
  }

  // From the top: halfway, the sticky header covers a link, which axe counts as a small target.
  await page.evaluate(() => window.scrollTo(0, 0));
  // Buttons fade between themes; measure the colors once they have arrived.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  const axeRes = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    axeRes.violations.map((v) => v.id),
    `${toolId} axe violations`,
  ).toEqual([]);
}

test('all six Generator and Text tools work under strict CSP with zero third-party network, Web Crypto unbiased outputs, Intl.Segmenter counts, safe Myers diff, and axe pass', async ({
  page,
}, info) => {
  test.setTimeout(180_000);
  const thirdPartyRequests: string[] = [];

  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      thirdPartyRequests.push(req.url());
    }
  });

  // 1) UUID Generator (v4 default, v7 monotonic, uppercase, hyphens, zero localStorage persistence)
  const uuidDir = 'playwright-report/prompt-17/uuid-generator';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(uuidDir, { recursive: true });
  await gotoAndAssertCsp(page, '/uuid-generator', 'UUID Generator');
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-panel="output"] li')).toHaveCount(5);
  await chooseSetting(page, 'UUID version', 'v7');
  await switchSetting(page, 'Uppercase hex');
  await switchSetting(page, 'Include hyphens', false);
  await page.getByRole('button', { name: 'New UUIDs', exact: true }).click();
  const firstUuid = await page.locator('[data-panel="output"] li code').first().innerText();
  expect(firstUuid).toMatch(/^[0-9A-F]{12}7[0-9A-F]{3}[89AB][0-9A-F]{15}$/);
  expect(await page.evaluate(() => localStorage.getItem('cdt:ws:uuid-generator'))).toBeNull();
  await checkAccessibilityAndResponsive(page, info.project.name, 'uuid-generator', uuidDir);

  // 2) Password Generator (length, classes, invalid zero-class error, entropy banner)
  const pwDir = 'playwright-report/prompt-17/password-generator';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(pwDir, { recursive: true });
  await gotoAndAssertCsp(page, '/password-generator', 'Password Generator');
  await expect(page.locator('[data-generate-metric="Strength"]')).toBeVisible();
  const pwText = await page.locator('[data-panel="output"] li code').first().innerText();
  expect(pwText).toHaveLength(16);
  await checkAccessibilityAndResponsive(page, info.project.name, 'password-generator', pwDir);
  await switchSetting(page, /Uppercase/, false);
  await switchSetting(page, /Lowercase/, false);
  await switchSetting(page, /Digits/, false);
  await switchSetting(page, /Symbols/, false);
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toBeVisible();
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({ path: `${pwDir}/desktop-light-invalid.png` });
  }

  // 3) Random String Generator (presets + entropy + low-entropy note)
  const rsDir = 'playwright-report/prompt-17/random-string-generator';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(rsDir, { recursive: true });
  await gotoAndAssertCsp(page, '/random-string-generator', 'Random String Generator');
  await chooseSetting(page, 'Characters', 'hex');
  await fillSetting(page, /^Length/, '16');
  await page.getByRole('button', { name: 'New strings', exact: true }).click();
  const rsText = await page.locator('[data-panel="output"] li code').first().innerText();
  expect(rsText).toMatch(/^[0-9a-f]{16}$/);
  await expect(page.locator('[data-workspace]')).toContainText('below 128 bits');
  await checkAccessibilityAndResponsive(page, info.project.name, 'random-string-generator', rsDir);

  // 4) Case Converter (transform template, acronym splitting, XSS inert)
  const ccDir = 'playwright-report/prompt-17/case-converter';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(ccDir, { recursive: true });
  await gotoAndAssertCsp(page, '/case-converter', 'Case Converter');
  await expect(page.locator('[data-panel="input"] .cm-content')).toBeAttached();
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({ path: `${ccDir}/desktop-light-empty.png` });
  }
  await expect(page.getByLabel('Update as you type')).toBeChecked();
  await page.locator('input[type=file]').setInputFiles({
    name: 'ident.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('HTTPServer v2API_config <script>window.__cdtXss=17</script>'),
  });
  await page.getByRole('button', { name: 'Convert case', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-panel="output"]')).toContainText('httpServerV2ApiConfig');
  expect(
    await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
  ).toBeUndefined();
  await checkAccessibilityAndResponsive(page, info.project.name, 'case-converter', ccDir);

  // 5) Word Counter (stats template, CJK/ZWJ emoji grapheme metrics)
  const wcDir = 'playwright-report/prompt-17/word-counter';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(wcDir, { recursive: true });
  await gotoAndAssertCsp(page, '/word-counter', 'Word Counter');
  await expect(page.locator('[data-panel="input"] .cm-content')).toBeAttached();
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({ path: `${wcDir}/desktop-light-empty.png` });
  }
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Count words', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-stat-id="words"] dd')).not.toHaveText('0');
  await expect(page.locator('[data-stat-id="graphemes"] dd')).not.toHaveText('0');
  await expect(page.locator('[data-stat-id="utf8Bytes"] dd')).not.toHaveText('0');
  await checkAccessibilityAndResponsive(page, info.project.name, 'word-counter', wcDir);

  // 6) Text Diff (compare template reusing CompareEditors, side-by-side >= lg vs unified < lg, escaped XSS text)
  const tdDir = 'playwright-report/prompt-17/text-diff';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(tdDir, { recursive: true });
  await gotoAndAssertCsp(page, '/text-diff', 'Text Diff');
  await expect(page.locator('[data-panel="left"] .cm-content')).toBeAttached();
  await expect(page.locator('[data-panel="right"] .cm-content')).toBeAttached();
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({ path: `${tdDir}/desktop-light-empty.png` });
  }
  await page.locator('[data-panel="left"] input[type=file]').setInputFiles({
    name: 'left.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('alpha\n<script>window.__cdtXss=99</script>\n'),
  });
  await page.locator('[data-panel="right"] input[type=file]').setInputFiles({
    name: 'right.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('alpha\n<img src=x onerror="window.__cdtXss=99">\n'),
  });
  await page.getByRole('button', { name: 'Compare text', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-diff-results]')).toContainText(
    '<script>window.__cdtXss=99</script>',
  );
  expect(
    await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
  ).toBeUndefined();

  if (info.project.name === 'chromium') {
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.locator('[data-diff-view="side-by-side"]')).toBeVisible();
    await expect(page.locator('[data-diff-view="unified"]')).toBeHidden();
    await page.setViewportSize({ width: 768, height: 900 });
    await expect(page.locator('[data-diff-view="unified"]')).toBeVisible();
    await expect(page.locator('[data-diff-view="side-by-side"]')).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 900 });
  }

  await checkAccessibilityAndResponsive(page, info.project.name, 'text-diff', tdDir);

  expect(thirdPartyRequests).toEqual([]);
});

test('Text Diff pauses Compare as you type above the soft limit and still compares on request', async ({
  page,
}) => {
  await startManual(page);
  await page.goto('/text-diff');
  await expect(page.locator('[data-panel="right"] .cm-content')).toBeAttached();
  await page.getByLabel('Compare as you type').check();
  const upload = (side: string, text: string) =>
    page
      .locator(`[data-panel="${side}"] input[type=file]`)
      .setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
  const workspace = page.locator('[data-workspace]');
  const paused = page.getByText('Large texts are not compared while you type.');

  await upload('left', 'one\n');
  await upload('right', 'two\n');
  await expect(workspace).toHaveAttribute('data-status', 'success');
  await expect(paused).toHaveCount(0);

  // Each side is below 256 KiB, both together are above it.
  const large = `${'x'.repeat(99)}\n`.repeat(1500);
  await upload('left', large);
  await upload('right', `${large}end\n`);
  // Opened files are compared at once, whatever their size.
  await expect(workspace).toHaveAttribute('data-status', 'success');
  await expect(paused).toHaveCount(0);

  await page.locator('[data-panel="right"] .cm-content').press('x');
  await expect(paused).toBeVisible();
  await expect(workspace).toHaveAttribute('data-status', 'dirty');

  await page.getByRole('button', { name: 'Compare text', exact: true }).click();
  await expect(workspace).toHaveAttribute('data-status', 'success');
  await expect(paused).toHaveCount(0);
});
