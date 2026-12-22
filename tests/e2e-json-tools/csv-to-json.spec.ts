import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';

test('csv-to-json: conversion, options, warnings, errors, download, mobile width and axe', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const external: string[] = [];
  page.on('request', (req) => {
    if (new URL(req.url()).hostname !== 'localhost') external.push(req.url());
  });

  expect((await page.goto('/csv-to-json'))?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('CSV to JSON');
  const ws = page.locator('[data-workspace]');
  const output = ws.locator('[data-panel=output] .cm-content');
  const convert = page.getByRole('button', { name: 'Convert to JSON', exact: true });
  const load = (name: string, text: string) =>
    page.locator('input[type=file]').setInputFiles({
      name,
      mimeType: 'text/csv',
      buffer: Buffer.from(text),
    });

  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await convert.click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(output).toContainText('"zip": "02139"');
  await expect(output).toContainText('"id": "90071992547409931"');

  // Detected delimiter and uneven rows are reported; markup in a cell stays text.
  await load('data.csv', 'a;b\n<img src=x onerror=window.__cdtXss=1>;2;3\n');
  await convert.click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(output).toContainText('"column_3": 3');
  await expect(ws).toContainText('semicolon-separated');
  expect(
    await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
  ).toBeUndefined();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download', exact: true }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('data.json');
  expect(JSON.parse(readFileSync(await download.path(), 'utf8'))).toEqual([
    { a: '<img src=x onerror=window.__cdtXss=1>', b: 2, column_3: 3 },
  ]);

  const shape = page.getByLabel('Rows as');
  if (!(await shape.isVisible())) await page.locator('summary', { hasText: 'Options' }).click();
  await shape.selectOption('arrays');
  await convert.click();
  await expect(output).toContainText('"a"');
  await expect(output).not.toContainText('column_3');

  await load('open.csv', 'a,b\n1,"x\n');
  await convert.click();
  await expect(ws).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toContainText('never closed');

  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  expect(external).toEqual([]);
});
