import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../e2e/fixtures';

test('subnet-calculator: IPv4, IPv6, dividing, copy, download, errors, 320 px and axe', async ({
  page,
  browserName,
}) => {
  test.setTimeout(90_000);
  await page.goto('/subnet-calculator');
  await expect(page.locator('h1')).toHaveText('Subnet Calculator');
  const ws = page.locator('[data-workspace]');
  const row = (id: string) => ws.locator(`[data-result-row="${id}"] dd > span`);
  const address = ws.getByLabel('Address and prefix', { exact: true });

  await expect(row('hosts')).toHaveText('192.168.1.1 to 192.168.1.254');
  await address.fill('10.12.8.0 255.255.252.0');
  await expect(row('cidr')).toHaveText('10.12.8.0/22');
  await ws.getByLabel('Divide into').selectOption('4');
  await expect(ws.locator('ol li')).toHaveText([
    '10.12.8.0/24',
    '10.12.9.0/24',
    '10.12.10.0/24',
    '10.12.11.0/24',
  ]);
  if (browserName === 'chromium') {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await ws.getByRole('button', { name: 'Copy all', exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
      /^Network: 10\.12\.8\.0\/22\n[^]*\n\n10\.12\.8\.0\/24\n[^]*10\.12\.11\.0\/24$/,
    );
  }

  await address.fill('2001:db8:abcd:12::1/48');
  await expect(row('expanded')).toHaveText('2001:0db8:abcd:0000:0000:0000:0000:0000');
  await expect(row('broadcast')).toHaveCount(0);
  const waiting = page.waitForEvent('download');
  await ws.getByRole('button', { name: 'Download JSON' }).click();
  const file = await (await waiting).path();
  expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject({
    version: 6,
    details: { '/64 networks inside': '65,536' },
    networks: [
      '2001:db8:abcd::/50',
      '2001:db8:abcd:4000::/50',
      '2001:db8:abcd:8000::/50',
      '2001:db8:abcd:c000::/50',
    ],
  });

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

  await address.fill('10.0.0.1/33');
  await expect(ws.getByRole('alert')).toContainText('/33 is too long');
  await expect(ws.getByRole('button', { name: /^Copy all/ })).toBeDisabled();
});
