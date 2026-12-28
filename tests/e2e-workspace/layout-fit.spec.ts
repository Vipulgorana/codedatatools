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
  await page.getByRole('button', { name: /^Sample/ }).click();
  await page.getByRole('button', { name: 'Before / after' }).click();
  await expect(page.locator('[data-before-after] img')).toHaveCount(2);
  const divider = page.getByRole('slider', { name: 'Divider between before and after' });
  await divider.fill('20');
  await expect(divider).toHaveValue('20');
});
