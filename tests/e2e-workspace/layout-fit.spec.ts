/** Tool pages use the screen they are on (ADR-116). */
import { expect, test } from '@playwright/test';

test.describe('on a laptop screen', () => {
  test.use({ viewport: { width: 1366, height: 650 } });

  test('a text tool shows its status bar without scrolling', async ({ page }) => {
    await page.goto('/json-formatter');
    await page.getByRole('button', { name: /^Sample/ }).click();
    const bar = page.getByText('Valid JSON', { exact: true });
    await expect(bar).toBeVisible();
    await expect(bar).toBeInViewport();
  });

  test('many settings stand beside the editors, and the chart is in view', async ({ page }) => {
    await page.goto('/chart-maker');
    const workspace = page.locator('[data-workspace]');
    await workspace.getByRole('button', { name: 'Sample', exact: true }).click();
    const chart = workspace.locator('[data-figure]');
    await expect(chart).toBeInViewport({ ratio: 0.9 });
    const panel = workspace.getByLabel('Group', { exact: true });
    const edge = await chart.evaluate((el) => el.getBoundingClientRect().right);
    expect(await panel.evaluate((el) => el.getBoundingClientRect().left)).toBeGreaterThan(edge - 1);
  });

  test('the file button of a tool with many settings is in view', async ({ page }) => {
    await page.goto('/meme-maker');
    await expect(page.locator('[data-action="choose"]')).toBeInViewport();
  });

  test('the button of an empty picture tool opens the file dialog', async ({ page }) => {
    await page.goto('/crop-image');
    const chooser = page.waitForEvent('filechooser');
    await page.locator('[data-action="choose"]').click();
    await chooser;
  });

  test('a result view that is still empty offers a sample', async ({ page }) => {
    await page.goto('/json-validator');
    await page.getByRole('button', { name: 'Try a sample' }).click();
    await expect(page.getByText('Valid JSON', { exact: true }).first()).toBeVisible();
  });

  test('a text comparison can be read side by side or unified', async ({ page }) => {
    await page.goto('/text-diff');
    await page.getByRole('button', { name: 'Sample', exact: true }).click();
    await page.getByRole('button', { name: 'Compare text' }).click();
    await expect(page.getByRole('region', { name: 'Side-by-side comparison' })).toBeVisible();
    await page.getByRole('button', { name: 'Unified' }).click();
    await expect(page.getByRole('region', { name: 'Inline comparison' })).toBeVisible();
  });
});

test('a compressed image can be compared with the original', async ({ page }) => {
  await page.goto('/image-compressor');
  await page.getByRole('button', { name: 'Try a sample' }).click();
  await page.getByRole('button', { name: 'Before / after' }).click();
  await expect(page.locator('[data-before-after] img')).toHaveCount(2);
  const divider = page.getByRole('slider', { name: 'Divider between before and after' });
  await divider.fill('20');
  await expect(divider).toHaveValue('20');
});

test('the arrow keys step through differences, but not while writing', async ({ page }) => {
  for (const [path, button] of [
    ['/text-diff', 'Compare text'],
    ['/json-diff', 'Compare JSON'],
  ] as const) {
    await page.goto(path);
    await page.getByRole('button', { name: 'Sample', exact: true }).click();
    await page.getByRole('button', { name: button }).click();
    const position = page.locator('[data-diff-results]').getByText(/^\d+ of \d+$/);
    await expect(position).toHaveText(/^1 of/);
    await page.keyboard.press('ArrowDown');
    await expect(position).toHaveText(/^2 of/);
    await page.keyboard.press('ArrowUp');
    await expect(position).toHaveText(/^1 of/);
  }
  // In a field the arrows stay with the field.
  await page.getByLabel('Export as').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-diff-results]').getByText(/^1 of \d+$/)).toBeVisible();
});

test('going back to an earlier image setting shows its result again', async ({ page }) => {
  await page.goto('/image-compressor');
  const workspace = page.locator('[data-workspace]');
  await workspace.getByRole('button', { name: 'Try a sample' }).click();
  const result = workspace.locator('[data-image-result]');
  await expect(workspace).toHaveAttribute('data-status', 'success');
  const first = await result.innerText();
  await workspace.getByText('Smallest', { exact: true }).click();
  await expect(result).not.toHaveText(first);
  await expect(workspace).toHaveAttribute('data-status', 'success');
  await workspace.getByText('Balanced', { exact: true }).click();
  await expect(result).toHaveText(first);
  await expect(workspace.getByRole('progressbar')).toHaveCount(0);
});
