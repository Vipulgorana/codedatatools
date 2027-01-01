/** On a big screen the settings column has no hole, and the next tools fill it (ADR-123). */
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/** Tools with the settings column of `FileStudio` or `ImageBatchWorkspace`. */
const TOOLS = readdirSync('src/registry/tools').flatMap((f) => {
  const source = readFileSync(`src/registry/tools/${f}`, 'utf8');
  return source.includes("status: 'published'") && source.includes("template: 'image'")
    ? [f.replace(/\.ts$/, '')]
    : [];
});

test.use({ viewport: { width: 1920, height: 919 } });
test.skip(({ isMobile }) => isMobile, 'a phone has one column');

/** The largest empty stretch between two things in the column. */
const largestGap = (page: Page) =>
  page.evaluate(() => {
    const column = document.querySelector('.cdt-studio-side');
    if (!column) return 0;
    let end = column.getBoundingClientRect().top;
    let gap = 0;
    const boxes = [...column.querySelectorAll('button, input, select, textarea, p, label, legend')]
      .filter((el) => el.checkVisibility())
      .map((el) => el.getBoundingClientRect())
      .filter((box) => box.width > 4 && box.height > 4)
      .sort((a, b) => a.top - b.top);
    for (const box of boxes) {
      gap = Math.max(gap, box.top - end);
      end = Math.max(end, box.bottom);
    }
    return gap;
  });

const PARTS = 3;
for (let part = 0; part < PARTS; part++)
  test(`the settings column has no hole, part ${part + 1}`, async ({ page }) => {
    test.setTimeout(120_000);
    for (const slug of TOOLS.filter((_, i) => i % PARTS === part)) {
      await page.goto(`/${slug}`);
      const workspace = page.locator('[data-workspace]').first();
      await expect(workspace, slug).toBeVisible();
      const sample = workspace.getByRole('button', { name: /^(Try a )?sample$/i }).first();
      if (!(await sample.isVisible())) continue;
      await sample.click();
      await expect(workspace, slug).not.toHaveAttribute('data-status', /empty|running|processing/);
      expect.soft(await largestGap(page), slug).toBeLessThan(80);
    }
  });

test('a listed tool starts with the finished file', async ({ page }) => {
  await page.goto('/image-compressor');
  await page.getByRole('button', { name: 'Try a sample' }).click();
  const next = page.getByRole('group', { name: 'Continue with this file in' });
  await next.getByRole('button', { name: 'Image Resizer' }).click();
  await expect(page).toHaveURL(/image-resizer$/);
  await expect(page.locator('[data-image-row]')).toContainText('compressed');
});

test('a video goes on to the next video tool', async ({ page }) => {
  await page.goto('/compress-video');
  await page
    .locator('[data-workspace] input[type=file]')
    .setInputFiles('tests/fixtures/clip-sound.webm');
  await page
    .getByRole('group', { name: 'Continue with this file in' })
    .getByRole('button', { name: 'Trim Video' })
    .click();
  await expect(page).toHaveURL(/trim-video$/);
  await expect(page.locator('[data-headline]')).toHaveText('clip-sound.webm');
});
