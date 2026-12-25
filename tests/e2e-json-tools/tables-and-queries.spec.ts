import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';
import { enterText } from '../support/editor';
import { engine as toCsv } from '../../src/engines/xlsx-to-csv';
import { savedFile } from '../support/saved-file';

const workspace = (page: Page) => page.locator('[data-workspace]');
const paste = async (page: Page, text: string) => {
  await enterText(page, text);
  await workspace(page).locator('[data-action="process"]').click();
};

async function accessible(page: Page) {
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

test('csv-to-excel: preview, note and a workbook that reads back', async ({ page }) => {
  await page.goto('/csv-to-excel');
  const ws = workspace(page);
  await paste(page, 'zip;price;day\n02139;39,90;2025-11-03');
  const output = ws.locator('[data-binary-output]');
  await expect(output.locator('[data-cell-type="text"]').filter({ hasText: '02139' })).toHaveCount(
    1,
  );
  await expect(output.locator('[data-cell-type="number"]')).toHaveText('39,90');
  await expect(output.locator('[data-cell-type="date"]')).toHaveText('2025-11-03');
  await expect(ws).toContainText('02139 would lose digits');
  const file = await savedFile(page, () =>
    ws.getByRole('button', { name: 'Download', exact: true }).click(),
  );
  expect(file.name).toBe('table.xlsx');
  expect(
    toCsv('', { binaryBytes: new Uint8Array(file.bytes) }, { progress: () => undefined }).output,
  ).toBe('zip,price,day\n02139,39.9,2025-11-03\n');
  await accessible(page);
});

test('excel-to-csv: a file, another sheet, and pasted cells', async ({ page }) => {
  await page.goto('/excel-to-csv');
  const ws = workspace(page);
  await ws.locator('input[type="file"]').setInputFiles({
    name: 'stock.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: readFileSync('tests/fixtures/workbooks/libreoffice.xlsx'),
  });
  await ws.locator('[data-action="process"]').click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(ws).toContainText('This is the sheet "Stock"');
  const file = await savedFile(page, () =>
    ws.getByRole('button', { name: 'Download', exact: true }).click(),
  );
  expect(file.name).toBe('stock.csv');
  expect(file.bytes.toString()).toContain('Café table,2025-11-03,2025-11-03 14:30:00,07:45:00');
  await accessible(page);
});

test('curl-converter: another language, an ignored option and an error', async ({ page }) => {
  await page.goto('/curl-converter');
  const ws = workspace(page);
  await paste(page, 'wget https://example.com');
  await expect(ws).toContainText('does not start with curl');
  await paste(page, `curl --proxy p:1 https://api.example.com -d 'a=1'`);
  await expect(ws).toContainText('--proxy is not in the code');
  await accessible(page);
});

test('jsonpath-tester: matches, paths and the place of a mistake', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The settings are on a sheet there, which the workspace tests cover.');
  await page.goto('/jsonpath-tester');
  const ws = workspace(page);
  await ws.getByLabel('JSONPath', { exact: true }).fill('$.a[?@.n > 1].n');
  await paste(page, '{"a":[{"n":1},{"n":2.50}]}');
  const output = ws.locator('[data-output-wrap] .cm-content');
  await expect(output).toContainText('2.50');
  await expect(output).not.toContainText('"n"');
  await expect(ws).toContainText('1 match.');
  await ws.getByLabel('Show').selectOption('paths');
  await ws.locator('[data-action="process"]').click();
  await expect(output).toContainText("$['a'][1]['n']");
  await accessible(page);
  await ws.getByLabel('JSONPath', { exact: true }).fill('$.a[?@.n = 1]');
  await ws.locator('[data-action="process"]').click();
  await expect(ws).toContainText('character 10');
});
