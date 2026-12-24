import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { savedFile } from '../support/saved-file';

async function narrowAndAccessible(page: Page) {
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  // From the top: halfway, the sticky header covers a link, which axe counts as a small target.
  await page.evaluate(() => window.scrollTo(0, 0));
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
}

test('qr-code-generator: link, Wi-Fi, contact, colors, PNG and SVG', async ({ page }) => {
  await page.goto('/qr-code-generator');
  const ws = page.locator('[data-workspace]');
  const code = ws.locator('[data-qr-code]');
  await expect(code).toHaveAttribute('aria-label', 'QR code with 25 modules on each side');
  await ws.getByRole('textbox', { name: 'Link or text' }).fill('');
  await expect(code).toHaveCount(0);
  await ws.getByRole('textbox', { name: 'Link or text' }).fill('https://example.com/menu');
  await ws.getByLabel('Picture size').selectOption('256');

  const png = await savedFile(page, () => ws.getByRole('button', { name: 'Download PNG' }).click());
  expect(png.name).toBe('qr-code.png');
  // 25 modules and 2 × 4 of margin, with 8 whole pixels each.
  expect([png.bytes.readUInt32BE(16), png.bytes.readUInt32BE(20)]).toEqual([264, 264]);
  // The picture holds what the page shows: one pixel from the middle of every module.
  const [pixels, drawn] = await page.evaluate(
    async ([data, side]) => {
      const read = (image: CanvasImageSource) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = side * 8;
        const context = canvas.getContext('2d') as CanvasRenderingContext2D;
        context.drawImage(image, 0, 0, side * 8, side * 8);
        const { data: rgba } = context.getImageData(0, 0, side * 8, side * 8);
        return Array.from({ length: side * side }, (_, i) => {
          const [x, y] = [(i % side) * 8 + 4, Math.floor(i / side) * 8 + 4];
          return (rgba[(y * side * 8 + x) * 4] ?? 0) < 128 ? 1 : 0;
        }).join('');
      };
      const image = await createImageBitmap(new Blob([Uint8Array.from(data)]));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = side * 8;
      const context = canvas.getContext('2d') as CanvasRenderingContext2D;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, side * 8, side * 8);
      context.scale(8, 8);
      context.fillStyle = '#000';
      const paths = document.querySelectorAll('[data-qr-code] path');
      context.fill(new Path2D(paths[paths.length - 1]?.getAttribute('d') ?? ''));
      return [read(image), read(canvas)];
    },
    [[...png.bytes], 33] as const,
  );
  expect(pixels).toBe(drawn);
  expect(pixels).toContain('1');

  const svg = await savedFile(page, () => ws.getByRole('button', { name: 'Download SVG' }).click());
  expect(svg.name).toBe('qr-code.svg');
  expect(svg.bytes.toString()).toContain('viewBox="0 0 33 33"');

  await ws.getByLabel('Code color').fill('#ffee00');
  await expect(ws).toContainText('close in brightness');
  await ws.getByLabel('Code color').fill('#1e3a8a');
  await expect(ws).not.toContainText('close in brightness');

  await ws.getByRole('button', { name: 'Wi-Fi' }).click();
  await expect(code).toHaveCount(0);
  await ws.getByLabel('Network name').fill('Guest');
  await ws.getByLabel('Password').fill('short');
  await expect(ws.getByRole('alert')).toContainText('at least 8 characters');
  await ws.getByLabel('Password').fill('blue-kettle-42');
  await expect(code).toHaveCount(1);
  await ws.getByRole('button', { name: 'Contact' }).click();
  await ws.getByLabel('First name').fill('Ada');
  await expect(code).toHaveCount(1);
  await narrowAndAccessible(page);
});

test('chmod-calculator: field, boxes, letters and errors', async ({ page }) => {
  await page.goto('/chmod-calculator');
  const ws = page.locator('[data-workspace]');
  const row = (id: string) => ws.locator(`[data-result-row="${id}"] dd > span`);
  const mode = ws.getByLabel('Mode', { exact: true });
  await expect(row('letters')).toHaveText('rwxr-xr-x');
  const group = ws.getByRole('group', { name: 'Group' });
  await group.getByLabel('Write').check();
  await expect(mode).toHaveValue('775');
  await expect(row('command')).toHaveText('chmod 775 file');
  await mode.fill('-rw-r-----');
  await expect(row('octal')).toHaveText('640');
  await expect(group.getByLabel('Read')).toBeChecked();
  await expect(group.getByLabel('Write')).not.toBeChecked();
  await ws.getByLabel('Sticky bit').check();
  await expect(mode).toHaveValue('1640');
  await narrowAndAccessible(page);
  await mode.fill('u+x');
  await expect(ws.getByRole('alert')).toContainText('depends on the file');
});
