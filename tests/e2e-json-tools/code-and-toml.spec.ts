import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { enterText } from '../support/editor';

const workspace = (page: Page) => page.locator('[data-workspace]');
const output = (page: Page) => workspace(page).locator('.cm-content').last();
const run = async (page: Page, text: string) => {
  await enterText(page, text);
  await workspace(page).locator('[data-action="process"]').click();
};

async function accessible(page: Page) {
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

const JSON_TEXT = '{"order_id":7,"items":[{"gift":true},{}]}';
for (const [id, expected] of [
  ['json-to-csharp', 'public bool? Gift { get; set; }'],
  ['json-to-java', 'Boolean gift'],
  ['json-to-python', 'gift: bool | None = None'],
  ['json-to-go', 'Gift *bool `json:"gift,omitempty"`'],
  ['json-to-kotlin', 'val gift: Boolean? = null,'],
  ['json-to-dart', 'final bool? gift;'],
] as const)
  test(`${id}: optional field`, async ({ page }) => {
    await page.goto(`/${id}`);
    await run(page, JSON_TEXT);
    await expect(workspace(page)).toHaveAttribute('data-status', 'success');
    await expect(output(page)).toContainText(expected);
  });

test('json-to-csharp: accessible', async ({ page }) => {
  await page.goto('/json-to-csharp');
  await run(page, JSON_TEXT);
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await accessible(page);
});

test('toml-to-json: an error with its line, then the JSON', async ({ page }) => {
  await page.goto('/toml-to-json');
  await run(page, '[a]\nb = x');
  await expect(workspace(page)).toHaveAttribute('data-status', 'invalid');
  await expect(workspace(page)).toContainText('Text needs quotes, as in "x".');
  await expect(workspace(page).getByRole('button', { name: /line 2, col/i })).toBeVisible();
  await run(page, '[a]\nb = 1979-05-27');
  await expect(output(page)).toContainText('"b": "1979-05-27"');
  await accessible(page);
});

test('json-to-toml: tables and a dropped null', async ({ page }) => {
  await page.goto('/json-to-toml');
  await run(page, '{"a":{"b":1},"c":null}');
  await expect(output(page)).toContainText('[a]');
  await expect(workspace(page)).toContainText('TOML has no null');
});

test('jwt-encoder: signs, warns, and keeps the secret out of storage', async ({ page }) => {
  await page.goto('/jwt-encoder');
  await run(page, '{"sub":"1","exp":1767229200000}');
  await expect(output(page)).toContainText('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.');
  await expect(workspace(page)).toContainText('looks like milliseconds');
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(stored).not.toContain('example-secret');
  await accessible(page);
});
