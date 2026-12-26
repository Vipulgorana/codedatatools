import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

/** The tools added from the list of 2026-12-27: the sample runs, and the download is what it says. */
const TOOLS: [slug: string, name: string, download: string | RegExp][] = [
  ['json-to-rust', 'JSON to Rust', 'types.rs'],
  ['xml-to-csv', 'XML to CSV', 'table.csv'],
  ['xml-to-excel', 'XML to Excel', /\.xlsx$/],
  ['excel-to-xml', 'Excel to XML', 'table.xml'],
  ['csv-splitter', 'CSV Splitter', /\.zip$/],
  ['excel-splitter', 'Excel Splitter', /\.zip$/],
  ['mock-data-generator', 'Mock Data Generator', 'mock-data.json'],
];

for (const [slug, name, download] of TOOLS)
  test(`${name}: the sample gives a file, and the page is accessible`, async ({ page }) => {
    await page.goto(`/${slug}`);
    const workspace = page.locator('[data-workspace]');
    await workspace.getByRole('button', { name: 'Sample', exact: true }).click();
    await expect(workspace).toHaveAttribute('data-status', 'success');
    const started = page.waitForEvent('download');
    await workspace
      .getByRole('button', { name: /^Download/ })
      .first()
      .click();
    const file = await started;
    expect(file.suggestedFilename()).toMatch(download);
    expect(readFileSync(await file.path()).length).toBeGreaterThan(0);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

const PICTURES: [slug: string, name: string, download: RegExp][] = [
  ['add-border-to-image', 'Add Border to Image', /^sample-border\.png$/],
  ['make-background-transparent', 'Transparent Background Maker', /^sample-transparent\.png$/],
  ['meme-maker', 'Meme Maker', /^sample-text\.png$/],
  ['zip-maker', 'ZIP File Maker', /^files\.zip$/],
];

for (const [slug, name, download] of PICTURES)
  test(`${name}: the sample gives a file, and the page is accessible`, async ({ page }) => {
    await page.goto(`/${slug}`);
    const workspace = page.locator('[data-workspace]');
    await workspace.getByRole('button', { name: 'Sample', exact: true }).click();
    await expect(workspace).toHaveAttribute('data-status', 'success');
    const started = page.waitForEvent('download');
    await workspace.getByRole('button', { name: /^Download( ZIP)?$/ }).click();
    const file = await started;
    expect(file.suggestedFilename()).toMatch(download);
    expect(readFileSync(await file.path()).length).toBeGreaterThan(0);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

const VIDEOS: [slug: string, button: string, download: RegExp][] = [
  ['extract-audio-from-video', '', /^clip-sound\.wav$/],
  ['mute-video', 'Remove sound', /^clip-sound-muted\.(mp4|webm)$/],
  ['trim-video', 'Trim video', /^clip-sound-trimmed\.(mp4|webm)$/],
  ['resize-video', 'Resize video', /^clip-sound-resized\.(mp4|webm)$/],
  ['compress-video', 'Compress video', /^clip-sound-compressed\.(mp4|webm)$/],
];

for (const [slug, button, download] of VIDEOS)
  test(`${slug}: a video gives a file that plays`, async ({ page }) => {
    await page.goto(`/${slug}`);
    const workspace = page.locator('[data-workspace]');
    await workspace.locator('input[type=file]').setInputFiles('tests/fixtures/clip-sound.webm');
    if (slug === 'compress-video') {
      // The field gets a suggestion once the video is read.
      await expect(workspace.locator('video')).toBeVisible();
      await workspace.getByLabel('Wanted size (MB)').fill('0.04');
    }
    if (button) await workspace.getByRole('button', { name: button }).click();
    await expect(workspace).toHaveAttribute('data-status', 'success', { timeout: 15_000 });
    // The player reads what was made.
    await expect
      .poll(() => workspace.locator('audio, video').evaluate((m: HTMLMediaElement) => m.readyState))
      .toBeGreaterThan(0);
    const started = page.waitForEvent('download');
    await workspace.getByRole('button', { name: /^Download/ }).click();
    const file = await started;
    expect(file.suggestedFilename()).toMatch(download);
    expect(readFileSync(await file.path()).length).toBeGreaterThan(1000);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  });
