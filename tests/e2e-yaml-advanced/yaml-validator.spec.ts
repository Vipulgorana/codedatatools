import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';

const workspace = (page: Page) => page.locator('[data-workspace]');

async function validate(page: Page, text: string) {
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'a.yaml', mimeType: 'text/yaml', buffer: Buffer.from(text) });
  await page.getByRole('button', { name: 'Validate YAML', exact: true }).click();
}

test('yaml-validator: verdict, warnings, jump to a value, errors, 320 px and axe', async ({
  page,
}) => {
  await page.goto('/yaml-validator');
  await expect(page.locator('h1')).toHaveText('YAML Validator');
  const ws = workspace(page);
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Validate YAML', exact: true }).click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(ws.locator('[data-panel=output]')).toContainText('valid, with 2 warnings');
  await expect(ws).toContainText('3.10 is a number, so it becomes 3.1.');

  const axe = async () =>
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations.map((v) => v.id);
  expect(await axe()).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);

  await ws.getByRole('button', { name: 'Line 4, col 5' }).click();
  // Jumping selects the character at the position, so the cursor ends one column after it.
  await expect(ws).toContainText('Ln 4, Col 6');
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('3');

  await validate(page, 'Value: !GetAtt Queue.Arn\n');
  await expect(ws).toHaveAttribute('data-status', 'success');
  await validate(page, 'a: 1\nuser: @name\n');
  await expect(page.getByRole('alert')).toContainText('line 2, column 7');
  await expect(ws.locator('[data-panel=output]')).toContainText('The input has an error');
  await expect(ws.locator('[data-panel=output]')).not.toContainText('JSON');
  expect(await axe()).toEqual([]);
});
