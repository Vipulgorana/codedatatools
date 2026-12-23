/** ADR-055: the preview draws user Markdown inside our own page, so this spec checks what gets there. */
import AxeBuilder from '@axe-core/playwright';
import { createServer, type AddressInfo } from 'node:net';
import { readFileSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';
import type { Page } from '@playwright/test';

const workspace = (page: Page) => page.locator('[data-workspace]');
const preview = (page: Page) => page.locator('[data-output-view]');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function openResult(page: Page) {
  const tab = page.getByRole('tab', { name: 'Result' });
  if (await tab.isVisible()) await tab.click();
}

async function upload(page: Page, text: string) {
  await page.locator('input[type=file]').setInputFiles({
    name: 'notes.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(text),
  });
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await openResult(page);
}

const violations = async (page: Page) =>
  (
    await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  ).violations.map((v) => v.id);

test('markdown-viewer: the preview follows typing and keeps its scroll position', async ({
  page,
}) => {
  await page.goto('/markdown-viewer');
  await upload(page, `# First\n\n${'Paragraph.\n\n'.repeat(80)}`);
  await expect(preview(page).getByRole('heading', { level: 1, name: 'First' })).toBeVisible();
  await preview(page).evaluate((el) => el.scrollTo(0, 400));
  const input = page.getByRole('tab', { name: 'Markdown' });
  if (await input.isVisible()) await input.click();
  await page.locator('[data-panel=input] .cm-content').press('ControlOrMeta+End');
  await page.keyboard.type('Typed **now**');
  await openResult(page);
  await expect(preview(page).locator('strong', { hasText: 'now' })).toHaveCount(1);
  // A hidden panel (phone tabs) loses its scroll position in every browser.
  if (!(await page.getByRole('tab', { name: 'Result' }).isVisible()))
    expect(await preview(page).evaluate((el) => el.scrollTop)).toBe(400);
});

test('markdown-viewer: sample, HTML view, options, download, narrow screen and axe', async ({
  page,
}) => {
  await page.goto('/markdown-viewer');
  await button(page, 'Sample').click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await openResult(page);
  await expect(preview(page).getByRole('table')).toBeVisible();
  await expect(preview(page).getByRole('checkbox', { name: 'Not done' })).toBeDisabled();
  expect(await violations(page)).toEqual([]);

  await page.setViewportSize({ width: 320, height: 700 });
  await openResult(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  await page.setViewportSize({ width: 1280, height: 800 });

  const html = button(page, 'HTML');
  await html.click();
  await expect(html).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-panel=output] .cm-content')).toContainText(
    '<h1>Weather CLI</h1>',
  );
  expect(await violations(page)).toEqual([]);

  await page.getByRole('combobox', { name: 'HTML output' }).selectOption('page');
  await expect(page.locator('[data-panel=output] .cm-content')).toContainText(
    '<title>Weather CLI</title>',
  );
  const downloading = page.waitForEvent('download');
  await button(page, 'Download').click();
  const file = await downloading;
  expect(file.suggestedFilename()).toBe('document.html');
  expect(readFileSync(await file.path(), 'utf8')).toMatch(/^<!doctype html>\n/);
});

test('markdown-viewer: hostile Markdown runs nothing, loads nothing and stays text', async ({
  page,
}) => {
  // Counts raw connections: a browser can reveal the visitor without sending a request (ADR-050).
  let connections = 0;
  const server = createServer((socket) => {
    connections++;
    socket.destroy();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const remote = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  await page.goto('/markdown-viewer');
  await page.waitForLoadState('networkidle');
  const sent: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('blob:') && !/\/_astro\//.test(r.url())) sent.push(r.url());
  });
  await upload(
    page,
    `![a](${remote}/a.png) ![b](/leak.png) ![c](data:image/svg+xml,<svg/onload=window.__x=1>)
<img src="${remote}/b.png" onerror="window.__x=1"> <script>window.__x=1</script>

<iframe src="${remote}/c"></iframe>
<style>body { display: none }</style>

[js](javascript:window.__x=1) [data](data:text/html,x) [relative](/tools) [site](${remote}/d "t")
<b style="position:fixed">styled</b> <kbd>K</kbd>

CANARY7f3a`,
  );
  const area = preview(page);
  await expect(area).toContainText('CANARY7f3a');
  await expect(area.locator('img, script, iframe, style, [style], form')).toHaveCount(0);
  await expect(area.locator('kbd')).toHaveText('K');
  // Only the web address is a link, and it opens apart from this page.
  await expect(area.locator('a')).toHaveCount(1);
  const link = area.getByRole('link', { name: 'site' });
  await expect(link).toHaveAttribute('href', `${remote}/d`);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer nofollow');
  await area.getByText('js', { exact: true }).click();
  await area.getByText('relative', { exact: true }).click();
  await page.waitForTimeout(500);
  server.close();
  expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/markdown-viewer');
  expect(await page.evaluate(() => (window as unknown as { __x?: number }).__x)).toBeUndefined();
  expect(sent).toEqual([]);
  expect(connections).toBe(0);
});
