import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';

const SHOTS = Boolean(process.env['CDT_SHOTS_18E']);

async function gotoAndAssertCsp(page: Page, path: string, h1: string) {
  const res = await page.goto(path);
  expect([200, 304]).toContain(res?.status());
  expect(res?.headers()['content-security-policy']).toContain("style-src 'self'");
  await expect(page.locator('h1')).toHaveText(h1);
  await expect(page.locator('[data-workspace]')).toBeVisible();
  return res;
}

async function pickZone(page: Page, label: string, typed: string) {
  await page.getByRole('combobox', { name: label }).fill(typed);
  await page.keyboard.press('Enter');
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

test('all five Prompt 18 YAML & advanced tools pass CSP, zero third-party network, functional correctness, ReDoS worker timeout, responsive, and axe checks', async ({
  page,
}, info) => {
  test.setTimeout(240_000);
  const thirdPartyRequests: string[] = [];

  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      thirdPartyRequests.push(req.url());
    }
  });

  // 1) YAML Formatter (comments + multi-doc preserved, tab indent error, XSS inert)
  const yfDir = 'playwright-report/prompt-18/yaml-formatter';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(yfDir, { recursive: true });
  await gotoAndAssertCsp(page, '/yaml-formatter', 'YAML Formatter');
  await expect(page.locator('[data-panel="input"] .cm-content')).toBeAttached();
  await expect(page.getByLabel('Update as you type')).toBeChecked();
  await page.locator('[data-panel="input"] input[type=file]').setInputFiles({
    name: 'sample.yaml',
    mimeType: 'text/yaml',
    buffer: Buffer.from(
      '# header note\nflag: yes\nscript: "<script>window.__cdtXss=18</script>"\n',
    ),
  });
  await page.getByRole('button', { name: 'Format YAML', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-panel="output"]')).toContainText('# header note');
  expect(
    await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
  ).toBeUndefined();
  await checkAccessibilityAndResponsive(page, info.project.name, 'yaml-formatter', yfDir);

  await page.locator('[data-panel="input"] input[type=file]').setInputFiles({
    name: 'bad-tab.yaml',
    mimeType: 'text/yaml',
    buffer: Buffer.from('root:\n\tbad: 1\n'),
  });
  await page.getByRole('button', { name: 'Format YAML', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'invalid');
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({ path: `${yfDir}/desktop-light-invalid.png` });
  }

  // 2) YAML to JSON (YAML 1.2 "yes" stays string, non-string key warning)
  const yjDir = 'playwright-report/prompt-18/yaml-to-json';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(yjDir, { recursive: true });
  await gotoAndAssertCsp(page, '/yaml-to-json', 'YAML to JSON');
  await expect(page.locator('[data-panel="input"] .cm-content')).toBeAttached();
  await page.locator('[data-panel="input"] input[type=file]').setInputFiles({
    name: 'conv.yaml',
    mimeType: 'text/yaml',
    buffer: Buffer.from('mode: yes\n123: numeric-key\n'),
  });
  await page.getByRole('button', { name: 'Convert to JSON', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-panel="output"]')).toContainText('"mode": "yes"');
  await expect(page.locator('[data-workspace]')).toContainText('123');
  await checkAccessibilityAndResponsive(page, info.project.name, 'yaml-to-json', yjDir);

  // 3) Unix Timestamp Converter (>=1e11 ms auto-detect, DST zone formatting, invalid alert, zero storage)
  const utDir = 'playwright-report/prompt-18/unix-timestamp-converter';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(utDir, { recursive: true });
  await gotoAndAssertCsp(page, '/unix-timestamp-converter', 'Unix Timestamp Converter');
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await page.getByLabel('Timestamp or date, one per line').fill('1772955000000');
  await pickZone(page, 'Time zone', 'new york');
  await expect(page.locator('[data-panel="output"]')).toContainText('2026-03-08T07:30:00.000Z');
  await expect(page.locator('[data-panel="output"]')).toContainText('milliseconds');
  expect(
    await page.evaluate(() => localStorage.getItem('cdt:ws:unix-timestamp-converter')),
  ).toBeNull();
  await checkAccessibilityAndResponsive(page, info.project.name, 'unix-timestamp-converter', utDir);

  await page.getByLabel('Timestamp or date, one per line').fill('not-a-timestamp');
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'invalid');
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({ path: `${utDir}/desktop-light-invalid.png` });
  }

  // 4) Cron Expression Parser (POSIX union, Quartz dialect rejection)
  const crDir = 'playwright-report/prompt-18/cron-expression-parser';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(crDir, { recursive: true });
  await gotoAndAssertCsp(page, '/cron-expression-parser', 'Cron Expression Parser');
  await page.getByLabel(/^Cron expression/).fill('0 12 15 * 5');
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-workspace]')).toContainText('either the day of the month');
  await checkAccessibilityAndResponsive(page, info.project.name, 'cron-expression-parser', crDir);

  await page.getByLabel(/^Cron expression/).fill('0 0 12 ? * WED');
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toBeVisible();
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({ path: `${crDir}/desktop-light-invalid.png` });
  }

  // 5) Regex Tester (capture groups + replace preview + ReDoS worker timeout + recovery)
  const rxDir = 'playwright-report/prompt-18/regex-tester';
  if (SHOTS && info.project.name === 'chromium') mkdirSync(rxDir, { recursive: true });
  await gotoAndAssertCsp(page, '/regex-tester', 'Regex Tester');
  await page.getByRole('button', { name: 'Test regex', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-panel="output"]')).toContainText('2 matches');
  await expect(page.locator('[data-workspace]')).toContainText('12/18/2026');
  await checkAccessibilityAndResponsive(page, info.project.name, 'regex-tester', rxDir);

  // Trigger real catastrophic backtracking in Web Worker; verify ~2.5s timeout terminates cleanly
  await page.locator('[data-panel="input"] input[type=file]').setInputFiles({
    name: 'redos.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(`@${'a'.repeat(22)}!`.repeat(200)),
  });
  await page.locator('#cdt-regex-pattern').fill('@(?:(?:[a-z]+)+b|)');
  const redosStart = Date.now();
  await page.getByRole('button', { name: 'Test regex', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'failed', {
    timeout: 10_000,
  });
  const redosMs = Date.now() - redosStart;
  expect(redosMs).toBeGreaterThanOrEqual(2000);
  await expect(page.getByRole('alert')).toContainText('timed out');
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({ path: `${rxDir}/desktop-light-timeout.png` });
  }

  // Verify fresh worker spawns and succeeds right after termination
  await page.locator('[data-panel="input"] input[type=file]').setInputFiles({
    name: 'recover.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('ok-42\n<script>window.__cdtXss=18</script>'),
  });
  await page.locator('#cdt-regex-pattern').fill('\\d+');
  await page.getByRole('button', { name: 'Test regex', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-panel="output"]')).toContainText('42');
  expect(
    await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
  ).toBeUndefined();

  expect(thirdPartyRequests).toEqual([]);
});

test('Unix Timestamp Converter handles microseconds, day boundaries and several lines', async ({
  page,
}) => {
  await gotoAndAssertCsp(page, '/unix-timestamp-converter', 'Unix Timestamp Converter');
  const workspace = page.locator('[data-workspace]');
  const input = page.getByLabel('Timestamp or date, one per line');
  const row = (id: string) => page.locator(`[data-result-row="${id}"]`);

  await input.fill('1700000000123456');
  await expect(row('isoUtc')).toContainText('2023-11-14T22:13:20.123456Z');
  await expect(row('epochMicroseconds')).toContainText('1700000000123456');

  await input.fill('2026-03-08');
  await pickZone(page, 'Time zone', 'new york');
  await page.getByLabel('Time of day').selectOption('start');
  await expect(row('epochSeconds')).toContainText('1772946000');
  await page.getByLabel('Time of day').selectOption('end');
  await expect(row('epochSeconds')).toContainText('1773028799');
  await expect(workspace).toContainText('End of day in America/New_York.');

  await page.getByLabel('Time of day').selectOption('exact');
  await input.fill('1700000000\nnot-a-date\n1700000000123456');
  await expect(workspace).toHaveAttribute('data-status', 'success');
  await expect(workspace).toContainText('Converted 2 of 3 lines.');
  await expect(page.getByRole('row')).toHaveCount(5);
  await expect(row('line-2')).toContainText('is not a date or timestamp');
  await expect(row('line-3')).toContainText('2023-11-14T22:13:20.123456Z');
  await expect(page.getByRole('button', { name: 'Copy Unix seconds column' })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download JSON' }).click();
  expect((await download).suggestedFilename()).toBe('timestamp.json');

  // The table scrolls inside its own region, so the page stays within a narrow screen.
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  // A 16-digit input stays on one line there instead of breaking into pieces.
  const cell = await row('line-3').getByRole('rowheader').boundingBox();
  expect(cell?.height).toBeLessThan(40);
  // From the top: halfway, the sticky header covers a link, which axe counts as a small target.
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});
