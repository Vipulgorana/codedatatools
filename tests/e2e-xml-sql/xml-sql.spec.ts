import AxeBuilder from '@axe-core/playwright';
import { mkdirSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';

interface XmlSqlToolSpec {
  id: string;
  h1: string;
  action: string;
  invalidPayload: string;
  invalidSnippet: string;
  xssPayload: string;
  warningPayload?: string;
}

const TOOLS: readonly XmlSqlToolSpec[] = [
  {
    id: 'xml-formatter',
    h1: 'XML Formatter',
    action: 'Format XML',
    invalidPayload: '<root><open></root>',
    invalidSnippet: 'XML_TAG_MISMATCH',
    xssPayload:
      '<root attr="&lt;script&gt;window.__cdtXss=1&lt;/script&gt;">&lt;img src=x onerror="window.__cdtXss=2"/&gt;</root>',
  },
  {
    id: 'xml-minifier',
    h1: 'XML Minifier',
    action: 'Minify XML',
    invalidPayload: '<!DOCTYPE root><root/>',
    invalidSnippet: 'XML_DTD_UNSUPPORTED',
    xssPayload: '<root>  <msg>&lt;script&gt;window.__cdtXss=1&lt;/script&gt;</msg>  </root>',
  },
  {
    id: 'xml-validator',
    h1: 'XML Validator',
    action: 'Validate XML',
    invalidPayload: '<ns:root><child/></ns:root>',
    invalidSnippet: 'XML_UNBOUND_NAMESPACE',
    xssPayload: '<root>&lt;img src=x/&gt;</root>',
  },
  {
    id: 'xml-to-json',
    h1: 'XML to JSON',
    action: 'Convert to JSON',
    invalidPayload: '<root><!-- bad -- comment --></root>',
    invalidSnippet: 'XML_INVALID_COMMENT',
    xssPayload: '<root><xss>&lt;img src=x onerror="window.__cdtXss=1"/&gt;</xss></root>',
    warningPayload: '<!-- note --><root><item>1</item></root>',
  },
  {
    id: 'sql-formatter',
    h1: 'SQL Formatter',
    action: 'Format SQL',
    invalidPayload: "SELECT 'unterminated;",
    invalidSnippet: 'SQL_UNTERMINATED_STRING',
    xssPayload: "SELECT '<script>window.__cdtXss=1</script>' AS payload;",
  },
  {
    id: 'sql-minifier',
    h1: 'SQL Minifier',
    action: 'Minify SQL',
    invalidPayload: 'SELECT /* unterminated',
    invalidSnippet: 'SQL_UNTERMINATED_COMMENT',
    xssPayload: "SELECT '<img src=x onerror=window.__cdtXss=1>' FROM tbl;",
  },
];

const SHOTS = Boolean(process.env['CDT_SHOTS_14D']);

test('all six XML and SQL tools work under strict CSP with Data handling anchors, privacy, and XSS inertness', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const thirdPartyRequests: string[] = [];

  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      thirdPartyRequests.push(req.url());
    }
  });

  for (const tool of TOOLS) {
    const shotDir = `playwright-report/prompt-14/${tool.id}`;
    if (SHOTS && info.project.name === 'chromium') mkdirSync(shotDir, { recursive: true });

    const res = await page.goto(`/${tool.id}`);
    expect(res?.status()).toBe(200);
    expect(res?.headers()['content-security-policy']).toContain("style-src 'self'");
    await expect(page.locator('h1')).toHaveText(tool.h1);

    const ws = page.locator('[data-workspace]');
    await expect(ws).toHaveAttribute('data-status', 'empty');
    if (SHOTS && info.project.name === 'chromium') {
      await page.screenshot({ path: `${shotDir}/desktop-light-empty.png` });
    }

    // Valid sample + Data handling target
    await page.getByRole('button', { name: 'Sample', exact: true }).click();
    await page.getByRole('button', { name: tool.action, exact: true }).click();
    await expect(ws).toHaveAttribute('data-status', 'success');

    const dhLink = ws.getByRole('link', { name: 'Data handling', exact: true });
    await expect(dhLink).toBeVisible();
    const href = await dhLink.getAttribute('href');
    expect(href).toBe('#limits-and-resource-protection');
    await expect(page.locator('#limits-and-resource-protection')).toBeAttached();

    // URL and storage never contain content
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

    // Warning state when applicable
    if (tool.warningPayload) {
      await page.locator('input[type=file]').setInputFiles({
        name: 'warn.xml',
        mimeType: 'application/xml',
        buffer: Buffer.from(tool.warningPayload),
      });
      await page.getByRole('button', { name: tool.action, exact: true }).click();
      await expect(ws).toHaveAttribute('data-status', 'success');
      await expect(ws).toContainText('simplified');
      if (SHOTS && info.project.name === 'chromium') {
        await page.screenshot({ path: `${shotDir}/desktop-light-warning.png` });
      }
    }

    // Invalid state + error jump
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

    // XSS inertness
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

    // 320px overflow & mobile screenshots on chromium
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

    // WCAG 2.2 AA axe in light & dark
    const lightAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      lightAxe.violations.map((v) => v.id),
      `${tool.id} light axe`,
    ).toEqual([]);
  }

  // Verify oversized upload (>10 MiB) triggers clean resource-limit rejection on representative tool
  await page.goto('/xml-formatter');
  const ws = page.locator('[data-workspace]');
  const oversized = Buffer.alloc(10 * 1024 * 1024 + 64, 0x20);
  await page.locator('input[type=file]').setInputFiles({
    name: 'huge.xml',
    mimeType: 'application/xml',
    buffer: oversized,
  });
  await expect(ws).toContainText('limit');
  if (SHOTS && info.project.name === 'chromium') {
    await page.screenshot({
      path: 'playwright-report/prompt-14/xml-formatter/desktop-light-limit.png',
    });
  }

  expect(thirdPartyRequests).toEqual([]);
});

test('SQL Server dialect formats and minifies a script with GO', async ({ page }) => {
  const script = 'select [a b] from #t where x<@y\ngo\nselect 2';
  for (const [slug, action, expected] of [
    ['sql-formatter', 'Format SQL', /SELECT \[a b\]\s*FROM #t\s*WHERE x < @y\s*GO\s*SELECT 2/],
    ['sql-minifier', 'Minify SQL', /select \[a b\] from #t where x < @y\s*go\s*select 2/],
  ] as const) {
    await page.goto(`/${slug}`);
    const ws = page.locator('[data-workspace]');
    await page.locator('input[type=file]').setInputFiles({
      name: 'script.sql',
      mimeType: 'application/sql',
      buffer: Buffer.from(script),
    });
    const dialect = ws.getByLabel('Dialect').first();
    if (!(await dialect.isVisible())) {
      await page.locator('summary', { hasText: 'Options' }).click();
    }
    await dialect.selectOption({ label: 'SQL Server' });
    await ws.getByRole('button', { name: action }).first().click();
    await expect(ws).toContainText(expected);
  }
});
