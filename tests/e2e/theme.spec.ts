import { expect, test } from './fixtures';

const bg = (page: import('@playwright/test').Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const LIGHT = 'rgb(255, 255, 255)';
const DARK = 'rgb(11, 15, 20)';
const toggle = (page: import('@playwright/test').Page) => page.locator('[data-theme-toggle]');

test.describe('theme', () => {
  test('system preference is followed with no stored choice (light and dark)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    expect(await bg(page)).toBe(LIGHT);
    await page.emulateMedia({ colorScheme: 'dark' });
    expect(await bg(page)).toBe(DARK); // live OS change, no reload, no JS needed
    await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'system');
  });

  test('toggle cycles System → Light → Dark → System and persists across reloads', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(toggle(page)).toHaveAccessibleName(/System\. Switch to Light/);
    await toggle(page).click();
    expect(await bg(page)).toBe(LIGHT);
    await expect(toggle(page)).toHaveAccessibleName(/Light\. Switch to Dark/);
    await page.reload();
    expect(await bg(page)).toBe(LIGHT);
    await toggle(page).click();
    expect(await bg(page)).toBe(DARK);
    expect(await page.evaluate(() => localStorage.getItem('cdt:theme'))).toBe('dark');
    await toggle(page).click();
    expect(await page.evaluate(() => localStorage.getItem('cdt:theme'))).toBeNull();
    expect(await bg(page)).toBe(DARK); // back to system (dark)
  });

  test('saved theme is applied before first paint (no flash)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.addInitScript(() => localStorage.setItem('cdt:theme', 'dark'));
    // Record the theme at the moment <body> first exists, before any module script runs.
    await page.addInitScript(() => {
      new MutationObserver((_, obs) => {
        if (document.body) {
          (window as unknown as { __first: string }).__first = document.documentElement.className;
          obs.disconnect();
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto('/');
    const first = await page.evaluate(() => (window as unknown as { __first: string }).__first);
    expect(first).toContain('dark');
  });

  test('works when localStorage throws (private mode / blocked storage)', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked');
        },
      });
    });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    expect(await bg(page)).toBe(LIGHT);
    await toggle(page).click();
    expect(await bg(page)).toBe(LIGHT);
    await toggle(page).click();
    expect(await bg(page)).toBe(DARK);
  });

  test('the browser bar colour follows the chosen theme, also after a reload', async ({ page }) => {
    const active = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')]
          .filter((m) => matchMedia(m.media).matches)
          .map((m) => m.content),
      );
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    expect(await active()).toEqual(['#ffffff']);
    await toggle(page).click();
    await toggle(page).click();
    expect(await active()).toEqual(['#0b0f14']);
    await page.reload();
    expect(await active()).toEqual(['#0b0f14']);
    await toggle(page).click();
    expect(await active(), 'system again').toEqual(['#ffffff']);
  });

  test('toggle is keyboard operable', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'light');
    await page.keyboard.press('Space');
    await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'dark');
  });
});
