import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';
import { chooseSetting } from '../support/settings';

async function gotoTool(page: Page, path: string) {
  const res = await page.goto(path);
  expect([200, 304]).toContain(res?.status());
  await expect(page.locator('[data-panel="input"] .cm-content')).toBeAttached();
  return res;
}

interface EncodingToolSpec {
  id: string;
  h1: string;
  action: string;
  switchLabel?: string;
  switchHref?: string;
  invalidPayload: string;
  xssPayload: string;
}

const TOOLS: readonly EncodingToolSpec[] = [
  {
    id: 'base64-encoder',
    h1: 'Base64 Encoder',
    action: 'Encode Base64',
    switchLabel: 'Switch to Decoder',
    switchHref: '/base64-decoder',
    invalidPayload: '',
    xssPayload: '<script>window.__cdtXss=1</script> 🚀',
  },
  {
    id: 'base64-decoder',
    h1: 'Base64 Decoder',
    action: 'Decode Base64',
    switchLabel: 'Switch to Encoder',
    switchHref: '/base64-encoder',
    invalidPayload: 'Zm9v$bar',
    xssPayload: 'PHNjcmlwdD53aW5kb3cuX19jZHRYc3M9MTwvc2NyaXB0Pg==',
  },
  {
    id: 'url-encoder',
    h1: 'URL Encoder',
    action: 'Encode URL',
    switchLabel: 'Switch to Decoder',
    switchHref: '/url-decoder',
    invalidPayload: '',
    xssPayload: '<img src=x onerror="window.__cdtXss=2">',
  },
  {
    id: 'url-decoder',
    h1: 'URL Decoder',
    action: 'Decode URL',
    switchLabel: 'Switch to Encoder',
    switchHref: '/url-encoder',
    invalidPayload: 'bad%2Gpercent',
    xssPayload: '%3Cscript%3Ewindow.__cdtXss%3D3%3C%2Fscript%3E',
  },
  {
    id: 'jwt-decoder',
    h1: 'JWT Decoder',
    action: 'Decode JWT',
    invalidPayload: 'only.two',
    xssPayload:
      Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url') +
      '.' +
      Buffer.from('{"html":"<img src=x onerror=window.__cdtXss=4>"}').toString('base64url') +
      '.sig',
  },
];

const SHOTS = Boolean(process.env['CDT_SHOTS_15D']);

test('all five encoding and decoding tools work under strict CSP with privacy, switch links, binary I/O, JWT warnings, and axe pass', async ({
  page,
}, info) => {
  test.setTimeout(150_000);
  const thirdPartyRequests: string[] = [];

  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      thirdPartyRequests.push(req.url());
    }
  });

  for (const tool of TOOLS) {
    const shotDir = `playwright-report/prompt-15/${tool.id}`;
    if (SHOTS && info.project.name === 'chromium') mkdirSync(shotDir, { recursive: true });

    const res = await gotoTool(page, `/${tool.id}`);
    expect(res?.headers()['content-security-policy']).toContain("style-src 'self'");
    await expect(page.locator('h1')).toHaveText(tool.h1);

    if (tool.switchLabel && tool.switchHref) {
      const switchLink = page.getByRole('link', { name: tool.switchLabel, exact: true });
      await expect(switchLink).toBeVisible();
      expect(await switchLink.getAttribute('href')).toBe(tool.switchHref);
    }

    const ws = page.locator('[data-workspace]');
    await expect(ws).toHaveAttribute('data-status', 'empty');
    if (SHOTS && info.project.name === 'chromium') {
      await page.screenshot({ path: `${shotDir}/desktop-light-empty.png` });
    }

    // First-use auto-process defaults off
    await expect(page.getByLabel(/Auto-process/i)).not.toBeChecked();

    await page.getByRole('button', { name: 'Sample', exact: true }).click();
    await page.getByRole('button', { name: tool.action, exact: true }).click();
    await expect(ws).toHaveAttribute('data-status', 'success');

    const dhLink = ws.getByRole('link', { name: 'Data handling', exact: true });
    await expect(dhLink).toBeVisible();
    expect(await dhLink.getAttribute('href')).toBe('#limits-and-resource-protection');
    await expect(page.locator('#limits-and-resource-protection')).toBeAttached();

    expect(page.url()).not.toContain('?');
    expect(await page.evaluate(() => location.hash)).toBe('');

    if (SHOTS && info.project.name === 'chromium') {
      await page.screenshot({ path: `${shotDir}/desktop-light-success.png` });
      await page.emulateMedia({ colorScheme: 'dark' });
      await page
        .locator('[data-theme-toggle]')
        .first()
        .click()
        .catch(() => undefined);
      await page.screenshot({ path: `${shotDir}/desktop-dark-success.png` });
      await page.emulateMedia({ colorScheme: 'light' });
      await page
        .locator('[data-theme-toggle]')
        .first()
        .click()
        .catch(() => undefined);
    }

    if (tool.invalidPayload) {
      await page.locator('input[type=file]').setInputFiles({
        name: 'bad.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(tool.invalidPayload),
      });
      await page.getByRole('button', { name: tool.action, exact: true }).click();
      await expect(ws).toHaveAttribute('data-status', 'invalid');
      await expect(page.getByRole('alert')).toBeVisible();
      if (SHOTS && info.project.name === 'chromium') {
        await page.screenshot({ path: `${shotDir}/desktop-light-invalid.png` });
      }
    }

    // XSS payload stays strictly inert
    await page.locator('input[type=file]').setInputFiles({
      name: 'xss.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from(tool.xssPayload),
    });
    await page.getByRole('button', { name: tool.action, exact: true }).click();
    await expect(ws).toHaveAttribute('data-status', 'success');
    expect(
      await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
    ).toBeUndefined();

    // Responsive 320px check + mobile light screenshot on chromium
    if (info.project.name === 'chromium') {
      await page.setViewportSize({ width: 320, height: 700 });
      // Polled: right after the resize the option row can still have its old layout for a moment.
      await expect
        .poll(
          () =>
            page.evaluate(
              () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
            ),
          { message: `${tool.id} overflow at 320px` },
        )
        .toBe(false);
      await page.setViewportSize({ width: 390, height: 844 });
      if (SHOTS) {
        await page.screenshot({ path: `${shotDir}/mobile-light-success.png` });
      }
      await page.setViewportSize({ width: 1280, height: 900 });
    }

    // From the top: halfway, the sticky header covers a link, which axe counts as a small target.
    await page.evaluate(() => window.scrollTo(0, 0));
    const axeRes = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      axeRes.violations.map((v) => v.id),
      `${tool.id} axe violations`,
    ).toEqual([]);
  }

  // Tool-specific behavioral verification:
  // 1) Base64 Encoder raw binary upload preserves bytes without UTF-8 failure
  await gotoTool(page, '/base64-encoder');
  const rawPngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  await page.locator('input[type=file]').setInputFiles({
    name: 'sample.bin',
    mimeType: 'application/octet-stream',
    buffer: rawPngHeader,
  });
  await expect(page.locator('[data-binary-input]')).toBeVisible();
  await page.getByRole('button', { name: 'Encode Base64', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-panel="output"]')).toContainText('iVBORw0KGgo=');

  // 2) Base64 Decoder binary output disables preview & Copy and allows byte-exact .bin download
  await gotoTool(page, '/base64-decoder');
  await page.locator('input[type=file]').setInputFiles({
    name: 'png.b64',
    mimeType: 'text/plain',
    buffer: Buffer.from('iVBORw0KGgo='),
  });
  await page.getByRole('button', { name: 'Decode Base64', exact: true }).click();
  await expect(page.locator('[data-binary-output]')).toBeVisible();
  await expect(page.locator('[data-binary-output] img')).toHaveCount(0);
  await expect(page.locator('[data-panel="output"]')).toContainText('8 B');
  await expect(
    page.getByRole('button', { name: /Copy \(unavailable: binary output/i }),
  ).toHaveAttribute('aria-disabled', 'true');
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({
      path: 'playwright-report/prompt-15/base64-decoder/desktop-light-binary.png',
    });
  }
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download', exact: true }).click(),
  ]);
  const dlPath = await dl.path();
  expect(dlPath).toBeTruthy();
  if (dlPath) {
    expect(Array.from(readFileSync(dlPath))).toEqual(Array.from(rawPngHeader));
  }

  // 3) URL Encoder & Decoder interactive component vs full mode, form '+', and double-encoding hint
  await gotoTool(page, '/url-encoder');
  await page.locator('input[type=file]').setInputFiles({
    name: 'url.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('https://example.com/a b?q=1&2'),
  });
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'dirty');
  await page.getByRole('button', { name: 'Encode URL', exact: true }).click();
  await expect(page.locator('[data-panel="output"]')).toContainText(
    'https%3A%2F%2Fexample.com%2Fa%20b%3Fq%3D1%262',
  );
  await chooseSetting(page, 'Mode', 'full');
  await page.getByRole('button', { name: 'Encode URL', exact: true }).click();
  await expect(page.locator('[data-panel="output"]')).toContainText(
    'https://example.com/a%20b?q=1&2',
  );

  await gotoTool(page, '/url-decoder');
  await page.locator('input[type=file]').setInputFiles({
    name: 'double.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('a+b%2520c'),
  });
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'dirty');
  await page.getByRole('button', { name: 'Decode URL', exact: true }).click();
  await expect(page.locator('[data-panel="output"]')).toContainText('a+b%20c');
  await expect(page.locator('[data-workspace]')).toContainText('double-encoded');

  // 4) JWT Decoder flags alg:none and 5-part JWE cleanly without erroring
  await gotoTool(page, '/jwt-decoder');
  await expect(page.locator('[data-workspace]')).toContainText('Signature is NOT verified');
  const unsecuredJwt = 'eyJhbGciOiJub25lIn0.eyJpc3MiOiJqb2UiLCJleHAiOjEzMDA4MTkzODB9.';
  await page.locator('input[type=file]').setInputFiles({
    name: 'alg-none.jwt',
    mimeType: 'text/plain',
    buffer: Buffer.from(unsecuredJwt),
  });
  await page.getByRole('button', { name: 'Decode JWT', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-workspace]')).toContainText('alg: "none"');

  const jweToken = 'eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ.a.b.c.d';
  await page.locator('input[type=file]').setInputFiles({
    name: 'jwe.jwt',
    mimeType: 'text/plain',
    buffer: Buffer.from(jweToken),
  });
  await page.getByRole('button', { name: 'Decode JWT', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-jwt-jwe]')).toContainText('cannot decode payload');
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({
      path: 'playwright-report/prompt-15/jwt-decoder/desktop-light-jwe.png',
    });
  }

  expect(thirdPartyRequests).toEqual([]);
});
