import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LEFT = {
  amount: 1499,
  customer: { email: 'aarav@example.com', verified: true },
  note: null,
  tags: ['web', 'checkout'],
};
const RIGHT = {
  tags: ['checkout', 'web', 'retry'],
  amount: '1499.00',
  settled: '2026-12-24',
  customer: { verified: true, email: 'aarav.patel@example.com' },
};

async function compare(page: Page, left: string, right: string): Promise<void> {
  for (const [side, text] of [
    ['left', left],
    ['right', right],
  ] as const)
    await page.locator(`[data-panel="${side}"] input[type=file]`).setInputFiles({
      name: `${side}.json`,
      mimeType: 'application/json',
      buffer: Buffer.from(text),
    });
  await page.getByRole('button', { name: 'Compare JSON', exact: true }).click();
}

const workspace = (page: Page) => page.locator('[data-workspace]');
const row = (page: Page, kind: string) => page.locator(`[data-diff-row="${kind}"]`);

test.beforeEach(async ({ page }) => {
  await page.goto('/json-diff');
  await expect(page.locator('[data-panel="right"] .cm-content')).toBeAttached();
});

test('marks each difference in the documents, and filters and steps through them', async ({
  page,
  isMobile,
}) => {
  await compare(page, JSON.stringify(LEFT), JSON.stringify(RIGHT));
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await expect(page.locator('[data-panel="left"]')).toBeHidden();

  await expect(page.getByText('7 differences', { exact: true })).toBeVisible();
  await expect(row(page, 'removed')).toContainText('"note": null');
  await expect(row(page, 'added')).toHaveCount(2);
  await expect(row(page, 'type')).toContainText('"1499.00"');
  await expect(row(page, 'value').first().locator('mark')).toHaveText(['.patel']);

  // Both versions of a field face each other, or follow each other on a phone.
  const boxes = await row(page, 'type')
    .locator('mark')
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  expect(boxes).toHaveLength(2);
  expect(boxes[0] === boxes[1]).toBe(!isMobile);

  await page.getByRole('button', { name: 'Next difference' }).click();
  await expect(page.getByText('2 of 7')).toBeVisible();
  await expect(page.locator('[data-active-row]')).toContainText('"settled"');

  await page.getByLabel(/value changed/).uncheck();
  await expect(row(page, 'value')).toHaveCount(0);
  await expect(page.getByText('2 of 4')).toBeVisible();

  await page.getByLabel('Show unchanged').uncheck();
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(page.locator('[data-entry]')).toHaveCount(4);
  await page.locator('[data-entry] button', { hasText: '$.settled' }).click();
  await expect(page.locator('[data-active-row]')).toContainText('"settled"');
});

test('Edit brings the editors back with the original text', async ({ page, isMobile }) => {
  const left = JSON.stringify(LEFT);
  await compare(page, left, JSON.stringify(RIGHT));
  await page.getByRole('button', { name: isMobile ? 'Edit JSON' : 'Edit left JSON' }).click();
  await expect(page.locator('[data-panel="left"] .cm-content')).toHaveText(left);
  await page.keyboard.type(' ');
  await expect(workspace(page)).toHaveAttribute('data-stale', 'true');
});

test('finds a difference far down in a large document', async ({ page }) => {
  test.setTimeout(60_000);
  const items = Array.from({ length: 60_000 }, (_, i) => i);
  await compare(page, JSON.stringify(items), JSON.stringify([...items.slice(0, -1), -1]));
  await expect(page.getByText('1 difference', { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Next difference' }).click();
  await expect(page.locator('[data-active-row]')).toContainText('59999');
  await expect(page.locator('[data-active-row]')).toBeInViewport();
  expect(await page.locator('[data-diff-row]').count()).toBeLessThan(1_000);
});

test('shows where an invalid document breaks', async ({ page }) => {
  await compare(page, '{}', '{\n  "a": 1,\n  "b": tru\n}');
  await expect(page.getByRole('alert')).toContainText(
    'Error in the right JSON at line 3, column 8',
  );
  await expect(page.locator('[data-panel="right"] .cm-error-line')).toContainText('tru');
  await page.getByRole('button', { name: 'Jump to line 3' }).click();
  await expect(page.locator('[data-panel="right"] .cm-content')).toBeFocused();
});

test('matches list items by id, ignores a field, swaps sides and exports', async ({
  page,
  isMobile,
  browserName,
}) => {
  // Only Chromium lets a test read the clipboard.
  const readsClipboard = browserName === 'chromium';
  if (readsClipboard) await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const left = { updatedAt: 1, users: [{ id: 1, n: 'Asha' }, { id: 2 }] };
  const right = { updatedAt: 2, users: [{ id: 2 }, { id: 3 }, { id: 1, n: 'Asha K' }] };
  if (isMobile) await page.locator('[data-settings-open]').click();
  await page.getByLabel('Lists', { exact: true }).selectOption('field');
  await expect(page.getByLabel('Match field')).toHaveValue('id');
  await page.getByLabel('Ignore fields', { exact: true }).fill('updatedAt');
  if (isMobile) await page.getByRole('button', { name: 'Done' }).click();
  await compare(page, JSON.stringify(left), JSON.stringify(right));

  await expect(page.getByText('2 differences', { exact: true })).toBeVisible();
  await expect(page.getByText('1 ignored')).toBeVisible();
  if (readsClipboard) {
    await page.getByRole('button', { name: 'Copy', exact: true }).click();
    await expect(page.getByText('Copied report')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      '~ $.users[0].n: "Asha" → "Asha K"',
    );
  }

  await page.getByLabel('Export as').selectOption('patch');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('changes.patch.json');

  // On a phone the differences take the place of "Swap sides"; "Edit JSON" brings it back.
  if ((page.viewportSize()?.width ?? 0) < 640)
    await page.getByRole('button', { name: 'Edit JSON' }).click();
  await page.getByRole('button', { name: 'Swap sides' }).click();
  await expect(row(page, 'removed').first()).toBeVisible();
  await expect(row(page, 'added')).toHaveCount(0);
});

test('user text is never read as HTML', async ({ page }) => {
  const attack = '<img src=x onerror="window.__xss=1">';
  await compare(page, JSON.stringify({ [attack]: 1 }), JSON.stringify({ a: attack }));
  await expect(row(page, 'removed')).toContainText('<img src=x');
  await expect(page.locator('[data-diff-results] img')).toHaveCount(0);
  expect(await page.evaluate(() => '__xss' in window)).toBe(false);
});

test('axe and 320 px, in both themes', async ({ page }) => {
  await compare(page, JSON.stringify(LEFT), JSON.stringify(RIGHT));
  await expect(row(page, 'type')).toBeVisible();
  for (const dark of [false, true]) {
    await page.evaluate((on) => document.documentElement.classList.toggle('dark', on), dark);
    await page.waitForTimeout(160); // colour transitions
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations).toEqual([]);
  }
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
