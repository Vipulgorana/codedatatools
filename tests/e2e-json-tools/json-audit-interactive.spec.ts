import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../e2e/fixtures';

const ALL_JSON_TOOLS = [
  { id: 'json-minifier', path: '/json-minifier', action: 'Minify JSON' },
  { id: 'json-formatter', path: '/json-formatter', action: 'Format JSON' },
  { id: 'json-validator', path: '/json-validator', action: 'Validate JSON' },
  { id: 'json-escape', path: '/json-escape', action: 'Escape JSON' },
  { id: 'json-unescape', path: '/json-unescape', action: 'Unescape JSON' },
  { id: 'json-to-csv', path: '/json-to-csv', action: 'Convert to CSV' },
  { id: 'json-to-yaml', path: '/json-to-yaml', action: 'Convert to YAML' },
  { id: 'json-to-xml', path: '/json-to-xml', action: 'Convert to XML' },
  { id: 'json-viewer', path: '/json-viewer', action: 'View JSON tree' },
  { id: 'json-diff', path: '/json-diff', action: 'Compare JSON' },
  { id: 'json-to-typescript', path: '/json-to-typescript', action: 'Generate TypeScript' },
  { id: 'json-repair', path: '/json-repair', action: 'Repair JSON' },
] as const;

test('all 12 JSON tools: zero third-party requests, URL privacy, XSS inertness, and zero horizontal overflow', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const thirdPartyRequests: string[] = [];
  const xssPayload =
    '{"xss":"<img src=x onerror=\\"window.__cdtXss=1\\"><script>window.__cdtXss=2</script>"}';

  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      thirdPartyRequests.push(req.url());
    }
  });

  for (const tool of ALL_JSON_TOOLS) {
    await page.goto(tool.path);
    await expect(page.locator('[data-workspace]')).toBeVisible();

    if (tool.id === 'json-diff') {
      await page.getByRole('button', { name: 'Sample' }).click();
    } else {
      await page.getByRole('button', { name: 'Sample', exact: true }).click();
    }
    await page.getByRole('button', { name: tool.action, exact: true }).click();
    await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');

    const dataHandlingLink = page
      .locator('[data-workspace]')
      .getByRole('link', { name: 'Limits and privacy', exact: true });
    await expect(dataHandlingLink, `${tool.id} missing Limits and privacy link`).toBeVisible();
    const dhHref = await dataHandlingLink.getAttribute('href');
    expect(dhHref, `${tool.id} invalid Limits and privacy anchor`).toMatch(/^#[a-z0-9-]+$/);
    if (dhHref) {
      await expect(page.locator(dhHref), `${tool.id} target ${dhHref} missing`).toBeAttached();
    }

    // URL must never carry user input or output
    expect(page.url()).not.toContain('?');
    expect(await page.evaluate(() => location.hash)).toBe('');

    // Stored preferences remain tiny keys only (no sample payload content stored)
    const leaked = await page.evaluate((sampleWord) => {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) ?? '';
        const v = localStorage.getItem(k) ?? '';
        if (k.startsWith('cdt:ws:') && v !== 'true' && v !== 'false') return `${k}=${v}`;
        if (v.includes(sampleWord)) return `${k} contains user text`;
      }
      return null;
    }, 'billing');
    expect(leaked, tool.id).toBeNull();

    // Check responsive viewport fit on 320px for Chromium desktop project
    if (info.project.name === 'chromium') {
      await page.setViewportSize({ width: 320, height: 700 });
      const overflow320 = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow320, `${tool.id} overflow at 320px`).toBe(false);
      await page.setViewportSize({ width: 1280, height: 800 });
    }
  }

  // Explicitly feed XSS-looking payloads through JSON Viewer and JSON Repair
  for (const target of ['/json-viewer', '/json-repair']) {
    await page.goto(target);
    await expect(page.locator('.cm-content').first()).toBeVisible();
    await page.locator('input[type=file]').setInputFiles({
      name: 'xss.json',
      mimeType: 'application/json',
      buffer: Buffer.from(xssPayload),
    });
    await page
      .getByRole('button', { name: target === '/json-viewer' ? 'View JSON tree' : 'Repair JSON' })
      .click();
    await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
    expect(
      await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
    ).toBeUndefined();
  }

  expect(thirdPartyRequests).toEqual([]);
});

test('json-viewer keyboard tree navigation & json-repair confirmable undoable apply', async ({
  page,
}, info) => {
  test.setTimeout(60_000);
  // 1. JSON Viewer roaming-tabindex keyboard navigation moves DOM focus on ArrowDown/ArrowUp
  await page.goto('/json-viewer');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'View JSON tree', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');

  const firstItem = page.getByRole('treeitem').first();
  await firstItem.focus();
  await expect(firstItem).toBeFocused();
  await page.keyboard.press('ArrowDown');
  const secondItem = page.getByRole('treeitem').nth(1);
  await expect(secondItem).toHaveAttribute('aria-selected', 'true');
  await expect(secondItem).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(firstItem).toHaveAttribute('aria-selected', 'true');
  await expect(firstItem).toBeFocused();

  // 2. JSON Repair: original input preserved until explicit Apply, then Undo restores it
  await page.goto('/json-repair');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Repair JSON', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-action="accept-repaired"]')).toBeVisible();

  await page.locator('[data-action="accept-repaired"]').click();
  await expect(page.locator('[data-action="accept-repaired"]')).toHaveCount(0);
  await expect(page.locator('[data-workspace]')).toContainText('This is already valid JSON');

  if (info.project.name === 'chromium') {
    await page.locator('[data-panel="input"] summary', { hasText: 'History' }).click();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await page.getByRole('button', { name: 'Repair JSON', exact: true }).click();
    await expect(page.locator('[data-workspace]')).toContainText('Added quotes around the key');
  }

  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
});
