import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LEFT = 'name: demo\nversion: 1.0.0\n\nold line\nnote: runs in your browser';
const RIGHT =
  'name: demo\nversion: 1.2.0\n\n- extra\n- more\nnote: runs in your browser without uploads';

async function compare(page: Page, left: string, right: string): Promise<void> {
  for (const [side, text] of [
    ['left', left],
    ['right', right],
  ] as const)
    await page
      .locator(`[data-panel="${side}"] input[type=file]`)
      .setInputFiles({ name: `${side}.txt`, mimeType: 'text/plain', buffer: Buffer.from(text) });
  await page.getByRole('button', { name: 'Compare Text', exact: true }).click();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');
}

const row = (page: Page, kind: string) => page.locator(`[data-diff-row="${kind}"]`);

test.beforeEach(async ({ page }) => {
  await page.goto('/text-diff');
  await expect(page.locator('[data-panel="right"] .cm-content')).toBeAttached();
});

test('marks changed words in their lines, with filters, steps and editing', async ({
  page,
  isMobile,
}) => {
  await compare(page, LEFT, RIGHT);
  await expect(page.locator('[data-panel="left"]')).toBeHidden();
  await expect(page.getByText('5 differences', { exact: true })).toBeVisible();
  await expect(row(page, 'value')).toHaveCount(2);
  await expect(row(page, 'value').first().locator('mark')).toHaveText(['1.0.0', '1.2.0']);
  await expect(row(page, 'value').last().locator('mark')).toHaveText([' without uploads']);
  await expect(row(page, 'removed')).toContainText('old line');
  await expect(row(page, 'added')).toHaveCount(2);

  // A blank line keeps its height.
  const heights = await row(page, 'same').evaluateAll((els) =>
    els.map((e) => e.getBoundingClientRect().height),
  );
  expect(Math.min(...heights)).toBeGreaterThan(15);

  await page.getByRole('button', { name: 'Previous difference' }).click();
  await expect(page.getByText('5 of 5')).toBeVisible();
  await expect(page.locator('[data-active-row]')).toContainText('without uploads');
  await page.getByRole('checkbox', { name: '2 changed' }).uncheck();
  await expect(row(page, 'value')).toHaveCount(0);
  await expect(page.getByText('1 of 3')).toBeVisible();

  await page.getByRole('button', { name: isMobile ? 'Edit texts' : 'Edit right text' }).click();
  await expect(page.locator('[data-panel="right"] .cm-content')).toContainText('- extra');
  await page.keyboard.type('x');
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-stale', 'true');
});

test('word mode shows one text and steps through it', async ({ page }) => {
  await page.getByLabel('Granularity').selectOption('word');
  await compare(page, 'The quick fox', 'The slow fox');
  await expect(page.locator('[data-diff-view] del')).toHaveText('quick');
  await expect(page.locator('[data-diff-view] ins')).toHaveText('slow');
  await page.getByRole('button', { name: 'Next difference' }).click();
  await expect(page.locator('ins[data-active-diff]')).toHaveText('slow');
});

test('axe and 320 px, in both themes', async ({ page }) => {
  await compare(page, LEFT, RIGHT);
  await page.evaluate(() => window.scrollTo(0, 0)); // nothing half under the sticky header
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
