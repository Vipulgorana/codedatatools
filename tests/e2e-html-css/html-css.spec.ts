import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';

async function gotoTool(page: Page, path: string) {
  const res = await page.goto(path);
  expect([200, 304]).toContain(res?.status());
  await expect(page.locator('[data-panel="input"] .cm-content')).toBeAttached();
  return res;
}

interface HtmlCssToolSpec {
  id: string;
  h1: string;
  action: string;
  switchLabel?: string;
  switchHref?: string;
  invalidPayload?: string;
  xssPayload: string;
}

const TOOLS: readonly HtmlCssToolSpec[] = [
  {
    id: 'html-entity-encoder',
    h1: 'HTML Entity Encoder',
    action: 'Encode Entities',
    switchLabel: 'Switch to Decoder',
    switchHref: '/html-entity-decoder',
    xssPayload: '<script>window.__cdtXss=1</script> & "test" 🚀',
  },
  {
    id: 'html-entity-decoder',
    h1: 'HTML Entity Decoder',
    action: 'Decode Entities',
    switchLabel: 'Switch to Encoder',
    switchHref: '/html-entity-encoder',
    xssPayload: '&lt;img src=x onerror=&quot;window.__cdtXss=2&quot;&gt; &#128640;',
  },
  {
    id: 'html-formatter',
    h1: 'HTML Formatter',
    action: 'Format HTML',
    xssPayload: '<div><script>window.__cdtXss=3</script><p>hi</p></div>',
  },
  {
    id: 'css-formatter',
    h1: 'CSS Formatter',
    action: 'Format CSS',
    invalidPayload: '.card { color: red;',
    xssPayload:
      '/* <script>window.__cdtXss=4</script> */ .a { content: "<img src=x onerror=alert(1)>"; }',
  },
  {
    id: 'css-minifier',
    h1: 'CSS Minifier',
    action: 'Minify CSS',
    invalidPayload: '.card { color: red; /* unclosed',
    xssPayload: '/*! </style><script>window.__cdtXss=5</script> */ .a { color: #000; }',
  },
];

const SHOTS = Boolean(process.env['CDT_SHOTS_16D']);

test('all five HTML and CSS tools work under strict CSP with privacy, switch links, mode controls, inert markup, and axe pass', async ({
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
    const shotDir = `playwright-report/prompt-16/${tool.id}`;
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
    await expect(page.getByRole('checkbox', { name: /Auto-process/i })).not.toBeChecked();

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
      const overflow320 = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow320, `${tool.id} overflow at 320px`).toBe(false);
      await page.setViewportSize({ width: 390, height: 844 });
      if (SHOTS) {
        await page.screenshot({ path: `${shotDir}/mobile-light-success.png` });
      }
      await page.setViewportSize({ width: 1280, height: 900 });
    }

    const axeRes = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      axeRes.violations.map((v) => v.id),
      `${tool.id} axe violations`,
    ).toEqual([]);
  }

  async function selectVisibleOption(page: Page, label: string | RegExp, value: string) {
    const candidates = page.getByLabel(label);
    const n = await candidates.count();
    for (let i = 0; i < n; i++) {
      if (await candidates.nth(i).isVisible()) {
        await candidates.nth(i).selectOption(value);
        return;
      }
    }
    await page.locator('summary', { hasText: 'Options' }).click();
    const nAfter = await candidates.count();
    for (let i = 0; i < nAfter; i++) {
      if (await candidates.nth(i).isVisible()) {
        await candidates.nth(i).selectOption(value);
        return;
      }
    }
    throw new Error(`No visible control found for label ${String(label)}`);
  }

  async function checkVisibleOption(page: Page, label: RegExp) {
    const candidates = page.getByLabel(label);
    const n = await candidates.count();
    for (let i = 0; i < n; i++) {
      if (await candidates.nth(i).isVisible()) {
        await candidates.nth(i).check();
        return;
      }
    }
    await page.locator('summary', { hasText: 'Options' }).click();
    const nAfter = await candidates.count();
    for (let i = 0; i < nAfter; i++) {
      if (await candidates.nth(i).isVisible()) {
        await candidates.nth(i).check();
        return;
      }
    }
    throw new Error(`No visible checkbox found for label ${String(label)}`);
  }

  // Tool-specific behavioral verification:
  // 1) HTML Entity Encoder modes & Decoder legacy/Unicode entities
  await gotoTool(page, '/html-entity-encoder');
  await page.locator('input[type=file]').setInputFiles({
    name: 'entities.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('<p>Copyright © 🚀</p>'),
  });
  await page.getByRole('button', { name: 'Encode Entities', exact: true }).click();
  await expect(page.locator('[data-panel="output"]')).toContainText(
    '&lt;p&gt;Copyright © 🚀&lt;/p&gt;',
  );
  await selectVisibleOption(page, 'Mode', 'named');
  await page.getByRole('button', { name: 'Encode Entities', exact: true }).click();
  await expect(page.locator('[data-panel="output"]')).toContainText('&copy;');

  await gotoTool(page, '/html-entity-decoder');
  await page.locator('input[type=file]').setInputFiles({
    name: 'entities.html',
    mimeType: 'text/plain',
    buffer: Buffer.from('&lt;b&gt;&copy;&lt;/b&gt; &amp;notit; &#128640;'),
  });
  await page.getByRole('button', { name: 'Decode Entities', exact: true }).click();
  await expect(page.locator('[data-panel="output"]')).toContainText('<b>©</b> &notit; 🚀');

  // 2) HTML Formatter preserves <pre> verbatim and stays inert
  await gotoTool(page, '/html-formatter');
  await page.locator('input[type=file]').setInputFiles({
    name: 'page.html',
    mimeType: 'text/html',
    buffer: Buffer.from('<div><pre>  keep\n    indent</pre><p>Hi</p></div>'),
  });
  await page.getByRole('button', { name: 'Format HTML', exact: true }).click();
  await expect(page.locator('[data-panel="output"]')).toContainText('  keep');
  await expect(page.locator('[data-panel="output"]')).toContainText('    indent');

  // 3) CSS Formatter supports inline indent change & CSS Minifier preserves /*! */ and calc() while restructure is off by default
  await gotoTool(page, '/css-formatter');
  await page.locator('input[type=file]').setInputFiles({
    name: 'styles.css',
    mimeType: 'text/css',
    buffer: Buffer.from('body{color:red;margin:0}'),
  });
  await selectVisibleOption(page, 'Indent', '4');
  await page.getByRole('button', { name: 'Format CSS', exact: true }).click();
  await expect(page.locator('[data-panel="output"]')).toContainText('    color: red;');

  await gotoTool(page, '/css-minifier');
  await page.locator('input[type=file]').setInputFiles({
    name: 'min.css',
    mimeType: 'text/css',
    buffer: Buffer.from(
      '/*! keep */ /* drop */ .empty {} @media screen and (min-width: 768px) { .a { width: calc(100% - 1rem); color: red; } }',
    ),
  });
  await page.getByRole('button', { name: 'Minify CSS', exact: true }).click();
  const minOut = page.locator('[data-panel="output"]');
  await expect(minOut).toContainText('/*! keep */');
  await expect(minOut).not.toContainText('/* drop */');
  await expect(minOut).toContainText('.empty{}');
  await expect(minOut).toContainText('calc(100% - 1rem)');
  await expect(minOut).toContainText('@media screen and (min-width:768px)');
  await checkVisibleOption(page, /Safe restructure cleanup/i);
  await page.getByRole('button', { name: 'Minify CSS', exact: true }).click();
  await expect(minOut).not.toContainText('.empty');

  expect(thirdPartyRequests).toEqual([]);
});
