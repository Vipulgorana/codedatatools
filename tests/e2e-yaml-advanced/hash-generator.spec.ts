import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { expect, test } from '../e2e/fixtures';
import { chooseSetting } from '../support/settings';

test('hash-generator: text, raw file bytes, worker run, options, mobile width and axe', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const external: string[] = [];
  page.on('request', (req) => {
    if (new URL(req.url()).hostname !== 'localhost') external.push(req.url());
  });

  expect((await page.goto('/hash-generator'))?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('Hash Generator');
  const ws = page.locator('[data-workspace]');
  const output = ws.locator('[data-panel=output] .cm-content');
  const generate = page.getByRole('button', { name: 'Generate hash', exact: true });

  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await generate.click();
  await expect(ws).toHaveAttribute('data-status', 'success');
  await expect(output).toHaveText(
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );

  // CRLF, a NUL and an invalid UTF-8 byte must reach the hash unchanged. The larger file is
  // above the worker threshold.
  for (const bytes of [
    Buffer.from([0xef, 0xbb, 0xbf, 0x61, 0x0d, 0x0a, 0x00, 0xff]),
    Buffer.alloc(300_000, 0xa7),
  ]) {
    await page.locator('input[type=file]').setInputFiles({
      name: 'data.bin',
      mimeType: 'application/octet-stream',
      buffer: bytes,
    });
    await generate.click();
    await expect(output).toHaveText(createHash('sha256').update(bytes).digest('hex'));
  }

  await chooseSetting(page, 'Algorithm', 'md5');
  await generate.click();
  await expect(output).toHaveText(
    createHash('md5').update(Buffer.alloc(300_000, 0xa7)).digest('hex'),
  );
  await expect(ws).toContainText('MD5 is broken');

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
  expect(external).toEqual([]);
});
