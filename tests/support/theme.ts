import type { Page } from '@playwright/test';

export type Scheme = 'light' | 'dark';

/** Opens every following page in this theme. The device setting has no effect (ADR-064). */
export async function startInTheme(page: Page, scheme: Scheme): Promise<void> {
  if (scheme === 'dark') await page.addInitScript(() => localStorage.setItem('cdt:theme', 'dark'));
}

/** Switches the page that is open to this theme with the header button. */
export async function switchTheme(page: Page, scheme: Scheme): Promise<void> {
  const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  if (dark !== (scheme === 'dark')) await page.locator('[data-theme-toggle]').click();
}
