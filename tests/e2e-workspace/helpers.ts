import type { Locator, Page } from '@playwright/test';

export const input = (page: Page): Locator => page.getByRole('textbox', { name: 'Input text' });
export const output = (page: Page): Locator =>
  page.getByRole('textbox', { name: 'Collapsed output' });
export const workspace = (page: Page): Locator => page.locator('[data-workspace]');
export const badge = (page: Page): Locator => page.locator('[data-badge]');
export const btn = (page: Page, name: string | RegExp): Locator =>
  page.getByRole(
    'button',
    typeof name === 'string' ? { name: new RegExp(`^${name}(,|$| )`) } : { name },
  );

export async function open(page: Page, query = ''): Promise<void> {
  await page.goto(`/dev/workspace${query}`);
  await input(page).waitFor();
}

/** Replace the input text the way a paste does (one input event, no key-by-key typing). */
export async function setInput(page: Page, text: string): Promise<void> {
  await showTab(page, 'Input text');
  const box = input(page);
  await box.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  if (text) await page.keyboard.insertText(text);
}

export async function outputText(page: Page): Promise<string> {
  await showOutput(page);
  const text = (await output(page).innerText()).replaceAll('​', '').trim();
  return text === 'Output appears here' ? '' : text;
}

/** Below lg only one panel is visible; these switch tabs (no-ops on desktop). */
async function showTab(page: Page, name: string): Promise<void> {
  const tab = page.getByRole('tab', { name });
  if (
    (await tab.count()) > 0 &&
    (await tab.isVisible()) &&
    (await tab.getAttribute('aria-selected')) !== 'true'
  )
    await tab.click();
}
export const showOutput = (page: Page): Promise<void> => showTab(page, 'Collapsed output');
export const showInput = (page: Page): Promise<void> => showTab(page, 'Input text');

export async function boxOf(
  locator: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('element has no bounding box');
  return box;
}
