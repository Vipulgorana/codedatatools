/**
 * Prompt 22 — accessibility of every implemented tool in the states that page-level axe runs miss:
 * out-of-date results, messages, forced colors, focus after a control disappears, and 320 px.
 */
import { readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { PUBLISHED_COUNT } from '../support/catalogue';
import { startManual } from '../support/settings';

const TOOLS = readdirSync('src/registry/tools').flatMap((f) => {
  const src = readFileSync(`src/registry/tools/${f}`, 'utf8');
  return /^ {2}engine: /m.test(src) ? [f.replace(/\.ts$/, '')] : [];
});
const FORM_ONLY = new Set([
  'color-converter',
  'uuid-generator',
  'password-generator',
  'random-string-generator',
  'unix-timestamp-converter',
  'cron-expression-parser',
  'number-base-converter',
  'subnet-calculator',
  'venn-diagram-maker',
  'lorem-ipsum-generator',
  'image-converter',
  'image-compressor',
  'image-resizer',
  'image-color-picker',
  'remove-image-metadata',
  'merge-images',
  'split-image',
  'gif-maker',
  'crop-image',
  'blur-image',
  'rotate-image',
  'black-and-white-image',
  'watermark-image',
  'round-image-corners',
  'extract-audio-from-video',
  'mute-video',
  'trim-video',
  'resize-video',
  'compress-video',
  'add-border-to-image',
  'make-background-transparent',
  'meme-maker',
  'zip-maker',
  'png-to-ico',
  'change-image-dpi',
  'images-to-pdf',
  'bcrypt-generator',
  'px-to-rem',
  'invisible-character',
  'merge-pdf',
  'split-pdf',
  'organize-pdf',
  'compress-pdf',
  'pdf-to-jpg',
  'protect-pdf',
  'unlock-pdf',
  'add-page-numbers-to-pdf',
  'watermark-pdf',
  'rotate-pdf',
  'flatten-pdf',
  'pdf-pages-per-sheet',
  'edit-pdf-metadata',
  'extract-images-from-pdf',
  'pdf-to-text',
  'crop-pdf',
  'sign-pdf',
  'redact-pdf',
  'discord-timestamp',
  'roman-numeral-converter',
  'data-size-converter',
  'color-contrast-checker',
  'ascii-table',
  'http-status-codes',
  'css-gradient-generator',
  'qr-code-generator',
  'chmod-calculator',
  'fancy-text-generator',
  'text-repeater',
  'caesar-cipher',
  'color-palette-generator',
  'keyboard-tester',
  'password-strength-checker',
  'random-number-generator',
  'age-calculator',
  'date-calculator',
  'aspect-ratio-calculator',
  'hex-calculator',
  'time-zone-converter',
  'barcode-generator',
  'qr-code-scanner',
  'csv-viewer',
  'base64-to-pdf',
  'text-to-pdf',
  'markdown-to-pdf',
  'heic-to-jpg',
  'signature-maker',
  'passport-photo-maker',
  'collage-maker',
  'video-to-gif',
  'gif-compressor',
  'audio-cutter',
  'uuid-decoder',
  'jsonl-viewer',
  'mermaid-editor',
  'lottie-viewer',
]);

// Axe must measure settled colours, not a theme transition in progress.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

// Edits after a run must leave the result out of date instead of updating it.
test.beforeEach(({ page }) => startManual(page));

const workspace = (page: Page) => page.locator('[data-workspace]');
const mainAction = (page: Page) => workspace(page).locator('[data-action="process"]');

const OWN_FILE = new Set([
  'extract-audio-from-video',
  'mute-video',
  'trim-video',
  'resize-video',
  'compress-video',
  'video-to-gif',
  'gif-compressor',
  'audio-cutter',
  'qr-code-scanner',
  'heic-to-jpg',
  'base64-to-pdf',
  'text-to-pdf',
]);

async function runSample(page: Page, id: string): Promise<void> {
  await page.goto(`/${id}`);
  await expect(workspace(page)).toBeVisible();
  const sample = workspace(page).getByRole('button', { name: /^(Try a )?sample$/i });
  // These get a shorter file below. The sample would arrive after it.
  if (!OWN_FILE.has(id) && (await sample.count())) await sample.first().click();
  // It has no example, because it would only teach a password.
  if (id === 'bcrypt-generator') await workspace(page).getByLabel('Password').first().fill('tide');
  // It starts empty on purpose.
  if (id === 'password-strength-checker')
    await workspace(page).getByLabel('Password', { exact: true }).fill('qwerty2024');
  if (id === 'base64-to-pdf')
    await workspace(page).getByLabel('Base64 text').fill('JVBERi0xLjcKJSVFT0Y=');
  if (id === 'text-to-pdf') await workspace(page).getByLabel('Your text').fill('Hello');
  if (id === 'qr-code-scanner')
    await workspace(page).locator('input[type="file"]').setInputFiles('tests/fixtures/qr-code.png');
  if (id === 'heic-to-jpg')
    await workspace(page).locator('input[type="file"]').setInputFiles('tests/fixtures/sample.heic');
  if (id === 'signature-maker') await sign(page);
  const file = (path: string) => workspace(page).locator('input[type="file"]').setInputFiles(path);
  if (['extract-audio-from-video', 'mute-video', 'trim-video', 'resize-video'].includes(id))
    await file('tests/fixtures/clip-sound.webm');
  if (id === 'compress-video') await file('tests/fixtures/clip-sound.webm');
  if (['mute-video', 'trim-video', 'resize-video', 'compress-video'].includes(id)) {
    // Too small a video to halve in megabytes, so the size is typed.
    if (id === 'compress-video')
      await workspace(page).getByRole('spinbutton', { name: 'Make it smaller than' }).fill('0.04');
    await mainAction(page).click();
  }
  if (id === 'gif-compressor') await file('tests/fixtures/moving.gif');
  if (id === 'audio-cutter') await file('tests/fixtures/tone.wav');
  if (id === 'video-to-gif') {
    await file('tests/fixtures/clip.webm');
    await workspace(page).getByRole('button', { name: 'Make GIF' }).click();
  }
  // The image tools start by themselves (ADR-062).
  if (await mainAction(page).count()) await mainAction(page).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
}

async function sign(page: Page) {
  const box = await workspace(page).getByRole('img', { name: /Field/ }).boundingBox();
  if (!box) throw new Error('no signature field');
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 140, box.y + 60, { steps: 8 });
  await page.mouse.up();
  await workspace(page).getByRole('button', { name: 'Use signature' }).click();
}

async function violations(page: Page): Promise<string[]> {
  await page.evaluate(() => window.scrollTo(0, 0)); // the sticky header must not cover a target
  const result = await new AxeBuilder({ page })
    .options({ rules: { 'label-content-name-mismatch': { enabled: true } } })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`);
}

/** Scrollable content that a keyboard user cannot reach. Chrome hides this by focusing scrollers itself. */
const unreachableScrollers = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-workspace] *')]
      .filter((e) => {
        const overflow = getComputedStyle(e).overflowY;
        return (
          (overflow === 'auto' || overflow === 'scroll') &&
          e.offsetParent !== null &&
          e.tabIndex < 0 &&
          !e.querySelector('button, a[href], input, select, [tabindex="0"]')
        );
      })
      .map((e) => e.className),
  );

test('the list covers every implemented tool', () => {
  expect(TOOLS).toHaveLength(PUBLISHED_COUNT);
});

for (const id of TOOLS) {
  test(`${id}: result and out-of-date states are accessible`, async ({ page }) => {
    // Records live regions that enter the page with text in them: screen readers do not announce those.
    await page.addInitScript(() => {
      const late: string[] = [];
      (window as unknown as { __late: string[] }).__late = late;
      new MutationObserver((records) => {
        if (!document.querySelector('[data-workspace]')) return;
        for (const node of records.flatMap((r) => [...r.addedNodes])) {
          if (!(node instanceof Element) || node.matches('[data-workspace]')) continue;
          for (const e of [node, ...node.querySelectorAll('[role="status"]')])
            if (e.matches('[role="status"]') && !e.querySelector('[data-workspace]')) {
              const text = e.textContent?.trim();
              if (text && !node.querySelector('[data-workspace]')) late.push(text);
            }
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await runSample(page, id);
    const copy = workspace(page).getByRole('button', { name: /^Copy/ });
    // An image or a workbook cannot be copied as text, so these tools offer only Download.
    if (
      [
        'base64-to-image',
        'csv-to-excel',
        'json-to-excel',
        'xml-to-excel',
        'csv-splitter',
        'excel-splitter',
      ].includes(id)
    )
      await expect(copy.first()).toBeDisabled();
    else if (await copy.count()) await copy.first().click();
    expect(await unreachableScrollers(page)).toEqual([]);
    expect(await violations(page)).toEqual([]);

    if (!FORM_ONLY.has(id)) {
      // The compared documents take the place of the editors.
      if (id === 'json-diff' || id === 'text-diff')
        await page.getByRole('button', { name: /^Edit left/ }).click();
      await workspace(page).locator('.cm-content').first().click();
      await page.keyboard.type('x');
      await expect(workspace(page)).toHaveAttribute('data-stale', 'true');
      await expect(workspace(page).locator('[data-stale-badge]')).toBeVisible();
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        expect(await violations(page), colorScheme).toEqual([]);
      }
    }
    expect(await page.evaluate(() => (window as unknown as { __late: string[] }).__late)).toEqual(
      [],
    );

    await page.setViewportSize({ width: 320, height: 256 }); // 1280 × 1024 at 400 % zoom
    const sideScroll = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    // The wide option bar leaves a moment after the resize, when the island has drawn again.
    await expect.poll(sideScroll).toBeLessThanOrEqual(0);
    await page.evaluate(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(
        '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }',
      );
      document.adoptedStyleSheets = [sheet];
    });
    expect(await sideScroll(), 'with WCAG 1.4.12 text spacing').toBeLessThanOrEqual(0);
  });
}

async function showInput(page: Page) {
  const tab = page.getByRole('tab').first();
  if (await tab.isVisible()) await tab.click();
}

test.describe('focus stays put when the focused control disappears', () => {
  test('cancelling a run', async ({ page }) => {
    await page.goto('/dev/workspace');
    await workspace(page).locator('.cm-content').first().click();
    await page.keyboard.insertText('slow @@delay:5000');
    await mainAction(page).click();
    await workspace(page).getByRole('button', { name: 'Cancel' }).press('Enter');
    await expect(mainAction(page)).toBeFocused();
  });

  for (const id of ['json-minifier', 'jwt-decoder'])
    test(`resetting ${id} from its History menu`, async ({ page }) => {
      await runSample(page, id);
      await showInput(page);
      await workspace(page)
        .locator('summary', { hasText: /History|Edit/ })
        .first()
        .press('Enter');
      await page.getByRole('button', { name: 'Clear all and history' }).press('Enter');
      await expect(workspace(page)).toHaveAttribute('data-status', 'empty');
      await expect(mainAction(page)).toBeFocused();
    });

  for (const id of [
    'json-viewer',
    'xml-viewer',
    'json-diff',
    'text-diff',
    'word-counter',
    'regex-tester',
  ])
    test(`resetting ${id}`, async ({ page }) => {
      await runSample(page, id);
      await workspace(page)
        .getByRole('button', { name: /^Reset/ })
        .press('Enter');
      await expect(mainAction(page)).toBeFocused();
    });
});

test('a toolbar popover closes on Escape and when focus leaves it', async ({ page }) => {
  await runSample(page, 'json-minifier');
  await showInput(page);
  const popover = workspace(page).locator('details', { hasText: 'Undo' });
  const summary = popover.locator('summary');
  await summary.press('Enter');
  await popover.getByRole('button').last().focus();
  await page.keyboard.press('Escape');
  await expect(popover).not.toHaveAttribute('open');
  await expect(summary).toBeFocused();
  await summary.press('Enter');
  await popover.getByRole('button').last().focus();
  await page.keyboard.press('Tab');
  await expect(popover).not.toHaveAttribute('open');
});

test('JSON Viewer: nesting is visible and the tree stays reachable while filtered', async ({
  page,
}) => {
  await runSample(page, 'json-viewer');
  const rows = page.getByRole('treeitem');
  const labelLeft = (i: number) =>
    rows
      .nth(i)
      .locator('span')
      .nth(1)
      .evaluate((e) => e.getBoundingClientRect().left);
  expect(await labelLeft(1)).toBeGreaterThan(await labelLeft(0));

  await rows.nth(1).click(); // select a row, then filter it out
  await page.getByLabel('Filter JSON tree').fill('items');
  await expect(rows.locator(':scope[aria-selected="true"]')).toHaveCount(0);
  await expect(page.locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1);

  await page.getByLabel('Filter JSON tree').fill('no such key');
  await expect(
    page.getByRole('status').filter({ hasText: 'Nothing matches the filter' }),
  ).toBeVisible();
});

test('results that are out of date cannot be exported', async ({ page }) => {
  for (const [id, name] of [
    ['text-diff', /^Copy diff/],
    ['word-counter', /^Copy summary/],
    ['regex-tester', /^Copy matches/],
  ] as const) {
    await runSample(page, id);
    const copy = workspace(page).getByRole('button', { name });
    await expect(copy).not.toHaveAttribute('aria-disabled');
    // The compared texts take the place of the editors.
    if (id === 'text-diff') await page.getByRole('button', { name: 'Edit left text' }).click();
    await workspace(page).locator('.cm-content').first().click();
    await page.keyboard.type('x');
    await expect(copy).toHaveAttribute('aria-disabled', 'true');
    await expect(copy).toHaveAccessibleName(/out of date/);
  }
});

test('text diff does not show insertions by colour alone', async ({ page }) => {
  await runSample(page, 'text-diff');
  await page.getByLabel('Compare by', { exact: true }).selectOption('word');
  await expect(page.locator('ins').first()).toHaveCSS('text-decoration-line', 'underline');
  await expect(page.locator('del').first()).toHaveCSS('text-decoration-line', 'line-through');
});

test('forced colors: selected and pressed states, focus and the error line stay visible', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  const background = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundColor);

  await runSample(page, 'json-viewer');
  expect(await background('[role="treeitem"][aria-selected="true"]')).not.toBe(
    await background('[role="treeitem"][aria-selected="false"]'),
  );
  await runSample(page, 'json-diff');
  await expect(page.locator('[data-active-row]')).toHaveCSS('outline-style', 'solid');
  await expect(page.locator('mark').first()).toHaveCSS('text-decoration-line', 'underline');
  await page.getByRole('button', { name: 'List', exact: true }).click();
  expect(await background('[data-active-diff="true"]')).not.toBe(
    await background('[data-active-diff="false"]'),
  );

  await runSample(page, 'regex-tester');
  expect(await background('[aria-pressed="true"]')).not.toBe(
    await background('[aria-pressed="false"]'),
  );
  await page.getByLabel(/^Replace with/).focus();
  await expect(page.getByLabel(/^Replace with/)).toHaveCSS('outline-style', 'solid');
  await page.locator('#cdt-regex-pattern').focus();
  await expect(page.locator('div:has(> #cdt-regex-pattern)')).toHaveCSS('outline-style', 'solid');

  await page.goto('/json-minifier');
  await workspace(page).locator('.cm-content').first().click();
  await page.keyboard.insertText('{"a":}');
  await mainAction(page).click();
  await expect(page.locator('.cm-error-line')).toHaveCSS('outline-style', 'solid');
});

test('the panel splitter has a 24 × 24 target that changes the split', async ({ page }) => {
  await runSample(page, 'json-minifier');
  const splitter = page.getByRole('separator', { name: /Resize/ });
  const box = await splitter.boundingBox();
  if (!box) throw new Error('splitter is not visible');
  const before = await splitter.getAttribute('aria-valuenow');
  await page.mouse.click(box.x + box.width / 2 + 11, box.y + box.height / 2);
  await expect(splitter).not.toHaveAttribute('aria-valuenow', before ?? '');
});
