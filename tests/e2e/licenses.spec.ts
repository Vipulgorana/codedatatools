import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

test('the footer leads to the license page, which stays out of search results', async ({
  page,
}) => {
  await page.goto('/terms');
  await page.locator('footer').getByRole('link', { name: 'Open-Source Licenses' }).click();
  await expect(page).toHaveURL(/\/licenses$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Open-Source Licenses');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('a license text opens with the keyboard', async ({ page }) => {
  await page.goto('/licenses');
  const entry = page.locator('[data-notices] > li').filter({ hasText: 'react-dom' });
  const text = entry.getByText('Permission is hereby granted');
  await expect(text).toBeHidden();
  await entry.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(text).toBeVisible();
  await expect(text).toContainText('Copyright (c) Meta Platforms, Inc.');
});

for (const colorScheme of ['light', 'dark'] as const)
  test(`with every text open it fits 320 px and passes axe (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/licenses');
    await page
      .locator('[data-notices] details')
      .evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axe.violations).toEqual([]);
  });
