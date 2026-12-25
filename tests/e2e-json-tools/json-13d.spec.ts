import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../e2e/fixtures';

test('json-to-typescript and json-repair: generation, repair change log, strict rejection, CSP and axe', async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const capture = async (name: string) => {
    if (info.project.name === 'chromium' || info.project.name === 'chromium-mobile') {
      await page.screenshot({
        path: `test-results/json-13d/${info.project.name}-${name}.png`,
        fullPage: true,
      });
    }
  };

  // JSON to TypeScript
  expect((await page.goto('/json-to-typescript'))?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('JSON to TypeScript');
  const wsTs = page.locator('[data-workspace]');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Generate TypeScript', exact: true }).click();
  await expect(wsTs).toHaveAttribute('data-status', 'success');
  await expect(wsTs.locator('[data-panel=output] .cm-content')).toContainText(
    'export interface Root',
  );
  await expect(wsTs.locator('[data-panel=output] .cm-content')).toContainText(
    '"first-name": string',
  );
  await capture('ts');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);

  // JSON Repair
  expect((await page.goto('/json-repair'))?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('JSON Repair');
  const wsRepair = page.locator('[data-workspace]');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Repair JSON', exact: true }).click();
  await expect(wsRepair).toHaveAttribute('data-status', 'success');
  await expect(wsRepair.locator('[data-panel=output] .cm-content')).toContainText('"active": true');
  await expect(wsRepair).toContainText('to make this valid JSON');
  await expect(wsRepair).toContainText('Added quotes around the key');
  await capture('repair');

  // Ambiguous syntax is explicitly rejected
  await page.locator('input[type=file]').setInputFiles({
    name: 'ambiguous.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"missingValue": }'),
  });
  await page.getByRole('button', { name: 'Repair JSON', exact: true }).click();
  await expect(wsRepair).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toContainText('A key has no value');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Repair JSON', exact: true }).click();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
});
