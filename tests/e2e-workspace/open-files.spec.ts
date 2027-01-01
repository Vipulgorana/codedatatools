import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** One pixel. */
const DOT = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

const workspace = (page: Page) => page.locator('[data-workspace]').first();
const heading = (page: Page, name: string) =>
  page.getByRole('heading', { level: 1, name, exact: true });
const menu = (page: Page) =>
  workspace(page).locator('summary', { hasText: /^\s*(Open in|More(?! tools))/ });

async function sample(page: Page, slug: string): Promise<void> {
  await page.goto(`/${slug}`);
  await workspace(page)
    .getByRole('button', { name: /^(Try a )?sample$/i })
    .first()
    .click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success', { timeout: 20_000 });
}

async function openIn(page: Page, name: string): Promise<void> {
  await menu(page).click();
  await workspace(page).locator('details').getByRole('button', { name, exact: true }).click();
  await expect(heading(page, name)).toBeVisible();
}

test('images move through three tools and become a PDF, without a download', async ({ page }) => {
  await sample(page, 'image-resizer');
  await workspace(page)
    .locator('input[type=file]')
    .setInputFiles({ name: 'dot.png', mimeType: 'image/png', buffer: DOT });
  await expect(page.locator('[data-image-row]')).toHaveCount(2);
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await page.evaluate(() => Object.assign(window, { samePage: true }));
  const downloads: string[] = [];
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  const bodies: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET') bodies.push(r.url());
  });

  // Two images do not fit a tool for one image.
  await menu(page).click();
  const list = workspace(page).locator('details');
  await expect(list.getByRole('button', { name: 'Image Compressor' })).toBeVisible();
  await expect(list.getByRole('button', { name: 'Crop Image' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await openIn(page, 'Image Compressor');
  await expect(page).toHaveURL(/\/image-compressor$/);
  await expect(page.locator('[data-image-row]')).toHaveCount(2);
  await expect(workspace(page).locator('[data-action="choose"]')).toBeFocused();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await openIn(page, 'Images to PDF');
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await openIn(page, 'Compress PDF');
  await expect(page.locator('[data-pdf-row]')).toContainText('2 pages');

  await page.goBack();
  await expect(heading(page, 'Images to PDF')).toBeVisible();
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await page.goBack();
  await page.goBack();
  await expect(heading(page, 'Image Resizer')).toBeVisible();
  await expect(page.locator('[data-image-row]')).toHaveCount(2);

  expect(await page.evaluate(() => (window as { samePage?: boolean }).samePage)).toBe(true);
  expect(downloads).toEqual([]);
  expect(bodies).toEqual([]);
  await page.goForward();
  await expect(heading(page, 'Image Compressor')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(history.state))).toBe('{"cdtStep":1}');
});

test('a cropped image goes on, and the menu is accessible', async ({ page }) => {
  await sample(page, 'crop-image');
  await menu(page).click();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press('Escape');
  await openIn(page, 'Image Compressor');
  await expect(page.locator('[data-image-row]')).toContainText(/\w+-cropped\.jpg/);
});

test('a tool that cannot be loaded says so and keeps the files', async ({ page, context }) => {
  await sample(page, 'rotate-pdf');
  await context.setOffline(true);
  await menu(page).click();
  await workspace(page).locator('details').getByRole('button', { name: 'Merge PDF' }).click();
  await expect(page.getByRole('alert')).toContainText('Merge PDF could not be opened');
  await expect(page.locator('[data-pdf-row]')).toHaveCount(1);
});

for (const [id, own] of [
  ['rotate-image', 'Rotate Image'],
  ['rotate-pdf', 'Rotate PDF'],
] as const) {
  test(`every tool in the list of ${id} starts with the file`, async ({ page }) => {
    test.slow();
    await sample(page, id);
    const targets = await page.locator('[data-workspace-mount]').getAttribute('data-open-in');
    const names = (JSON.parse(targets ?? '[]') as { name: string }[]).map((t) => t.name);
    expect(names.length).toBeGreaterThan(10);
    for (const name of names) {
      await openIn(page, name);
      await expect(workspace(page), name).not.toHaveAttribute('data-status', 'empty');
      await expect(page.getByRole('alert').filter({ hasText: /./ }), name).toHaveCount(0);
      await page.goBack();
      await expect(heading(page, own)).toBeVisible();
      await expect(workspace(page)).toHaveAttribute('data-status', 'success', { timeout: 15_000 });
    }
  });
}

/**
 * Safari on a Mac or an iPhone gives a pressed button no focus; the nearest element around it that
 * can have focus gets it. The WebKit of Playwright on Linux does not do this, so it is imitated.
 */
const focusLikeSafari = (page: Page) =>
  page.addInitScript(() => {
    document.addEventListener(
      'mousedown',
      (e) => {
        const button = (e.target as Element).closest('button');
        if (!button) return;
        e.preventDefault();
        button.parentElement?.closest<HTMLElement>('[tabindex], summary')?.focus();
      },
      true,
    );
  });

test('the menu works when a pressed button gets no focus, as in Safari', async ({ page }) => {
  await focusLikeSafari(page);
  await sample(page, 'black-and-white-image');
  await openIn(page, 'Image Compressor');
  await expect(page.locator('[data-image-row]')).toHaveCount(1);
  await openIn(page, 'Images to PDF');
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await openIn(page, 'Compress PDF');
  await expect(page.locator('[data-pdf-row]')).toHaveCount(1);

  await page.goto('/json-formatter');
  await workspace(page)
    .getByRole('button', { name: /^(Try a )?sample$/i })
    .first()
    .click();
  await page.locator('[data-action="process"]').click(); // on a phone this shows the result
  await expect(workspace(page)).toHaveAttribute('data-status', 'success');
  await openIn(page, 'JSON Minifier');
});

test('the menu closes when the keyboard leaves it', async ({ page }) => {
  await sample(page, 'black-and-white-image');
  await menu(page).press('Enter');
  const list = workspace(page).locator('details[open]');
  await expect(list).toHaveCount(1);
  await page.keyboard.press('Shift+Tab');
  await expect(list).toHaveCount(0);
});
