import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';

const TEXT = 'Zoë 日本 🚀 <img src=x onerror=window.__cdtXss=1>';

async function open(page: Page, id: string, h1: string) {
  await page.goto(`/${id}`);
  await expect(page.locator('h1')).toHaveText(h1);
  const ws = page.locator('[data-workspace]');
  return {
    ws,
    output: ws.locator('[data-panel=output] .cm-content'),
    run: () => ws.locator('[data-action="process"]').click(),
    load: (text: string) =>
      ws.locator('input[type=file]').setInputFiles({
        name: 'in.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(text),
      }),
    choose: async (label: string, value: string) => {
      const select = page.getByLabel(label);
      if (!(await select.isVisible()))
        await page.locator('summary', { hasText: 'Options' }).click();
      await select.selectOption(value);
      await page.keyboard.press('Escape');
    },
  };
}

async function checkPage(page: Page) {
  expect(
    await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
  ).toBeUndefined();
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
}

test('binary-translator: detects the direction, options, worker run and errors', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const t = await open(page, 'binary-translator', 'Binary Translator');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await t.run();
  await expect(t.output).toHaveText('Hello');

  const bits = [...Buffer.from(TEXT)].map((b) => b.toString(2).padStart(8, '0'));
  await t.load(TEXT);
  await t.run();
  await expect(t.output).toHaveText(bits.join(' '));
  await t.choose('Between bytes', 'none');
  await t.run();
  await expect(t.output).toHaveText(bits.join(''));
  await t.load(bits.join('\n'));
  await t.run();
  await expect(t.output).toHaveText(TEXT);

  await t.load('01001000 '.repeat(20_000)); // above the worker threshold
  await t.run();
  await expect(t.ws).toHaveAttribute('data-status', 'success');
  await expect(t.ws.locator('[data-stats]')).toContainText('20,000 B');
  await checkPage(page);

  await t.load('01001000 0110');
  await t.run();
  await expect(page.getByRole('alert')).toContainText('column 10');
});

test('hex-to-text: both directions, options, exact error position', async ({ page }) => {
  test.setTimeout(90_000);
  const t = await open(page, 'hex-to-text', 'Hex to Text');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await t.run();
  await expect(t.output).toHaveText('Hello');

  const hex = Buffer.from(TEXT).toString('hex');
  await t.load(hex.replace(/../g, '\\x$&'));
  await t.run();
  await expect(t.output).toHaveText(TEXT);

  await t.load('48 ff 69');
  await t.run();
  await expect(page.getByRole('alert')).toContainText('Byte 2 (0xFF)');
  await t.choose('Bytes that are not UTF-8', 'replace');
  await t.run();
  await expect(t.output).toHaveText('H\uFFFDi');

  await t.choose('Direction', 'to-hex');
  await t.load(TEXT);
  await t.run();
  await expect(t.output).toHaveText(hex.replace(/..(?=.)/g, '$& '));
  await checkPage(page);
});
