import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '../e2e/fixtures';
import { startManual } from '../support/settings';

async function open(page: Page) {
  expect((await page.goto('/json-schema-validator'))?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('JSON Schema Validator');
  const ws = page.locator('[data-workspace]');
  await expect(ws).toBeVisible();
  const upload = (label: string, value: unknown) =>
    page.getByLabel(label, { exact: true }).setInputFiles({
      name: 'in.json',
      mimeType: 'application/json',
      buffer: Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)),
    });
  return {
    ws,
    report: ws.locator('[data-schema-report]'),
    errors: ws.getByRole('list', { name: 'Validation errors' }).locator(':scope > li'),
    run: () => ws.getByRole('button', { name: 'Validate', exact: true }).click(),
    load: async (schema: unknown, data: unknown) => {
      await upload('Upload schema file', schema);
      await upload('Upload JSON file', data);
    },
  };
}

test('json-schema-validator: errors, jumps, options, stale state, mobile width and axe', async ({
  page,
}, info) => {
  await startManual(page);
  test.setTimeout(90_000);
  const t = await open(page);
  await t.ws.getByRole('button', { name: 'Sample', exact: true }).click();
  await t.run();
  await expect(t.ws).toHaveAttribute('data-status', 'success');
  await expect(t.report).toContainText('Not valid: 3 errors');
  await expect(t.errors).toHaveCount(3);
  await expect(t.errors.nth(0)).toContainText('"mira.example.com" is not a valid email.');
  await expect(t.errors.nth(1)).toContainText('$.items[1].quantity');
  await expect(t.errors.nth(2)).toContainText('Property "cupon" is not allowed here.');

  // The buttons put the cursor on the value and on the rule.
  await t.errors.nth(1).getByRole('button', { name: 'JSON line 6' }).click();
  await expect(page.locator('[data-panel=right] .cm-activeLine')).toContainText('CABLE-5M');
  await expect(page.locator('[data-panel=right] .cm-content')).toBeFocused();
  await t.errors.nth(1).getByRole('button', { name: 'Schema line 20' }).click();
  await expect(page.locator('[data-panel=left] .cm-activeLine')).toContainText('"quantity"');

  await page.getByRole('checkbox', { name: 'Check formats' }).uncheck();
  await expect(t.errors).toHaveCount(2);

  // An edit makes the result out of date; the keyboard shortcut runs it again.
  await page.locator('[data-panel=right] .cm-content').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' ');
  await expect(t.ws).toHaveAttribute('data-stale', 'true');
  await expect(t.ws.locator('[data-stale-badge]')).toBeVisible();
  if (info.project.name === 'chromium') await page.keyboard.press('ControlOrMeta+Enter');
  else await t.run();
  await expect(t.ws).toHaveAttribute('data-stale', 'false');

  await t.load({ exclusiveMinimum: true, minimum: 5 }, 5);
  await t.run();
  await expect(page.getByRole('alert')).toContainText('only used in draft 4');
  await page.getByLabel('Version').selectOption('draft-04');
  await expect(t.report).toContainText('5 must be greater than 5.');

  await t.load({ oneOf: [{ required: ['a'] }, { type: 'array' }], minLenght: 1 }, {});
  await t.run();
  await expect(t.errors).toContainText('Required property "a" is missing.');
  await expect(t.report).toContainText('Did you mean "minLength"?');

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
});

test('json-schema-validator: hostile schemas stay local, stop in time and keep the page usable', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const external: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).hostname !== 'localhost') external.push(r.url());
  });
  const t = await open(page);
  await t.load({ $ref: 'https://schemas.example.com/a.json' }, {});
  await t.run();
  await expect(page.getByRole('alert')).toContainText('other files are not downloaded');
  expect(external).toEqual([]);

  // Deep documents, on a worker whose code is not optimized yet: the stack must be large enough.
  const nested = (levels: number) => '['.repeat(levels) + ']'.repeat(levels);
  await t.load({ type: 'array', items: { $ref: '#' } }, nested(200));
  await t.run();
  await expect(t.report).toHaveAttribute('data-valid', 'true');
  const branching = { anyOf: [{ allOf: [{ items: { $ref: '#' }, unevaluatedItems: false }] }] };
  await t.load(branching, nested(80));
  await t.run();
  await expect(t.ws).toHaveAttribute('data-status', 'success');
  await expect(t.report).toHaveAttribute('data-valid', 'true');

  // In Chromium and Firefox this pattern runs practically forever on one text. WebKit gives up on
  // it by itself after a while, so it takes many texts to reach the time limit there. `not` keeps
  // every item valid, because the check ends early after 200 errors.
  await t.load(
    { items: { not: { pattern: '^(([a-z])+.)+[A-Z]([a-z])+$' } } },
    Array.from({ length: 5000 }, () => 'a'.repeat(60)),
  );
  await t.run();
  await expect(t.ws).toHaveAttribute('data-status', 'processing');
  await t.ws.getByRole('button', { name: 'Cancel' }).click();
  await expect(t.ws).toHaveAttribute('data-status', 'cancelled');
  await t.run();
  await expect(t.ws).toHaveAttribute('data-status', 'failed', { timeout: 20_000 });
  await expect(page.getByRole('alert')).toContainText('was stopped');

  await t.load({ type: 'string' }, '"a"');
  await t.run();
  await expect(t.report).toHaveAttribute('data-valid', 'true');
});
