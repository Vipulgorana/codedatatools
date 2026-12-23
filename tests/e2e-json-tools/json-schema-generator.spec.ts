import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';

test('json-schema-generator: options, warnings, download, 320 px and axe', async ({ page }) => {
  test.setTimeout(40_000);
  await page.goto('/json-schema-generator');
  await expect(page.locator('h1')).toHaveText('JSON Schema Generator');
  const ws = page.locator('[data-workspace]');
  const upload = (text: string) =>
    page.locator('input[type=file]').setInputFiles({
      name: 'order.json',
      mimeType: 'application/json',
      buffer: Buffer.from(text),
    });
  const generate = async () => {
    await ws.locator('[data-action="process"]').click();
    await expect(ws).toHaveAttribute('data-status', 'success');
  };
  const save = async () => {
    const waiting = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download', exact: true }).first().click();
    const download = await waiting;
    return {
      name: download.suggestedFilename(),
      schema: JSON.parse(readFileSync(await download.path(), 'utf8')) as Record<string, unknown>,
    };
  };
  const violations = async () =>
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations.map((v) => v.id);

  await upload('[{"id":1,"note":null},{"id":2,"note":null,"items":[]}]');
  await generate();
  await expect(ws).toContainText('2 warnings');
  await expect(ws).toContainText('a list is empty');
  const first = await save();
  expect(first.name).toBe('order.schema.json');
  expect(first.schema).toMatchObject({
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    type: 'array',
    items: { required: ['id', 'note'] },
  });
  expect(await violations()).toEqual([]);

  await page.locator('summary', { hasText: 'Options' }).click();
  await page.getByLabel('Top-level list holds samples').check();
  await page.getByLabel('Refuse unknown names').check();
  await generate();
  expect((await save()).schema).toMatchObject({ type: 'object', additionalProperties: false });

  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  expect(await violations()).toEqual([]);

  await upload('{"id":}');
  await ws.locator('[data-action="process"]').click();
  await expect(page.getByRole('alert')).toContainText('line 1, column 7');
});
