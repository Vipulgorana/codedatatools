/** Empty tools look alike, and what a visitor needs next stays in reach (ADR-124). */
import { existsSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const workspace = (page: Page) => page.locator('[data-workspace]').first();
const PHOTO = 'public/examples/photos/coffee.jpg';

test('empty file tools have one height, one gap and one place for the button', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'compares the wide layout');
  await page.setViewportSize({ width: 1366, height: 637 });
  const seen = new Set<string>();
  for (const slug of [
    'image-compressor',
    'compress-pdf',
    'collage-maker',
    'crop-image',
    'zip-maker',
    'audio-cutter',
    'qr-code-scanner',
  ]) {
    await page.goto(`/${slug}`);
    await expect(workspace(page).locator('[data-no-upload]'), slug).toBeVisible();
    seen.add(
      await page.evaluate(() => {
        const box = (s: string) => document.querySelector(s)?.getBoundingClientRect();
        const card = box('.cdt-studio, .cdt-card');
        const button = box('[data-action="choose"]');
        const line = box('[data-no-upload]');
        if (!card || !button || !line) return 'missing';
        return [card.height, button.top - card.top, line.top - button.bottom]
          .map(Math.round)
          .join();
      }),
    );
  }
  expect([...seen]).toHaveLength(1);
  expect([...seen][0]).toMatch(/,16$/);
});

test('every kind of file tool has a sample that opens', async ({ page, browserName }) => {
  // The test build of WebKit has no video codecs, so its own error is tested elsewhere.
  test.skip(browserName === 'webkit', 'needs video and sound codecs');
  test.setTimeout(90_000);
  for (const slug of [
    'trim-video',
    'video-to-gif',
    'audio-cutter',
    'gif-compressor',
    'qr-code-scanner',
    'text-to-pdf',
    'base64-to-pdf',
  ]) {
    await page.goto(`/${slug}`);
    await workspace(page).getByRole('button', { name: 'Try a sample' }).click();
    await expect(workspace(page), slug).not.toHaveAttribute('data-status', /empty|invalid/);
    await expect(workspace(page).getByRole('alert'), slug).toHaveCount(0);
  }
});

test('more images can be added below the list', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone keeps Add images in view instead');
  await page.goto('/collage-maker');
  await workspace(page).getByRole('button', { name: 'Try a sample' }).click();
  const rows = workspace(page).locator('[data-image-row]');
  await expect(rows).toHaveCount(2);
  const chooser = page.waitForEvent('filechooser');
  await workspace(page).locator('[data-add-more]').click();
  await (await chooser).setFiles(PHOTO);
  await expect(rows).toHaveCount(3);
});

test('on a phone the buttons of a collage stay in view', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/collage-maker');
  expect(existsSync(PHOTO)).toBe(true);
  await workspace(page)
    .locator('input[type=file]')
    .setInputFiles(Array.from({ length: 8 }, () => PHOTO));
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await page.evaluate(() => scrollTo(0, 330));
  const download = workspace(page).getByRole('button', { name: 'Download' });
  await expect(download).toBeInViewport({ ratio: 1 });
  const header = await page.locator('header').first().boundingBox();
  const button = await download.boundingBox();
  expect(button?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));
});

test('hiding the settings moves the focus to the button that brings them back', async ({
  page,
}) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'a phone has a sheet');
  await page.goto('/image-compressor');
  await workspace(page).getByRole('button', { name: 'Try a sample' }).click();
  await workspace(page).getByRole('button', { name: 'Hide settings' }).press('Enter');
  const show = workspace(page).getByRole('button', { name: 'Show settings' });
  await expect(show).toBeFocused();
  await show.press('Enter');
  await expect(workspace(page).getByRole('button', { name: 'Hide settings' })).toBeFocused();
});

test('the list of next tools stays after another quality is chosen', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 919 });
  await page.goto('/image-compressor');
  await workspace(page).getByRole('button', { name: 'Try a sample' }).click();
  const next = page.getByRole('group', { name: 'Continue with this file in' });
  await expect(next).toBeVisible();
  await workspace(page).getByText('Smallest', { exact: true }).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await expect(next).toBeVisible();
});

test('on a phone the size limit stands above the picture', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/image-compressor');
  await workspace(page).getByRole('button', { name: 'Try a sample' }).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  const main = workspace(page).getByRole('group', { name: 'Main options' });
  await expect(main).toHaveCount(1);
  await expect(main.getByText('Make it smaller than')).toBeInViewport();
  await main.getByRole('button', { name: /^20\s*KB$/ }).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await expect(main.getByRole('spinbutton')).toHaveValue('20');
});
