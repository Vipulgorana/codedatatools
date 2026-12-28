import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { makePdf, makePrintPdf, readPdf, readPlaces } from '../support/pdf';
import { savedFile } from '../support/saved-file';
import { chooseSetting, fillSetting } from '../support/settings';

test.use({ trace: 'off' }); // see image-tools.spec.ts

const workspace = (page: Page) => page.locator('[data-workspace]');
const cards = (page: Page) => page.locator('[data-pdf-page]');
const rows = (page: Page) => page.locator('[data-pdf-row]');
const ready = (page: Page) => expect(workspace(page)).toHaveAttribute('data-status', 'success');

async function open(page: Page, slug: string, ...files: [string, Uint8Array][]) {
  await page.goto(`/${slug}`);
  await expect(workspace(page)).toBeVisible();
  await workspace(page)
    .locator('input[type=file]')
    .setInputFiles(
      files.map(([name, bytes]) => ({
        name,
        mimeType: 'application/pdf',
        buffer: Buffer.from(bytes),
      })),
    );
}
async function save(page: Page, browserName: string, label: string | RegExp) {
  const button = workspace(page).getByRole('button', { name: label });
  return savedFile(page, () => button.click(), browserName === 'firefox');
}
/** The files in a ZIP that is not compressed. */
function unzip(zip: Buffer): Record<string, Buffer> {
  const files: Record<string, Buffer> = {};
  for (let at = 0; zip.readUInt32LE(at) === 0x04034b50;) {
    const [size, name, extra] = [
      zip.readUInt32LE(at + 18),
      zip.readUInt16LE(at + 26),
      zip.readUInt16LE(at + 28),
    ];
    const start = at + 30 + name + extra;
    files[zip.toString('utf8', at + 30, at + 30 + name)] = zip.subarray(start, start + size);
    at = start + size;
  }
  return files;
}

test('merge-pdf: order, page ranges and bookmarks', async ({ page, browserName }) => {
  await open(page, 'merge-pdf', ['a.pdf', await makePdf('A', 2)], ['b.pdf', await makePdf('B', 3)]);
  await expect(rows(page)).toHaveCount(2);
  await page.getByRole('button', { name: 'Move b.pdf up' }).click();
  await expect(rows(page).first()).toContainText('1. b.pdf');
  const pages = page.getByRole('textbox', { name: 'Pages of b.pdf' });
  await pages.fill('4');
  await expect(rows(page).first()).toContainText('There is no page 4. The PDF has 3 pages.');
  await expect(workspace(page)).toHaveAttribute('data-status', 'invalid');
  await pages.fill('3, 1');
  await ready(page);
  await expect(rows(page).nth(1)).toContainText('starts on page 3');
  const { name, bytes } = await save(page, browserName, 'Merge and download');
  expect(name).toBe('merged.pdf');
  const made = await readPdf(bytes);
  expect(made.text).toEqual(['B page 3', 'B page 1', 'A page 1', 'A page 2']);
  expect(made.bookmarks).toEqual(expect.arrayContaining(['b: 1', 'a: 3']));
});

test('split-pdf: clicked pages in one file, ranges in several', async ({ page, browserName }) => {
  await open(page, 'split-pdf', ['scan.pdf', await makePdf('S', 5)]);
  await expect(cards(page)).toHaveCount(5);
  for (const number of [2, 4, 5])
    await page.getByRole('button', { name: `Page ${number}`, exact: true }).click();
  await page.getByRole('button', { name: 'Page 4', exact: true }).click();
  await expect(page.locator('[data-split-summary]')).toContainText('The new file has 2 pages.');
  const one = await save(page, browserName, 'Download PDF');
  expect(one.name).toBe('scan-selected-pages.pdf');
  expect((await readPdf(one.bytes)).text).toEqual(['S page 2', 'S page 5']);

  await chooseSetting(page, 'Split', 'ranges');
  await fillSetting(page, 'Ranges', '1-2, 3-5');
  await expect(cards(page).nth(2)).toHaveAttribute('data-files', '2');
  const zip = await save(page, browserName, 'Download 2 files');
  expect(zip.name).toBe('scan-split.zip');
  const files = unzip(zip.bytes);
  expect(Object.keys(files)).toEqual(['scan-pages-1-2.pdf', 'scan-pages-3-5.pdf']);
  const last = files['scan-pages-3-5.pdf'];
  if (!last) throw new Error('no second file');
  expect((await readPdf(last)).text).toEqual(['S page 3', 'S page 4', 'S page 5']);
});

test('organize-pdf: move, turn, copy, delete and undo', async ({ page, browserName }) => {
  await open(page, 'organize-pdf', ['plan.pdf', await makePdf('P', 4)]);
  await expect(cards(page)).toHaveCount(4);
  const select = page.getByRole('textbox', { name: 'Select pages by number' });
  const act = (name: string) => workspace(page).getByRole('button', { name, exact: true }).click();
  await select.fill('4');
  for (let i = 0; i < 3; i++) await act('Earlier');
  await act('Turn right');
  await select.fill('3');
  await act('Delete');
  await expect(cards(page)).toHaveCount(3);
  await select.fill('3');
  await act('Duplicate');
  await expect(cards(page)).toHaveCount(4);
  await select.fill('1-4');
  await act('Delete');
  await expect(cards(page)).toHaveCount(0);
  await act('Undo');
  await expect(cards(page)).toHaveCount(4);
  const { name, bytes } = await save(page, browserName, 'Download PDF');
  expect(name).toBe('plan-organized.pdf');
  const made = await readPdf(bytes);
  expect(made.text).toEqual(['P page 4', 'P page 1', 'P page 3', 'P page 3']);
  expect(made.rotation).toEqual([90, 0, 0, 0]);
});

test('compress-pdf: smaller images, and a size limit', async ({ page, browserName }) => {
  await page.goto('/compress-pdf');
  await workspace(page).getByRole('button', { name: 'Sample' }).click();
  await ready(page);
  await expect(page.locator('[data-pdf-result]')).toContainText('% smaller');
  const { name, bytes } = await save(page, browserName, 'Download the result');
  expect(name).toBe('trip-report-compressed.pdf');
  expect((await readPdf(bytes)).text[0]).toContain('Trip report');
  await fillSetting(page, 'Max KB', '5');
  await expect(rows(page)).toContainText('above your limit of 5 KB', { timeout: 30_000 });

  // Images for printing stay as they are, so only pictures of the whole pages meet this limit.
  await workspace(page).getByRole('button', { name: 'Clear' }).click();
  await workspace(page)
    .locator('input[type=file]')
    .setInputFiles({
      name: 'print.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from(await makePrintPdf()),
    });
  await fillSetting(page, 'Max KB', '100');
  await expect(rows(page)).toContainText('The pages are pictures now', { timeout: 30_000 });
  const small = await save(page, browserName, 'Download the result');
  expect(small.bytes.length).toBeLessThan(100_000);
  expect((await readPdf(small.bytes)).text).toEqual(['']);
});

test('pdf-to-jpg: chosen pages in the chosen size', async ({ page, browserName }) => {
  await open(page, 'pdf-to-jpg', ['doc.pdf', await makePdf('D', 3)]);
  await ready(page);
  await chooseSetting(page, 'Save as', 'png');
  await chooseSetting(page, 'Resolution', '96');
  await fillSetting(page, 'Pages', '2-3');
  await ready(page);
  await expect(page.locator('[data-pdf-result]')).toContainText('2 images, up to 400 × 533 px');
  const files = unzip((await save(page, browserName, 'Download all (ZIP)')).bytes);
  expect(Object.keys(files)).toEqual(['doc-page-2.png', 'doc-page-3.png']);
  const png = files['doc-page-2.png'];
  expect([png?.readUInt32BE(16), png?.readUInt32BE(20)]).toEqual([400, 533]);
  await fillSetting(page, 'Pages', '9');
  await expect(workspace(page)).toHaveAttribute('data-status', 'invalid');
  await expect(rows(page)).toContainText('There is no page 9');
});

test('protect-pdf and unlock-pdf: a password goes on and off again', async ({
  page,
  browserName,
}) => {
  await open(page, 'protect-pdf', ['pay.pdf', await makePdf('Pay', 1)]);
  await expect(rows(page)).toContainText('Type a password first.');
  await fillSetting(page, 'Password', 'maple-orbit');
  await ready(page);
  const locked = await save(page, browserName, 'Download the result');
  expect(locked.name).toBe('pay-protected.pdf');
  await expect(readPdf(locked.bytes)).rejects.toThrow(/password/i);
  expect((await readPdf(locked.bytes, 'maple-orbit')).text).toEqual(['Pay page 1']);
  // Neither the password nor the file name is kept.
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).not.toMatch(/maple|pay\.pdf/);

  await open(page, 'unlock-pdf', ['pay.pdf', locked.bytes]);
  await expect(rows(page)).toContainText('This PDF is locked.');
  const password = rows(page).locator('input');
  await password.fill('wrong');
  await password.press('Enter');
  await expect(rows(page)).toContainText('That is not the password of this PDF.');
  await password.fill('maple-orbit');
  await password.press('Enter');
  await ready(page);
  const free = await save(page, browserName, 'Download the result');
  expect(free.name).toBe('pay-unlocked.pdf');
  expect((await readPdf(free.bytes)).text).toEqual(['Pay page 1']);
});

test('page numbers, watermark and rotation: settings change the preview and the file', async ({
  page,
  browserName,
}) => {
  await open(page, 'add-page-numbers-to-pdf', ['book.pdf', await makePdf('B', 3)]);
  await ready(page);
  await chooseSetting(page, 'Style', 'pageOf');
  await fillSetting(page, 'Pages', '2-');
  await fillSetting(page, 'Start with', '2');
  await ready(page);
  await expect(rows(page)).toContainText('2 pages numbered');
  const numbered = await save(page, browserName, 'Download the result');
  expect(numbered.name).toBe('book-numbered.pdf');
  expect((await readPdf(numbered.bytes)).text).toEqual([
    'B page 1',
    'B page 2Page 2 of 3',
    'B page 3Page 3 of 3',
  ]);
  await fillSetting(page, 'Pages', '8');
  await expect(rows(page)).toContainText('There is no page 8');

  // Letters that the fonts of PDF lack are drawn by the browser.
  await open(page, 'watermark-pdf', ['book.pdf', await makePdf('B', 2)]);
  await fillSetting(page, 'Text', 'गोपनीय');
  await fillSetting(page, 'Pages', '1');
  await ready(page);
  await expect(rows(page)).toContainText('Watermark on 1 page');
  const picture = await save(page, browserName, 'Download the result');
  expect((await readPdf(picture.bytes)).text).toEqual(['B page 1', 'B page 2']);
  expect(picture.bytes.toString('latin1')).toContain('/SMask');

  await open(page, 'rotate-pdf', ['book.pdf', await makePdf('B', 3)]);
  await chooseSetting(page, 'Which', 'even');
  await chooseSetting(page, 'Turn', '270');
  await ready(page);
  const turned = await save(page, browserName, 'Download the result');
  expect((await readPdf(turned.bytes)).rotation).toEqual([0, 270, 0]);
});

test('flatten-pdf and pdf-pages-per-sheet: fields become text, pages share a sheet', async ({
  page,
  browserName,
}) => {
  await open(page, 'flatten-pdf', ['form.pdf', await makePdf('F', 5)]);
  await ready(page);
  await expect(rows(page)).toContainText('5 form fields');
  const flat = await readPdf((await save(page, browserName, 'Download the result')).bytes);
  expect(flat.fields).toEqual({});
  expect(flat.text[4]).toBe('F page 5F value 5');

  await open(page, 'pdf-pages-per-sheet', ['form.pdf', await makePdf('F', 5)]);
  await chooseSetting(page, 'On one sheet', '4');
  await ready(page);
  await expect(rows(page)).toContainText('5 pages on 2 sheets');
  await expect(workspace(page)).toContainText('Page 1 of 2');
  const sheets = await readPdf((await save(page, browserName, 'Download the result')).bytes);
  expect(sheets.text).toHaveLength(2);
  expect(sheets.text[1]).toContain('F page 5');
});

test('edit-pdf-metadata: change the title, leave nothing else', async ({ page, browserName }) => {
  await open(page, 'edit-pdf-metadata', ['offer.pdf', await makePdf('Offer', 1)]);
  const title = workspace(page).getByRole('textbox', { name: 'Title' });
  await expect(title).toHaveValue('Offer title');
  await title.fill('Offer for the harbour');
  const { name, bytes } = await save(page, browserName, 'Download PDF');
  expect(name).toBe('offer-details.pdf');
  expect((await readPdf(bytes)).title).toBe('Offer for the harbour');
  expect(bytes.toString('latin1')).not.toContain('/Producer');
});

test('extract-images-from-pdf and pdf-to-text', async ({ page, browserName }) => {
  await open(page, 'extract-images-from-pdf', ['print.pdf', await makePrintPdf()]);
  await ready(page);
  await expect(rows(page)).toContainText('1 image');
  // Printing colors are converted by the browser.
  const image = await save(page, browserName, 'Download the result');
  expect(image.name).toBe('print-page-1-image-1.png');
  expect([image.bytes.readUInt32BE(16), image.bytes.readUInt32BE(20)]).toEqual([300, 300]);
  await open(page, 'extract-images-from-pdf', ['text.pdf', await makePdf('T', 1)]);
  await expect(rows(page)).toContainText('no images');

  await open(page, 'pdf-to-text', ['text.pdf', await makePdf('T', 3)]);
  await fillSetting(page, 'Pages', '2-3');
  await ready(page);
  const text = await save(page, browserName, 'Download the result');
  expect(text.name).toBe('text.txt');
  expect(text.bytes.toString('utf8').trim()).toBe('T page 2\n\nT page 3');
});

const AXE = [
  ...['merge-pdf', 'split-pdf', 'organize-pdf', 'compress-pdf'],
  ...['watermark-pdf', 'pdf-to-text', 'edit-pdf-metadata', 'crop-pdf'],
];
for (const slug of AXE)
  test(`${slug}: no accessibility problems in both themes, and a clear refusal`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, slug, ['bad.pdf', new TextEncoder().encode('not a pdf')]);
    await expect(workspace(page)).toContainText('This is not a PDF file.');
    await workspace(page).getByRole('button', { name: 'Clear' }).click();
    await workspace(page).getByRole('button', { name: 'Sample' }).click();
    await ready(page);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
    }
  });

const box = (page: Page) => page.locator('[data-box]');
/** Drags from one place of the page to another, both in shares of its size. */
async function drag(page: Page, from: [number, number], to: [number, number]) {
  const stage = page.locator('[data-stage]');
  await stage.scrollIntoViewIfNeeded();
  const frame = await stage.boundingBox();
  if (!frame) throw new Error('no page');
  const at = ([x, y]: [number, number]) =>
    [frame.x + x * frame.width, frame.y + y * frame.height] as const;
  await page.mouse.move(...at(from));
  await page.mouse.down();
  await page.mouse.move(...at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]));
  await page.mouse.move(...at(to));
  await page.mouse.up();
}

test('crop-pdf: by mouse, by number and by itself', async ({ page, browserName }) => {
  await open(page, 'crop-pdf', ['doc.pdf', await makePdf('C', 2)]);
  await expect(page.locator('[data-page-canvas]')).toBeVisible();
  const left = page.getByLabel('Left', { exact: true });
  await expect(left).toHaveValue('5.3');
  await drag(page, [0.05, 0.5], [0.25, 0.5]);
  await expect(left).toHaveValue(/^2[67]/);
  await box(page).press('ArrowRight');
  await expect(left).toHaveValue(/^2[67]/); // no room on the right
  await left.fill('20');
  for (const side of ['Top', 'Right', 'Bottom'])
    await page.getByLabel(side, { exact: true }).fill('0');
  await expect(page.locator('[data-crop-size]')).toHaveText('New page: 86 × 141 mm');
  await page.getByRole('combobox', { name: 'Crop' }).selectOption('this');
  const one = await save(page, browserName, 'Download PDF');
  expect(one.name).toBe('doc-cropped.pdf');
  expect((await readPlaces(one.bytes)).map((p) => p.width)).toEqual([243, 300]);
  await page.getByRole('combobox', { name: 'Crop' }).selectOption('all');
  await page.getByRole('button', { name: 'Trim white edges' }).click();
  await expect(workspace(page)).toContainText('White edges marked on 2 pages.');
  const trimmed = await readPlaces((await save(page, browserName, 'Download PDF')).bytes);
  expect(trimmed[0]?.width).toBeLessThan(230);
  expect(trimmed[1]?.texts[0]?.text).toBe('C page 2');
});

test('sign-pdf: a drawn signature, a text and the same on every page', async ({
  page,
  browserName,
}) => {
  await open(page, 'sign-pdf', ['deal.pdf', await makePdf('D', 2)]);
  await page.getByRole('button', { name: 'Add signature' }).click();
  const pad = page.getByRole('img', { name: 'Field for the signature' });
  const frame = await pad.boundingBox();
  if (!frame) throw new Error('no pad');
  await page.mouse.move(frame.x + 60, frame.y + 90);
  await page.mouse.down();
  for (let i = 1; i < 12; i++)
    await page.mouse.move(frame.x + 60 + i * 20, frame.y + (i % 2) * 60 + 40);
  await page.mouse.up();
  await page.getByRole('button', { name: 'Use signature' }).click();
  await expect(box(page)).toHaveCount(1);
  await box(page).press('ArrowUp');
  await page.getByRole('button', { name: 'Put on every page' }).click();
  await page.getByRole('button', { name: 'Add text' }).click();
  await page.getByRole('textbox', { name: 'Text' }).fill('Maria Rossi');
  await expect(box(page)).toHaveCount(2);
  const { name, bytes } = await save(page, browserName, 'Download PDF');
  expect(name).toBe('deal-signed.pdf');
  expect((await readPdf(bytes)).text).toEqual(['D page 1Maria Rossi', 'D page 2']);
  expect(bytes.toString('latin1').match(/\/Subtype \/Image/g)).toHaveLength(2);
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(box(page)).toHaveCount(1);
  await box(page).press('Delete');
  await expect(box(page)).toHaveCount(0);
});

test('redact-pdf: found and drawn boxes take the text out of the file', async ({
  page,
  browserName,
}) => {
  await open(page, 'redact-pdf', ['case.pdf', await makePdf('Jana', 3)]);
  await page.getByRole('textbox', { name: 'Cover every' }).fill('jana page 2');
  await page.getByRole('button', { name: 'Find and cover' }).click();
  await expect(workspace(page)).toContainText('Covered 1 place on 1 page.');
  await expect(workspace(page)).toContainText('Page 2 of 3');
  await expect(box(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.locator('[data-page-canvas]')).toBeVisible();
  await drag(page, [0.02, 0.05], [0.6, 0.2]);
  await expect(page.locator('[data-mark-summary]')).toHaveText('2 boxes on 2 pages');
  const { name, bytes } = await save(page, browserName, 'Download PDF');
  expect(name).toBe('case-redacted.pdf');
  const read = await readPdf(bytes);
  expect(read.text).toEqual(['Jana page 1', '', '']);
  expect(Object.keys(read.fields)).toEqual(['Jana-1']);
  await page.getByRole('textbox', { name: 'Cover every' }).fill('nobody');
  await page.getByRole('button', { name: 'Find and cover' }).click();
  await expect(workspace(page)).toContainText('“nobody” is not in the text');
});

const LAPTOP = { width: 1366, height: 650 };
for (const [slug, setting, main] of [
  ['compress-pdf', 'Max KB', 'Download'],
  ['split-pdf', 'Split', 'Download PDF'],
  ['organize-pdf', 'Select pages by number', 'Download PDF'],
  ['redact-pdf', 'Cover every', 'Download PDF'],
] as const)
  test(`${slug}: on a laptop nothing moves when a file arrives, and the focus is kept`, async ({
    page,
  }) => {
    await page.setViewportSize(LAPTOP);
    await page.goto(`/${slug}`);
    const control = workspace(page).getByLabel(setting, { exact: true });
    const choose = workspace(page).locator('[data-action="choose"]');
    await expect(choose).toBeInViewport({ ratio: 1 });
    const before = await control.boundingBox();
    await workspace(page).getByRole('button', { name: 'Sample' }).press('Enter');
    await ready(page);
    expect(await control.boundingBox()).toEqual(before);
    await expect(choose).toBeFocused();
    const button = workspace(page).getByRole('button', {
      name: main,
      exact: slug !== 'redact-pdf',
    });
    await expect(button).toBeInViewport({ ratio: 1 });
    await workspace(page).getByRole('button', { name: 'Clear' }).press('Enter');
    await expect(workspace(page)).toHaveAttribute('data-status', 'empty');
    await expect(choose).toBeFocused();
    expect(await control.boundingBox()).toEqual(before);
  });

test('a target size can be typed key by key after a first result', async ({ page }) => {
  await page.setViewportSize(LAPTOP);
  await page.goto('/compress-pdf');
  await workspace(page).getByRole('button', { name: 'Sample' }).click();
  await ready(page);
  const target = workspace(page).getByLabel('Max KB', { exact: true });
  await target.selectText();
  // Slow enough for the tool to start again between two keys.
  await target.pressSequentially('500', { delay: 150 });
  await expect(target).toHaveValue('500');
  await expect(target).toBeFocused();
});

test('the settings of a phone stay open while the PDF is being read', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/compress-pdf');
  await page.locator('[data-settings-open]').click();
  const sheet = page.getByRole('dialog', { name: 'Settings' });
  await expect(sheet).toBeVisible();
  await workspace(page)
    .locator('input[type=file]')
    .setInputFiles({
      name: 'a.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from(await makePdf('A', 1)),
    });
  await ready(page);
  await expect(sheet).toBeVisible();
});
