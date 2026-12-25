import type { Page } from '@playwright/test';

/** Replaces the text of the input editor by typing. `fill` does not reach CodeMirror in WebKit. */
export async function enterText(page: Page, text: string): Promise<void> {
  await page.locator('[data-workspace] .cm-content').first().click();
  // An emulated iPhone runs on Linux, but CodeMirror expects the Mac shortcut there.
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Meta+a');
  await page.keyboard.insertText(text);
}
