import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { inflateSync } from 'node:zlib';
import { expect, test } from '../e2e/fixtures';
import { savedFile } from '../support/saved-file';
import { chooseSetting } from '../support/settings';

test.use({ trace: 'off' }); // see image-tools.spec.ts

const workspace = (page: Page) => page.locator('[data-workspace]');
const cards = (page: Page) => page.locator('[data-pdf-page]');

/** Left half red, right half blue. */
async function draw(page: Page, width: number, height: number, mime = 'image/png') {
  const url = await page.evaluate(
    ([width, height, mime]) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('no canvas');
      context.fillStyle = '#ff0000';
      context.fillRect(0, 0, width / 2, height);
      context.fillStyle = '#0000ff';
      context.fillRect(width / 2, 0, width / 2, height);
      return canvas.toDataURL(mime, 0.95);
    },
    [width, height, mime] as const,
  );
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}
const file = (name: string, buffer: Buffer) => ({ name, mimeType: 'image/png', buffer });
const add = (page: Page, ...files: ReturnType<typeof file>[]) =>
  workspace(page).locator('input[type=file]').setInputFiles(files);

/** An Exif block with an orientation, and a recognizable text. */
function withExif(jpeg: Buffer, orientation: number): Buffer {
  const tiff = Buffer.from('4d4d002a00000008000101120003000000010006000000000000', 'hex');
  tiff[19] = orientation;
  const body = Buffer.concat([Buffer.from('Exif\0\0'), tiff, Buffer.from('SECRET-GPS')]);
  return Buffer.concat([
    jpeg.subarray(0, 2),
    Buffer.from([0xff, 0xe1, 0, body.length + 2]),
    body,
    jpeg.subarray(2),
  ]);
}

async function save(page: Page, browserName: string) {
  const button = workspace(page).getByRole('button', { name: 'Download PDF' });
  const { name, bytes } = await savedFile(page, () => button.click(), browserName === 'firefox');
  const text = bytes.toString('latin1');
  const images = [
    ...text.matchAll(
      /\/Width (\d+) \/Height (\d+) .*?\/Filter \/(\w+) .*?\/Length (\d+) >>\nstream\n/g,
    ),
  ].map((m) => {
    const start = m.index + m[0].length;
    return {
      size: [Number(m[1]), Number(m[2])],
      filter: m[3],
      data: bytes.subarray(start, start + Number(m[4])),
    };
  });
  const pages = [...text.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => [
    Math.round(Number(m[1])),
    Math.round(Number(m[2])),
  ]);
  return { name, text, images, pages };
}

test('images-to-pdf: order, page sizes, exact data and removed details', async ({
  page,
  browserName,
}) => {
  await page.goto('/images-to-pdf');
  await expect(workspace(page)).toBeVisible();
  const photo = await draw(page, 60, 40, 'image/jpeg');
  await add(
    page,
    file('one.png', await draw(page, 40, 80)),
    file('two.jpg', withExif(photo, 1)),
    file('turned.jpg', withExif(photo, 6)),
  );
  await expect(cards(page)).toHaveCount(3);
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await page.getByRole('button', { name: 'Move two.jpg earlier' }).click();
  await expect(cards(page).first()).toContainText('two.jpg');

  let pdf = await save(page, browserName);
  expect(pdf.name).toBe('images.pdf');
  expect(pdf.text).toMatch(/^%PDF-1\.7\n/);
  // The order after the move. The photo with a rotation note is upright.
  expect(pdf.images.map((i) => i.size)).toEqual([
    [60, 40],
    [40, 80],
    [40, 60],
  ]);
  expect(pdf.pages).toEqual([
    [842, 595],
    [595, 842],
    [595, 842],
  ]);
  expect(pdf.images[0]?.filter).toBe('DCTDecode');
  // Browsers may add a color profile to `photo`, which is removed; the picture itself is the same.
  const picture = photo.subarray(photo.indexOf(Buffer.from([0xff, 0xda])));
  expect(pdf.images[0]?.data.includes(picture), 'the JPEG is not encoded again').toBe(true);
  expect(pdf.text).not.toMatch(/SECRET-GPS|Exif|two\.jpg/);

  const rows = inflateSync(pdf.images[1]?.data ?? Buffer.alloc(0));
  expect(rows).toHaveLength((40 * 3 + 1) * 80);
  expect([...rows.subarray(1, 7)], 'red, then no difference').toEqual([255, 0, 0, 0, 0, 0]);

  await chooseSetting(page, 'Page size', { label: 'Same as image' });
  await page.getByRole('button', { name: 'Remove turned.jpg' }).click();
  await page.getByRole('button', { name: 'Remove one.png' }).click();
  pdf = await save(page, browserName);
  expect(pdf.name).toBe('two.pdf');
  expect(pdf.pages).toEqual([[45, 30]]);

  await add(page, file('notes.png', Buffer.from('text')), file('x.svg', Buffer.from('<svg/>')));
  await expect(workspace(page).getByRole('alert')).toContainText('notes.png: This is not a PNG');
  await expect(workspace(page).getByRole('alert')).toContainText('Use SVG to PNG');
  await expect(cards(page)).toHaveCount(1);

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

  await workspace(page).getByRole('button', { name: 'Clear' }).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'empty');
});

test('images-to-pdf: the smaller file reduces large images', async ({ page, browserName }) => {
  await page.goto('/images-to-pdf');
  await expect(workspace(page)).toBeVisible();
  await add(page, file('large.png', await draw(page, 3000, 1500)));
  await expect(cards(page)).toHaveCount(1);
  const full = await save(page, browserName);
  expect(full.images[0]).toMatchObject({ size: [3000, 1500], filter: 'FlateDecode' });
  await chooseSetting(page, 'Image quality', { label: 'Smaller file' });
  const small = await save(page, browserName);
  expect(small.images[0]).toMatchObject({ size: [2000, 1000], filter: 'DCTDecode' });
  expect(small.pages).toEqual(full.pages);
});
