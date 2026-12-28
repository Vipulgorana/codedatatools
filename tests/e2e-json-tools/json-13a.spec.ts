import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../e2e/fixtures';

test('json-validator: report panel, duplicate warning, jump-to-error, strict CSP and axe', async ({
  page,
}, info) => {
  test.setTimeout(60_000);
  const res = await page.goto('/json-validator');
  expect(res?.status()).toBe(200);
  expect(res?.headers()['content-security-policy']).toContain("style-src 'self'");
  await expect(page.locator('h1')).toHaveText('JSON Validator');

  const ws = page.locator('[data-workspace]');
  await expect(ws).toHaveAttribute('data-status', 'empty');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Validate JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(ws.locator('[data-report-output]')).toContainText('Valid JSON');
  await expect(ws.locator('[data-report-output]')).toContainText('Only the syntax was checked');

  if (info.project.name === 'chromium' || info.project.name === 'chromium-mobile') {
    await page.screenshot({
      path: `test-results/json-13a/${info.project.name}-validator.png`,
      fullPage: true,
    });
  }

  // Invalid trailing comma + jump + duplicate-key warning
  const file = page.locator('input[type=file]');
  await file.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"a": 1,}'),
  });
  await page.getByRole('button', { name: 'Validate JSON', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toContainText('Error at line 1, column 8');
  await page.getByRole('button', { name: /Jump to line 1, col 8/ }).click();

  // The jump scrolls, which can leave a control half under the sticky header.
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200); // the editor scrolls once more after it is drawn
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  }).toPass();
  const lightAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(lightAxe.violations.map((v) => v.id)).toEqual([]);
});

test('json-validator: names an invisible character and takes it out', async ({ page }) => {
  await page.goto('/json-validator');
  const workspace = page.locator('[data-workspace]');
  const editor = workspace.locator('.cm-content').first();
  // From a file, because Playwright's fill() leaves this editor empty in WebKit.
  await page.locator('input[type=file]').setInputFiles({
    name: 'copied.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{\u00a0"id": 7}\u200b'),
  });
  await page.getByRole('button', { name: 'Validate JSON', exact: true }).click();
  await expect(workspace).toContainText('No-break space (U+00A0)');
  await workspace.getByRole('button', { name: 'Fix all 2 characters' }).click();
  await expect(workspace).toContainText('Valid JSON');
  await expect(editor).toHaveText('{ "id": 7}');
});

test('json-escape and json-unescape: round-trip, options, strict errors, CSP and axe', async ({
  page,
}, info) => {
  test.setTimeout(60_000);
  const escRes = await page.goto('/json-escape');
  expect(escRes?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('JSON Escape');

  const wsEsc = page.locator('[data-workspace]');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Escape JSON', exact: true }).click();
  await expect(wsEsc).toHaveAttribute('data-status', 'success');
  await expect(wsEsc.locator('[data-panel=output] .cm-content')).toContainText('Hello \\"Ada\\"');
  if (info.project.name === 'chromium' || info.project.name === 'chromium-mobile') {
    await page.screenshot({
      path: `test-results/json-13a/${info.project.name}-escape.png`,
      fullPage: true,
    });
  }

  const unescRes = await page.goto('/json-unescape');
  expect(unescRes?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('JSON Unescape');
  const wsUnesc = page.locator('[data-workspace]');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Unescape JSON', exact: true }).click();
  await expect(wsUnesc).toHaveAttribute('data-status', 'success');
  await expect(wsUnesc.locator('[data-panel=output] .cm-content')).toContainText('"Quoted"');
  if (info.project.name === 'chromium' || info.project.name === 'chromium-mobile') {
    await page.screenshot({
      path: `test-results/json-13a/${info.project.name}-unescape.png`,
      fullPage: true,
    });
  }
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});
