import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import type { Download, Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { enterText } from '../support/editor';

/** 120 × 80, 50 frames at 25 per second. Red on the left; blue on the right from frame 26 on. */
const FILE = 'tests/fixtures/animation.json';
const workspace = (page: Page) => page.locator('[data-workspace]');
const button = (page: Page, name: string) =>
  workspace(page).getByRole('button', { name, exact: true });
const bar = (page: Page) => workspace(page).getByRole('slider', { name: 'Frame' });
const frame = async (page: Page) => Number(await bar(page).inputValue());

async function openFile(page: Page) {
  await page.goto('/lottie-viewer');
  await workspace(page).locator('input[type="file"]').setInputFiles(FILE);
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
}

/** Size, and the pixels in the middle of the left square, the right square and the gap. */
async function readPng(page: Page, download: Download) {
  const png = readFileSync(await download.path()).toString('base64');
  return page.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context?.drawImage(image, 0, 0);
    const at = (x: number) => [
      ...(context?.getImageData(image.width * x, image.height / 2, 1, 1).data ?? []),
    ];
    return {
      width: image.width,
      height: image.height,
      red: at(0.25),
      blue: at(0.75),
      gap: at(0.5),
    };
  }, png);
}

async function save(page: Page) {
  const download = page.waitForEvent('download');
  await button(page, 'Save frame as PNG').click();
  return download;
}

async function accessible(page: Page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
}

test('lottie-viewer: plays at once, pauses, steps and ends', async ({ page }) => {
  await openFile(page);
  await expect(workspace(page).locator('[data-lottie-facts]')).toContainText('120 × 80 px');
  await expect(workspace(page).locator('[data-stage] svg')).toBeVisible();
  await expect.poll(() => frame(page)).toBeGreaterThan(3);
  await button(page, 'Pause').click();
  const stopped = await frame(page);
  await page.waitForTimeout(300);
  expect(await frame(page)).toBe(stopped);

  await bar(page).fill('10');
  await expect(workspace(page).locator('[data-frame]')).toHaveText('11 / 50');
  await bar(page).press('ArrowRight');
  await expect(workspace(page).locator('[data-frame]')).toHaveText('12 / 50');

  await workspace(page).getByLabel('Repeat').uncheck();
  await workspace(page).getByLabel('Speed').selectOption('3');
  await button(page, 'Play').click();
  await expect(button(page, 'Pause')).toBeVisible();
  await expect(button(page, 'Play')).toBeVisible(); // the end
  expect(await frame(page)).toBe(49);
  await button(page, 'Play').click();
  await expect.poll(() => frame(page)).toBeLessThan(49); // starts over
});

test('lottie-viewer: a saved frame has the right size, moment and background', async ({ page }) => {
  await openFile(page);
  await bar(page).fill('5');
  const first = await save(page);
  expect(first.suggestedFilename()).toBe('animation-frame-6.png');
  expect(await readPng(page, first)).toEqual({
    width: 120,
    height: 80,
    red: [255, 0, 0, 255],
    blue: [0, 0, 0, 0],
    gap: [0, 0, 0, 0],
  });

  await bar(page).fill('30');
  await workspace(page).getByLabel('Background').selectOption('white');
  await workspace(page).getByLabel('PNG size').selectOption({ label: '480 × 320 px' });
  expect(await readPng(page, await save(page))).toEqual({
    width: 480,
    height: 320,
    red: [255, 0, 0, 255],
    blue: [0, 0, 255, 255],
    gap: [255, 255, 255, 255],
  });
});

test('lottie-viewer: says what is wrong with a file, then plays the sample', async ({ page }) => {
  await page.goto('/lottie-viewer');
  const choose = (name: string, text: string) =>
    workspace(page)
      .locator('input[type="file"]')
      .setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
  await choose('data.json', '{"id": 1}');
  await expect(workspace(page).getByRole('alert')).toContainText('holds data, not an animation');
  await choose('a.lottie', 'PK\u0003\u0004');
  await expect(workspace(page).getByRole('alert')).toContainText('packed .lottie file');
  await button(page, 'Sample').click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await expect(workspace(page).getByRole('alert')).toHaveCount(0);
  await accessible(page);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  await accessible(page);
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('lottie-viewer: waits for Play', async ({ page }) => {
    await openFile(page);
    await page.waitForTimeout(300);
    expect(await frame(page)).toBe(0);
    await button(page, 'Play').click();
    await expect.poll(() => frame(page)).toBeGreaterThan(0);
  });
});

for (const [id, name] of [
  ['json-viewer', 'JSON Viewer'],
  ['json-formatter', 'JSON Formatter'],
] as const)
  test(`${id}: offers to play an animation, and only that`, async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => sent.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
    await page.goto(`/${id}`);
    const run = workspace(page).locator('[data-action="process"]');
    const play = button(page, 'Play it');
    await enterText(page, '{"layers": [1], "w": 3}');
    await run.click();
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await expect(play).toHaveCount(0);

    await workspace(page).locator('input[type="file"]').setInputFiles(FILE);
    // Without pressing the button: the result follows the input.
    await expect(play).toBeVisible();
    await expect(workspace(page)).toHaveAttribute('data-stale', 'false');
    await accessible(page);
    await play.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lottie Viewer');
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await expect(workspace(page).locator('[data-lottie-facts]')).toContainText('quokka-pulse');
    expect(new URL(page.url()).pathname).toBe('/lottie-viewer');
    expect(sent.filter((r) => !r.startsWith('GET ') || r.includes('quokka'))).toEqual([]);

    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    await expect(workspace(page).locator('.cm-content').first()).toContainText('quokka-pulse');
  });
