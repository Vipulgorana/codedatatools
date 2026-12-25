import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { detectImage } from '../../src/engines/image-shared';
import { expect, test } from '../e2e/fixtures';
import { savedFile } from '../support/saved-file';
import { chooseSetting, fillSetting } from '../support/settings';

test.use({ trace: 'off' }); // see image-tools.spec.ts

const workspace = (page: Page) => page.locator('[data-workspace]');
const file = (name: string, buffer: Buffer, mimeType = 'image/png') => ({ name, mimeType, buffer });

/** Draws in the browser: the left half in one color, the right half in another. */
async function draw(page: Page, width: number, height: number, left: string, right: string) {
  const url = await page.evaluate(
    ({ width, height, left, right }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('no canvas');
      context.fillStyle = left;
      context.fillRect(0, 0, width / 2, height);
      context.fillStyle = right;
      context.fillRect(width / 2, 0, width / 2, height);
      return canvas.toDataURL('image/png');
    },
    { width, height, left, right },
  );
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}

const pixel = (page: Page, bytes: Buffer, x: number, y: number) =>
  page.evaluate(
    async ({ base64, x, y }) => {
      const image = new Image();
      image.src = `data:;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context?.drawImage(image, 0, 0);
      return [...(context?.getImageData(x, y, 1, 1).data ?? [])];
    },
    { base64: bytes.toString('base64'), x, y },
  );

async function open(page: Page, id: string, ...files: ReturnType<typeof file>[]) {
  await page.goto(`/${id}`);
  await expect(workspace(page)).toBeVisible();
  if (files.length) await workspace(page).locator('input[type=file]').setInputFiles(files);
}

async function save(page: Page, isOpened = false) {
  await expect(workspace(page)).toHaveAttribute('data-status', 'success', { timeout: 20_000 });
  const button = workspace(page).getByRole('button', { name: /^Download( all \(ZIP\))?$/ });
  await expect(button).not.toHaveAttribute('aria-disabled', 'true');
  return savedFile(page, () => button.click(), isOpened);
}

async function checkPage(page: Page) {
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
}

test('crop-image: a square by shape and a size in pixels', async ({ page }) => {
  await page.goto('/crop-image');
  const wide = await draw(page, 400, 200, '#ff0000', '#0000ff');
  await open(page, 'crop-image', file('wide.png', wide));
  await workspace(page).getByLabel('Shape').selectOption({ label: 'Square (1:1)' });
  let saved = await save(page);
  expect(saved.name).toBe('wide-cropped.png');
  expect(detectImage(saved.bytes)).toMatchObject({ width: 200, height: 200 });
  expect(await pixel(page, saved.bytes, 50, 50)).toEqual([255, 0, 0, 255]);
  expect(await pixel(page, saved.bytes, 150, 50)).toEqual([0, 0, 255, 255]);
  await workspace(page).getByLabel('Shape').selectOption({ label: 'Free' });
  await workspace(page).getByRole('spinbutton', { name: 'Width' }).fill('80');
  await workspace(page).getByRole('spinbutton', { name: 'Left' }).fill('0');
  saved = await save(page);
  expect(detectImage(saved.bytes)).toMatchObject({ width: 80, height: 200 });
  expect(await pixel(page, saved.bytes, 79, 10)).toEqual([255, 0, 0, 255]);
  await checkPage(page);
});

test('blur-image: only the boxed part changes', async ({ page }) => {
  await page.goto('/blur-image');
  const wide = await draw(page, 400, 200, '#ff0000', '#0000ff');
  await open(page, 'blur-image', file('wide.png', wide));
  await workspace(page).getByRole('button', { name: 'Add box' }).click();
  await workspace(page).getByLabel('Hide with').selectOption({ label: 'Black box' });
  const saved = await save(page);
  expect(saved.name).toBe('wide-blurred.png');
  expect(await pixel(page, saved.bytes, 200, 100)).toEqual([0, 0, 0, 255]);
  expect(await pixel(page, saved.bytes, 20, 20)).toEqual([255, 0, 0, 255]);
  expect(await pixel(page, saved.bytes, 380, 180)).toEqual([0, 0, 255, 255]);
  await checkPage(page);
});

test('remove-image-metadata: finds and removes a comment', async ({ page }) => {
  await page.goto('/remove-image-metadata');
  const png = await draw(page, 20, 10, '#ff0000', '#0000ff');
  const note = Buffer.concat([
    Buffer.from([0, 0, 0, 10]),
    Buffer.from('tEXtAuthor\0Ana'),
    Buffer.alloc(4),
  ]);
  const tagged = Buffer.concat([png.subarray(0, -12), note, png.subarray(-12)]);
  await open(page, 'remove-image-metadata', file('photo.png', tagged));
  await expect(page.locator('[data-image-row]')).toContainText('Text: Author');
  const saved = await save(page);
  expect(saved.name).toBe('photo-clean.png');
  expect(saved.bytes.includes('Ana')).toBe(false);
  expect(saved.bytes.equals(png)).toBe(true);
  await checkPage(page);
});

test('merge-images: stacked, then side by side', async ({ page }) => {
  await page.goto('/merge-images');
  const red = await draw(page, 100, 50, '#ff0000', '#ff0000');
  const blue = await draw(page, 200, 100, '#0000ff', '#0000ff');
  await open(page, 'merge-images', file('red.png', red), file('blue.png', blue));
  let saved = await save(page);
  expect(detectImage(saved.bytes)).toMatchObject({ width: 100, height: 100 });
  expect(await pixel(page, saved.bytes, 50, 25)).toEqual([255, 0, 0, 255]);
  expect(await pixel(page, saved.bytes, 50, 75)).toEqual([0, 0, 255, 255]);
  await workspace(page).getByRole('button', { name: 'Move blue.png earlier' }).click();
  await chooseSetting(page, 'Layout', { label: 'Side by side' });
  saved = await save(page);
  expect(detectImage(saved.bytes)).toMatchObject({ width: 200, height: 50 });
  expect(await pixel(page, saved.bytes, 50, 25)).toEqual([0, 0, 255, 255]);
  await checkPage(page);
});

test('split-image: pieces in one ZIP file', async ({ page }) => {
  await page.goto('/split-image');
  const wide = await draw(page, 400, 200, '#ff0000', '#0000ff');
  await open(page, 'split-image', file('wide.png', wide));
  await fillSetting(page, 'Columns', '2');
  await expect(workspace(page).locator('[data-made-note]')).toContainText('2 pieces');
  const saved = await save(page);
  expect(saved.name).toBe('pieces.zip');
  expect(saved.bytes.includes('wide-1-1')).toBe(true);
  expect(saved.bytes.includes('wide-1-2')).toBe(true);
  await checkPage(page);
});

test('gif-maker: an animation that the browser can play', async ({ page, browserName }) => {
  await page.goto('/gif-maker');
  const red = await draw(page, 60, 40, '#ff0000', '#ff0000');
  const blue = await draw(page, 60, 40, '#0000ff', '#0000ff');
  await open(page, 'gif-maker', file('a.png', red), file('b.png', blue));
  await expect(workspace(page).locator('[data-made-note]')).toContainText('2 frames of 480 × 320');
  await fillSetting(page, 'Width (px)', '60');
  await expect(workspace(page).locator('[data-made-note]')).toContainText('2 frames of 60 × 40');
  const saved = await save(page, browserName === 'firefox');
  expect(saved.name).toBe('animation.gif');
  expect(saved.bytes.subarray(0, 6).toString()).toBe('GIF89a');
  expect(await pixel(page, saved.bytes, 10, 10)).toEqual([255, 0, 0, 255]);
  if (browserName === 'chromium') {
    const frames = await page.evaluate(async (base64) => {
      const data = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const decoder = new ImageDecoder({ data, type: 'image/gif' });
      await decoder.tracks.ready;
      await decoder.completed;
      const second = await decoder.decode({ frameIndex: 1 });
      const canvas = document.createElement('canvas');
      canvas.width = 60;
      canvas.height = 40;
      const context = canvas.getContext('2d');
      context?.drawImage(second.image, 0, 0);
      return {
        count: decoder.tracks.selectedTrack?.frameCount,
        color: [...(context?.getImageData(10, 10, 1, 1).data ?? [])],
      };
    }, saved.bytes.toString('base64'));
    expect(frames).toEqual({ count: 2, color: [0, 0, 255, 255] });
  }
  await checkPage(page);
});
