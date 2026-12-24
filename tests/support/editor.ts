import type { Page } from '@playwright/test';

/** Replaces the text of the input editor by typing. `fill` does not reach CodeMirror in WebKit. */
export async function enterText(page: Page, text: string): Promise<void> {
  await page.locator('[data-workspace] .cm-content').first().click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(text);
}
