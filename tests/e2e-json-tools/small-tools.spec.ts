import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { enterText } from '../support/editor';

const workspace = (page: Page) => page.locator('[data-workspace]');

async function accessible(page: Page) {
  await page.setViewportSize({ width: 320, height: 700 });
  // The layout for phones is drawn a moment after the window changes, which WebKit makes visible.
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
    )
    .toBe(false);
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
}

for (const [id, input, expected] of [
  ['csv-to-sql', 'id,zip\n1,02139', "(1, '02139')"],
  ['csv-to-markdown', 'a,b\n1,2', '|   1 |   2 |'],
  ['html-to-markdown', '<h2>Hi</h2>', '## Hi'],
  ['json-to-excel', '[{"id":"00712"}]', '00712'],
  ['morse-code-translator', 'SOS', '... --- ...'],
] as const)
  test(`${id}: converts`, async ({ page }) => {
    await page.goto(`/${id}`);
    await enterText(page, input);
    await workspace(page).locator('[data-action="process"]').click();
    await expect(workspace(page)).toContainText(expected);
    await accessible(page);
  });

for (const [id, field, input, expected] of [
  ['roman-numeral-converter', 'Number', '2024', 'MMXXIV'],
  ['data-size-converter', 'Size', '2', '2,000,000,000,000 B'],
  ['color-contrast-checker', 'Text color', '#000000', '21:1'],
] as const)
  test(`${id}: converts while typing`, async ({ page }) => {
    await page.goto(`/${id}`);
    await workspace(page).getByRole('textbox', { name: field, exact: true }).fill(input);
    await expect(workspace(page)).toContainText(expected);
    await accessible(page);
  });

for (const [id, query, row] of [
  ['ascii-table', '0x41', '65'],
  ['http-status-codes', 'bad gateway', '502'],
] as const)
  test(`${id}: searches`, async ({ page }) => {
    await page.goto(`/${id}`);
    await workspace(page).getByRole('searchbox').fill(query);
    await expect(workspace(page).locator(`[data-row="${row}"]`)).toBeVisible();
    await accessible(page);
  });

test('discord-timestamp: a date in a zone', async ({ page }) => {
  await page.goto('/discord-timestamp');
  await workspace(page).getByLabel('Date and time', { exact: true }).fill('2026-01-16T20:00');
  await expect(workspace(page).locator('[data-style="F"]')).toContainText(/<t:\d{10}:F>/);
  await accessible(page);
});

test('css-gradient-generator: add a color and keep the middle colorful', async ({ page }) => {
  await page.goto('/css-gradient-generator');
  await workspace(page).getByRole('button', { name: 'Add color' }).click();
  await expect(workspace(page).locator('[data-stop]')).toHaveCount(3);
  await workspace(page).getByLabel('Keep the middle colorful').check();
  await expect(workspace(page).locator('[data-css]')).toContainText('in oklch');
  await accessible(page);
});

for (const [id, expected] of [
  ['random-number-generator', 'Number'],
  ['age-calculator', 'Born on a'],
  ['date-calculator', 'Days between'],
  ['aspect-ratio-calculator', '16:9'],
  ['hex-calculator', '0x104'],
  ['time-zone-converter', 'UTC'],
] as const)
  test(`${id}: shows a result on load`, async ({ page }) => {
    await page.goto(`/${id}`);
    await expect(workspace(page)).toContainText(expected);
    await accessible(page);
  });

for (const [id, expected] of [
  ['fancy-text-generator', 'Bold italic'],
  ['text-repeater', 'Repeated text'],
  ['caesar-cipher', 'Uryyb, Jbeyq!'],
  ['color-palette-generator', 'Triadic'],
  ['keyboard-tester', 'Keys tested'],
  ['password-strength-checker', 'Password'],
] as const)
  test(`${id}: shows its workspace`, async ({ page }) => {
    await page.goto(`/${id}`);
    await expect(workspace(page)).toContainText(expected);
    await accessible(page);
  });

test('keyboard-tester: marks a pressed key', async ({ page }) => {
  await page.goto('/keyboard-tester');
  await workspace(page).getByRole('application').focus();
  await page.keyboard.press('a');
  await expect(workspace(page).locator('[data-key="KeyA"]')).toHaveAttribute(
    'data-state',
    'tested',
  );
});

test('qr-code-scanner: reads a picture', async ({ page }) => {
  await page.goto('/qr-code-scanner');
  await workspace(page).locator('input[type="file"]').setInputFiles('tests/fixtures/qr-code.png');
  await expect(workspace(page).locator('[data-result-row="host"]')).toContainText('example.org');
  await accessible(page);
});

test('csv-viewer: sorts and filters', async ({ page }) => {
  await page.goto('/csv-viewer');
  await workspace(page).getByRole('button', { name: 'total' }).click();
  await expect(workspace(page).locator('tbody tr').first()).toContainText('Grace');
  await workspace(page).getByLabel('Filter rows').fill('london');
  await expect(workspace(page).locator('tbody tr')).toHaveCount(1);
  await accessible(page);
});

for (const [id, button, file] of [
  ['barcode-generator', 'Download SVG', 'barcode.svg'],
  ['barcode-generator', 'Download PNG', 'barcode.png'],
  ['base64-to-pdf', 'Download PDF', 'document.pdf'],
  ['text-to-pdf', 'Download PDF', 'text.pdf'],
] as const)
  test(`${id}: ${button}`, async ({ page }) => {
    await page.goto(`/${id}`);
    if (id === 'base64-to-pdf')
      await workspace(page).getByLabel('Base64 text').fill('JVBERi0xLjcKJSVFT0Y=');
    if (id === 'text-to-pdf') await workspace(page).getByLabel('Your text').fill('Hello');
    const download = page.waitForEvent('download');
    await workspace(page).getByRole('button', { name: button }).click();
    expect((await download).suggestedFilename()).toBe(file);
    await accessible(page);
  });

test('markdown-to-pdf: prints only the preview', async ({ page }) => {
  await page.goto('/markdown-to-pdf');
  await expect(workspace(page).locator('[data-print-area]')).toContainText('Meeting notes');
  await accessible(page);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-print-area]')).toBeVisible();
  await expect(page.locator('header').first()).toBeHidden();
  await expect(workspace(page).locator('textarea')).toBeHidden();
});

test('heic-to-jpg: converts under the site security policy', async ({ page }) => {
  await page.goto('/heic-to-jpg');
  await workspace(page).locator('input[type="file"]').setInputFiles('tests/fixtures/sample.heic');
  const download = page.waitForEvent('download');
  await workspace(page).getByRole('button', { name: 'Download', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('sample.jpg');
  await workspace(page).getByText('PNG', { exact: true }).click();
  await expect(workspace(page).locator('[data-heic-row]')).toContainText('sample.png');
  await accessible(page);
});

test('passport-photo-maker: photo and print sheet', async ({ page }) => {
  await page.goto('/passport-photo-maker');
  await workspace(page).getByRole('button', { name: 'Sample' }).click();
  for (const [button, file] of [
    ['Download', 'photo-35x45.jpg'],
    ['Download print sheet', 'photo-sheet-35x45.jpg'],
  ] as const) {
    const download = page.waitForEvent('download');
    await workspace(page).getByRole('button', { name: button, exact: true }).click();
    expect((await download).suggestedFilename()).toBe(file);
  }
  await accessible(page);
});

test('collage-maker: makes a picture from the sample images', async ({ page }) => {
  await page.goto('/collage-maker');
  await workspace(page).getByRole('button', { name: 'Try a sample' }).click();
  await expect(workspace(page)).toContainText('One picture of 2000 × 2000 px');
  await accessible(page);
});

test('signature-maker: draws and downloads', async ({ page }) => {
  await page.goto('/signature-maker');
  const box = await workspace(page).getByRole('img', { name: /Field/ }).boundingBox();
  if (!box) throw new Error('no signature field');
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 140, box.y + 60, { steps: 8 });
  await page.mouse.up();
  const download = page.waitForEvent('download');
  await workspace(page).getByRole('button', { name: 'Download PNG' }).click();
  expect((await download).suggestedFilename()).toBe('signature.png');
  await accessible(page);
});

for (const [id, fixture, button, file] of [
  ['video-to-gif', 'clip.webm', 'Download GIF', 'clip.gif'],
  ['gif-compressor', 'moving.gif', 'Download GIF', 'moving-small.gif'],
  ['audio-cutter', 'tone.wav', 'Download WAV', 'tone-cut.wav'],
] as const)
  test(`${id}: makes a file under the site security policy`, async ({ page }) => {
    await page.goto(`/${id}`);
    await workspace(page).locator('input[type="file"]').setInputFiles(`tests/fixtures/${fixture}`);
    if (id === 'video-to-gif')
      await workspace(page).getByRole('button', { name: 'Make GIF' }).click();
    const download = page.waitForEvent('download');
    await workspace(page).getByRole('button', { name: button }).click();
    expect((await download).suggestedFilename()).toBe(file);
    await accessible(page);
  });

test('jsonl-viewer: names the broken line', async ({ page }) => {
  await page.goto('/jsonl-viewer');
  await workspace(page).getByLabel('JSON Lines text').fill('{"id":1}\n{"id":2,}');
  await expect(workspace(page).locator('[data-summary]')).toHaveText('2 records, 1 invalid');
  await accessible(page);
});

test('the UUID guide reads an ID in the page', async ({ page }) => {
  await page.goto('/guides/uuid-v4-vs-v7');
  await page.getByLabel('UUID to read').fill('017f22e2-79b0-7cc3-98c4-dc0c0c07398f');
  await expect(page.locator('[data-uuid-reader]')).toContainText('2022-02-22T19:22:22.000Z');
});

test('mermaid-editor: draws every example and saves it', async ({ page }) => {
  await page.goto('/mermaid-editor');
  const preview = workspace(page).getByRole('img', { name: 'Preview of the diagram' });
  for (const value of ['sequence', 'class', 'state', 'er', 'gantt', 'flowchart']) {
    await workspace(page).getByLabel('Example').selectOption(value);
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await expect(preview).toBeVisible();
  }
  for (const [button, file] of [
    ['Download PNG', 'diagram.png'],
    ['Download SVG', 'diagram.svg'],
  ] as const) {
    const download = page.waitForEvent('download');
    await workspace(page).getByRole('button', { name: button }).click();
    expect((await download).suggestedFilename()).toBe(file);
  }
  await accessible(page);
  await workspace(page).getByLabel('Diagram text').fill('flowchart TD\n  A -->');
  await expect(workspace(page).getByRole('alert')).toBeVisible();
});

test('mermaid-editor: enlarges and clears the diagram', async ({ page }) => {
  await page.goto('/mermaid-editor');
  await expect(workspace(page).getByRole('img', { name: 'Preview of the diagram' })).toBeVisible();
  await workspace(page).getByRole('button', { name: 'Larger' }).click();
  await workspace(page).getByRole('button', { name: 'Enlarge' }).click();
  const large = page.getByRole('dialog', { name: 'Large view of the diagram' });
  await expect(large.getByRole('img', { name: 'Preview of the diagram' })).toBeVisible();
  await large.getByRole('button', { name: 'Close' }).click();
  await expect(large).toHaveCount(0);
  await workspace(page).getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'empty');
  await workspace(page).getByRole('button', { name: 'Sample', exact: true }).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
});

test('markdown-to-pdf: the chosen paper is the size of the printout', async ({ page }) => {
  await page.goto('/markdown-to-pdf');
  const pageRule = () =>
    page.evaluate(() =>
      document.adoptedStyleSheets.flatMap((s) => [...s.cssRules].map((r) => r.cssText)).join(),
    );
  await expect.poll(pageRule).toContain('a4');
  await workspace(page).getByLabel('Paper').selectOption('letter');
  await expect.poll(pageRule).toContain('letter');
});
