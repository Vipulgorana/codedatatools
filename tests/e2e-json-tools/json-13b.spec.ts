import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../e2e/fixtures';

test('json-to-csv, json-to-yaml, json-to-xml: conversions, warnings, CSP, screenshots and axe', async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const capture = async (name: string) => {
    if (info.project.name === 'chromium' || info.project.name === 'chromium-mobile') {
      await page.screenshot({
        path: `test-results/json-13b/${info.project.name}-${name}.png`,
        fullPage: true,
      });
    }
  };

  // JSON to CSV
  expect((await page.goto('/json-to-csv'))?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('JSON to CSV');
  const wsCsv = page.locator('[data-workspace]');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Convert to CSV', exact: true }).click();
  await expect(wsCsv).toHaveAttribute('data-status', 'success');
  await expect(wsCsv.locator('[data-panel=output] .cm-content')).toContainText('user.name');
  await capture('csv');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);

  // JSON to YAML
  expect((await page.goto('/json-to-yaml'))?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('JSON to YAML');
  const wsYaml = page.locator('[data-workspace]');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Convert to YAML', exact: true }).click();
  await expect(wsYaml).toHaveAttribute('data-status', 'success');
  await expect(wsYaml.locator('[data-panel=output] .cm-content')).toContainText('flagWord: "yes"');
  await capture('yaml');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);

  // JSON to XML
  expect((await page.goto('/json-to-xml'))?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('JSON to XML');
  const wsXml = page.locator('[data-workspace]');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await page.getByRole('button', { name: 'Convert to XML', exact: true }).click();
  await expect(wsXml).toHaveAttribute('data-status', 'success');
  await expect(wsXml.locator('[data-panel=output] .cm-content')).toContainText(
    '&amp; tax &lt;v2&gt;',
  );
  await capture('xml');
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
});
