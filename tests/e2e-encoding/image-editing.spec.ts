import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { crc32 } from 'node:zlib';
import { detectImage } from '../../src/engines/image-shared';
import { expect, test } from '../e2e/fixtures';
import { IMAGES } from '../fixtures/images';
import { savedFile } from '../support/saved-file';
import { chooseSetting, fillSetting, switchSetting } from '../support/settings';

test.use({ trace: 'off' }); // see image-tools.spec.ts

const workspace = (page: Page) => page.locator('[data-workspace]');
const rows = (page: Page) => page.locator('[data-image-row]');
const file = (name: string, buffer: Buffer) => ({ name, mimeType: 'image/png', buffer });
const fixture = (format: string) =>
  Buffer.from(IMAGES.find((i) => i.format === format)?.base64 ?? '', 'base64');

/** Draws in the browser and returns the encoded file. Left half: left; right half: right. */
async function draw(
  page: Page,
  options: {
    width: number;
    height: number;
    left: string;
    right: string;
    noise?: boolean;
    mime?: string;
  },
): Promise<Buffer> {
  const url = await page.evaluate(({ width, height, left, right, noise, mime }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('no canvas');
    context.fillStyle = left;
    context.fillRect(0, 0, width / 2, height);
    context.fillStyle = right;
    context.fillRect(width / 2, 0, width / 2, height);
    if (noise) {
      const image = context.getImageData(0, 0, width, height);
      let seed = 1;
      for (let i = 0; i < image.data.length; i++)
        if (i % 4 !== 3) {
          seed = (seed * 48271) % 2147483647;
          image.data[i] = (image.data[i] ?? 0) * 0.7 + (seed % 76);
        }
      context.putImageData(image, 0, 0);
    }
    return canvas.toDataURL(mime ?? 'image/png', 0.95);
  }, options);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}

async function open(page: Page, id: string, ...files: ReturnType<typeof file>[]) {
  await page.goto(`/${id}`);
  await expect(workspace(page)).toBeVisible();
  if (files.length) await add(page, ...files);
}
const add = (page: Page, ...files: ReturnType<typeof file>[]) =>
  workspace(page).locator('input[type=file]').setInputFiles(files);
const ready = (page: Page) =>
  expect(workspace(page)).toHaveAttribute('data-status', 'success', { timeout: 20_000 });

async function save(page: Page, isOpened = false) {
  await ready(page);
  const button = workspace(page).getByRole('button', { name: /^Download( all \(ZIP\))?$/ });
  return savedFile(page, () => button.click(), isOpened);
}

/** The color at a place of an image file, as the browser decodes it. */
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
const near = (actual: number[], expected: number[], by = 6) =>
  actual.forEach((v, i) =>
    expect(Math.abs(v - (expected[i] ?? 0)), String(actual)).toBeLessThanOrEqual(by),
  );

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

test('image-converter: formats, background, several files as ZIP, refusals', async ({
  page,
  browserName,
}) => {
  await open(page, 'image-converter');
  const half = await draw(page, { width: 40, height: 20, left: '#0f766e', right: 'transparent' });
  await add(page, file('logo.v2.png', half));
  let saved = await save(page);
  expect(saved.name).toBe('logo.v2.jpg');
  expect(detectImage(saved.bytes)).toMatchObject({ format: 'jpeg', width: 40, height: 20 });
  near(await pixel(page, saved.bytes, 5, 10), [15, 118, 110, 255]);
  near(await pixel(page, saved.bytes, 35, 10), [255, 255, 255, 255]);
  await expect(rows(page)).toContainText('Transparent parts get the background color.');

  await chooseSetting(page, 'Background', { label: 'Black' });
  saved = await save(page);
  near(await pixel(page, saved.bytes, 35, 10), [0, 0, 0, 255]);

  await chooseSetting(page, 'Convert to', { label: 'PNG' });
  saved = await save(page);
  expect(detectImage(saved.bytes)?.format).toBe('png');
  expect(await pixel(page, saved.bytes, 35, 10)).toEqual([0, 0, 0, 0]);

  if (browserName !== 'webkit') {
    await chooseSetting(page, 'Convert to', { label: 'WebP' });
    saved = await save(page, browserName === 'firefox');
    expect(detectImage(saved.bytes)?.format).toBe('webp');
  }

  // Every format that the page promises to read, with one name twice.
  await chooseSetting(page, 'Convert to', { label: 'PNG' });
  await workspace(page).getByRole('button', { name: 'Clear' }).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'empty');
  await add(
    page,
    file('a.gif', fixture('gif')),
    file('a.jpg', fixture('jpeg')),
    file('b.webp', fixture('webp')),
    file('c.bmp', fixture('bmp')),
  );
  await expect(rows(page)).toHaveCount(4);
  saved = await save(page);
  expect(saved.name).toBe('converted-images.zip');
  const names: string[] = [];
  for (let at = 0; saved.bytes.readUInt32LE(at) === 0x04034b50;) {
    const size = saved.bytes.readUInt32LE(at + 18);
    const start = at + 30 + saved.bytes.readUInt16LE(at + 26);
    const content = saved.bytes.subarray(start, start + size);
    names.push(saved.bytes.toString('utf8', at + 30, start));
    expect(crc32(content)).toBe(saved.bytes.readUInt32LE(at + 14));
    expect(detectImage(content)).toMatchObject({ format: 'png', width: 7, height: 5 });
    at = start + size;
  }
  expect(names).toEqual(['a.png', 'a (2).png', 'b.png', 'c.png']);

  await add(
    page,
    file('notes.png', Buffer.from('just text')),
    file('x.svg', Buffer.from('<svg/>')),
  );
  await expect(rows(page).nth(4).getByRole('alert')).toContainText('This is not a PNG');
  await expect(rows(page).nth(5).getByRole('alert')).toContainText('Use SVG to PNG');
  const heic = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic0000mif1heic')]);
  await add(page, file('IMG_1.HEIC', heic));
  await expect(rows(page).nth(6).getByRole('alert')).toContainText('HEIC photos');
  await checkPage(page);
});

test('image-converter: rotation is applied and photo details are removed', async ({ page }) => {
  await open(page, 'image-converter');
  const plain = await draw(page, {
    width: 40,
    height: 20,
    left: '#ff0000',
    right: '#0000ff',
    mime: 'image/jpeg',
  });
  // An Exif block with orientation 6 (turn right by 90 degrees), and a recognizable text.
  const tiff = Buffer.from('4d4d002a00000008000101120003000000010006000000000000', 'hex');
  const body = Buffer.concat([Buffer.from('Exif\0\0'), tiff, Buffer.from('SECRET-GPS')]);
  const head = Buffer.from([0xff, 0xe1, 0, body.length + 2]);
  const photo = Buffer.concat([plain.subarray(0, 2), head, body, plain.subarray(2)]);
  await add(page, file('phone.jpg', photo));
  const saved = await save(page);
  expect(detectImage(saved.bytes)).toMatchObject({ width: 20, height: 40 });
  near(await pixel(page, saved.bytes, 10, 5), [255, 0, 0, 255], 10);
  near(await pixel(page, saved.bytes, 10, 35), [0, 0, 255, 255], 10);
  expect(photo.includes('SECRET-GPS')).toBe(true);
  expect(saved.bytes.includes('SECRET-GPS')).toBe(false);
  expect(saved.bytes.includes('Exif')).toBe(false);
});

/** One of the large choices, which on a phone are in the settings sheet. */
async function choose(page: Page, label: string) {
  const open = page.locator('[data-settings-open]');
  const isPhone = await open.isVisible();
  if (isPhone) await open.click();
  await workspace(page).getByText(label, { exact: true }).click();
  if (isPhone) await page.getByRole('button', { name: 'Done', exact: true }).click();
}

test('image-compressor: a smallest size as well as a largest', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, 'image-compressor');
  await choose(page, 'Under a size I choose');
  await fillSetting(page, 'Max KB', '20');
  await fillSetting(page, 'Min KB', '10');
  // So few pixels that the best quality alone stays below 10 KB in every browser.
  const signature = { width: 60, height: 26, left: '#ffffff', right: '#1a1a1a' };
  for (const [name, mime, type] of [
    ['signature.jpg', 'image/jpeg', 'jpeg'],
    ['signature.png', 'image/png', 'png'],
  ] as const) {
    const picture = await draw(page, { ...signature, noise: true, mime });
    await add(page, file(name, picture));
    const saved = await save(page);
    expect(saved.bytes.length).toBeGreaterThanOrEqual(10_240);
    expect(saved.bytes.length).toBeLessThanOrEqual(20_000);
    const info = detectImage(saved.bytes);
    expect(info?.format).toBe(type);
    expect(info?.width).toBeGreaterThan(60);
    expect((info?.width ?? 0) / (info?.height ?? 1)).toBeCloseTo(60 / 26, 1);
    await expect(rows(page)).toContainText('more pixels now');
    await workspace(page).getByRole('button', { name: 'Clear' }).click();
  }
  await add(page, file('signature.jpg', await draw(page, { ...signature, mime: 'image/jpeg' })));
  // Two plain areas take almost no space, however many pixels they have.
  await expect(rows(page)).toContainText('cannot be brought up to 10 KB');
  await fillSetting(page, 'Min KB', '30');
  await expect(rows(page)).toContainText('Min KB is above Max KB');
});

test('image-compressor: strengths, PNG colors, a size limit, nothing to gain', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, 'image-compressor');
  const options = { width: 1200, height: 800, left: '#7c9cc4', right: '#c47c5a', noise: true };
  const photo = await draw(page, { ...options, mime: 'image/jpeg' });
  await add(page, file('photo.jpg', photo));
  const sizes: number[] = [];
  for (const label of ['Best looking', 'Balanced', 'Smallest']) {
    await choose(page, label);
    const saved = await save(page);
    expect(saved.name).toBe('photo-compressed.jpg');
    sizes.push(saved.bytes.length);
  }
  expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
  expect(sizes[0]).toBeLessThan(photo.length);

  for (const [limit, smaller] of [
    ['200', false],
    ['20', true],
  ] as const) {
    await choose(page, 'Under a size I choose');
    await fillSetting(page, 'Max KB', limit);
    const saved = await save(page);
    expect(saved.bytes.length).toBeLessThanOrEqual(Number(limit) * 1000);
    expect(saved.bytes.length).toBeGreaterThan(Number(limit) * 500);
    expect((detectImage(saved.bytes)?.width ?? 0) < 1200).toBe(smaller);
  }
  await expect(rows(page)).toContainText('fewer pixels');
  await fillSetting(page, 'Max KB', '100000');
  expect((await save(page)).bytes.equals(photo)).toBe(true);
  await expect(rows(page)).toContainText('Already under the limit');

  await choose(page, 'Balanced');
  await workspace(page).getByRole('button', { name: 'Clear' }).click();
  const png = await draw(page, { ...options, width: 600, height: 400 });
  await add(page, file('screen.png', png));
  const saved = await save(page);
  expect(saved.name).toBe('screen-compressed.png');
  expect(saved.bytes.length).toBeLessThan(png.length * 0.6);
  expect(detectImage(saved.bytes)).toMatchObject({ format: 'png', width: 600, height: 400 });
  expect(saved.bytes[25], 'a palette').toBe(3);

  await workspace(page).getByRole('button', { name: 'Clear' }).click();
  await add(page, file('again.png', saved.bytes));
  await choose(page, 'Best looking');
  await ready(page);
  await expect(rows(page)).toContainText('Already well compressed');
  await checkPage(page);
});

test('image-resizer: one side, crop, stretch, percent, no enlarging', async ({ page }) => {
  await open(page, 'image-resizer');
  const wide = await draw(page, { width: 400, height: 200, left: '#ff0000', right: '#0000ff' });
  await add(page, file('wide.png', wide));
  await expect(rows(page)).toContainText('Not enlarged');

  await fillSetting(page, 'Width', '100');
  let saved = await save(page);
  expect(saved.name).toBe('wide-100x50.png');
  expect(detectImage(saved.bytes)).toMatchObject({ format: 'png', width: 100, height: 50 });
  expect(await pixel(page, saved.bytes, 10, 25)).toEqual([255, 0, 0, 255]);
  expect(await pixel(page, saved.bytes, 90, 25)).toEqual([0, 0, 255, 255]);

  await fillSetting(page, 'Height', '100');
  await chooseSetting(page, 'Proportions', { label: 'Fill and crop' });
  saved = await save(page);
  expect(saved.name).toBe('wide-100x100.png');
  expect(await pixel(page, saved.bytes, 45, 50)).toEqual([255, 0, 0, 255]);
  expect(await pixel(page, saved.bytes, 55, 50)).toEqual([0, 0, 255, 255]);

  await chooseSetting(page, 'Size', { label: 'Percent' });
  await fillSetting(page, 'Percent', '200');
  await switchSetting(page, 'Do not enlarge', false);
  await chooseSetting(page, 'Save as', { label: 'JPEG' });
  saved = await save(page);
  expect(saved.name).toBe('wide-800x400.jpg');
  expect(detectImage(saved.bytes)).toMatchObject({ format: 'jpeg', width: 800, height: 400 });

  await chooseSetting(page, 'Size', { label: 'Width and height' });
  await fillSetting(page, 'Width', '0');
  await fillSetting(page, 'Height', '0');
  await expect(rows(page).getByRole('alert')).toContainText('Enter a width');
  await expect(workspace(page)).toHaveAttribute('data-status', 'invalid');
  await checkPage(page);
});

test('image-resizer: a strong reduction averages the pixels', async ({ page }) => {
  await open(page, 'image-resizer');
  // Thin black and white stripes must become gray, not black or white.
  const stripes = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1024;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('no canvas');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, 1024, 1024);
    context.fillStyle = '#000000';
    for (let x = 0; x < 1024; x += 2) context.fillRect(x, 0, 1, 1024);
    return canvas.toDataURL();
  });
  await add(page, file('s.png', Buffer.from(stripes.slice(stripes.indexOf(',') + 1), 'base64')));
  await fillSetting(page, 'Width', '64');
  const saved = await save(page);
  near(await pixel(page, saved.bytes, 32, 32), [128, 128, 128, 255], 20);
});

test('image-color-picker: click, keyboard, area, main colors, copy, paste', async ({
  page,
  browserName,
}) => {
  await open(page, 'image-color-picker');
  const half = await draw(page, { width: 40, height: 20, left: '#0f766e', right: '#fde68a' });
  await add(page, file('ui.png', half));
  const stage = page.locator('[data-picker-stage]');
  const hex = page.locator('[data-color-rows] dd span').first();
  await expect(stage).toBeVisible();
  const box = await stage.boundingBox();
  if (!box) throw new Error('no stage');
  await stage.click({ position: { x: box.width * 0.2, y: box.height / 2 } });
  await expect(hex).toHaveText('#0f766e');
  const picked = page.getByRole('list', { name: 'Picked colors' }).getByRole('button');
  await expect(picked).toHaveText(['#0f766e']);

  await stage.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(hex).toHaveText('#fde68a');
  await page.keyboard.press('Enter');
  await expect(picked).toHaveText(['#fde68a', '#0f766e']);
  await expect(page.getByRole('list', { name: 'Main colors' }).getByRole('button')).toHaveCount(2);

  // On the border, an average lies between the two colors.
  for (let i = 0; i < 20; i++) await page.keyboard.press('Shift+ArrowLeft');
  for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowRight');
  await page.getByLabel('Area', { exact: true }).selectOption('11');
  await expect(hex).not.toHaveText(/#0f766e|#fde68a/);

  if (browserName === 'chromium') {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copy picked colors' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('#fde68a\n#0f766e');
    await page.evaluate(async (base64) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const data = new DataTransfer();
      data.items.add(new File([bytes], 'pasted.png', { type: 'image/png' }));
      document.body.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
      );
      await Promise.resolve();
    }, fixture('png').toString('base64'));
    await expect(stage).toHaveAccessibleName(/pasted\.png/);
  }
  await checkPage(page);
});

test('rotate-image: quarter turn, mirror and a straightened photo', async ({ page }) => {
  await open(page, 'rotate-image');
  const wide = await draw(page, { width: 400, height: 200, left: '#ff0000', right: '#0000ff' });
  await add(page, file('wide.png', wide));
  let saved = await save(page);
  expect(saved.name).toBe('wide-rotated.png');
  expect(detectImage(saved.bytes)).toMatchObject({ width: 200, height: 400 });
  expect(await pixel(page, saved.bytes, 100, 10)).toEqual([255, 0, 0, 255]);
  expect(await pixel(page, saved.bytes, 100, 390)).toEqual([0, 0, 255, 255]);

  await chooseSetting(page, 'Mirror', { label: 'Left to right' });
  saved = await save(page);
  expect(await pixel(page, saved.bytes, 100, 10)).toEqual([0, 0, 255, 255]);

  await chooseSetting(page, 'Mirror', { label: 'No' });
  await chooseSetting(page, 'Turn', { label: 'Another angle' });
  await fillSetting(page, 'Degrees', '10');
  saved = await save(page);
  const cut = detectImage(saved.bytes);
  expect(cut?.width).toBeLessThan(400);
  // No empty corner is left.
  expect((await pixel(page, saved.bytes, 0, 0))[3]).toBe(255);
  await chooseSetting(page, 'Corners', { label: 'Transparent' });
  saved = await save(page);
  expect(detectImage(saved.bytes)?.width).toBeGreaterThan(400);
  expect((await pixel(page, saved.bytes, 0, 0))[3]).toBe(0);
  await checkPage(page);
});

test('black-and-white-image: gray, black and white, inverted', async ({ page }) => {
  await open(page, 'black-and-white-image');
  const wide = await draw(page, { width: 40, height: 20, left: '#c81e1e', right: '#e0e0d0' });
  await add(page, file('wide.png', wide));
  let saved = await save(page);
  const [r, g, b] = await pixel(page, saved.bytes, 5, 5);
  expect([g, b]).toEqual([r, r]);
  await chooseSetting(page, 'Look', { label: 'Only black and white' });
  saved = await save(page);
  expect(saved.name).toBe('wide-black-white.png');
  expect(await pixel(page, saved.bytes, 5, 5)).toEqual([0, 0, 0, 255]);
  expect(await pixel(page, saved.bytes, 35, 5)).toEqual([255, 255, 255, 255]);
  await chooseSetting(page, 'Look', { label: 'Inverted colors' });
  saved = await save(page);
  expect(await pixel(page, saved.bytes, 5, 5)).toEqual([55, 225, 225, 255]);
  await checkPage(page);
});

test('watermark-image: the text is in its corner, repeated, and required', async ({ page }) => {
  await open(page, 'watermark-image');
  const plain = await draw(page, { width: 600, height: 400, left: '#336699', right: '#336699' });
  await add(page, file('plain.png', plain));
  /** How many of the pixels in each quarter were changed. */
  const changed = (bytes: Buffer) =>
    page.evaluate(async (base64) => {
      const image = new Image();
      image.src = `data:;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 400;
      const context = canvas.getContext('2d');
      context?.drawImage(image, 0, 0);
      return [0, 1, 2, 3].map((i) => {
        const part = context?.getImageData((i % 2) * 300, i > 1 ? 200 : 0, 300, 200).data ?? [];
        let count = 0;
        for (let at = 0; at < part.length; at += 4) if (part[at] !== 0x33) count++;
        return count;
      });
    }, bytes.toString('base64'));
  await fillSetting(page, 'Text', 'Ana');
  await fillSetting(page, 'Size (%)', '10');
  let counts = await changed((await save(page)).bytes);
  expect(counts.slice(0, 3)).toEqual([0, 0, 0]);
  expect(counts[3]).toBeGreaterThan(200);
  await chooseSetting(page, 'Position', { label: 'Repeated' });
  counts = await changed((await save(page)).bytes);
  expect(Math.min(...counts)).toBeGreaterThan(200);
  await fillSetting(page, 'Text', ' ');
  await expect(rows(page).getByRole('alert')).toContainText('Type the text');
  await checkPage(page);
});

test('round-image-corners: transparent corners, circle, white outside', async ({ page }) => {
  await open(page, 'round-image-corners');
  const wide = await draw(page, { width: 400, height: 200, left: '#ff0000', right: '#0000ff' });
  await add(page, file('wide.png', wide));
  let saved = await save(page);
  expect(await pixel(page, saved.bytes, 0, 0)).toEqual([0, 0, 0, 0]);
  expect(await pixel(page, saved.bytes, 20, 0)).toEqual([255, 0, 0, 255]);
  await chooseSetting(page, 'Shape', { label: 'Circle' });
  await chooseSetting(page, 'Outside', { label: 'White' });
  saved = await save(page);
  expect(saved.name).toBe('wide-circle.png');
  expect(detectImage(saved.bytes)).toMatchObject({ width: 200, height: 200 });
  expect(await pixel(page, saved.bytes, 10, 10)).toEqual([255, 255, 255, 255]);
  expect(await pixel(page, saved.bytes, 50, 100)).toEqual([255, 0, 0, 255]);
  await checkPage(page);
});

test('png-to-ico: three sizes the browser can read', async ({ page, browserName }) => {
  await open(page, 'png-to-ico');
  const wide = await draw(page, { width: 400, height: 200, left: '#ff0000', right: '#0000ff' });
  await add(page, file('logo.png', wide));
  await expect(rows(page)).toContainText('16, 32, 48 px');
  let saved = await save(page, browserName === 'firefox');
  expect(saved.name).toBe('favicon.ico');
  expect([...saved.bytes.subarray(0, 7)]).toEqual([0, 0, 1, 0, 3, 0, 16]);
  expect(detectImage(saved.bytes)).toMatchObject({ format: 'ico' });
  await chooseSetting(page, 'Sizes', { label: 'Only 48 × 48' });
  saved = await save(page, browserName === 'firefox');
  expect(await pixel(page, saved.bytes, 10, 24)).toEqual([255, 0, 0, 255]);
  expect((await pixel(page, saved.bytes, 10, 2))[3]).toBe(0);
  await checkPage(page);
});

test('change-image-dpi: only the note changes', async ({ page }) => {
  await open(page, 'change-image-dpi');
  const photo = await draw(page, {
    width: 300,
    height: 200,
    left: '#ff0000',
    right: '#0000ff',
    mime: 'image/jpeg',
  });
  await add(page, file('photo.jpg', photo));
  await expect(rows(page)).toContainText('300 dpi: 25 × 17 mm');
  const saved = await save(page);
  expect(saved.name).toBe('photo-300dpi.jpg');
  expect(saved.bytes.readUInt16BE(14)).toBe(300);
  // From the first table on, both files are the same.
  const pixels = (bytes: Buffer) => bytes.subarray(bytes.indexOf(Buffer.from([0xff, 0xdb])));
  expect(pixels(saved.bytes).equals(pixels(photo))).toBe(true);
  await checkPage(page);
});
