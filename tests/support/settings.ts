import { expect, type Page } from '@playwright/test';

type Label = string | RegExp;

/** The control itself, without the "About …" button that explains it. */
export const settingControl = (page: Page, label: Label) =>
  page.locator('[data-workspace] :is(select, input)').and(page.getByLabel(label));

/** Runs `change` with the settings in view: already so on a wide screen, in a sheet on a phone. */
async function inSettings(page: Page, change: () => Promise<unknown>) {
  await expect(page.locator('[data-workspace]')).toBeVisible();
  const open = page.locator('[data-settings-open]');
  const isPhone = await open.isVisible();
  if (isPhone) await open.click();
  await change();
  if (isPhone) await page.getByRole('button', { name: 'Done', exact: true }).click();
}

export const chooseSetting = (page: Page, label: Label, value: string | { label: string }) =>
  inSettings(page, async () => {
    // A few short choices are drawn side by side on a wide screen.
    const segment = page
      .locator('[data-workspace]')
      .getByRole('group', { name: label })
      .locator(`input[type=radio][value="${String(value)}"]`);
    if (await segment.count()) await segment.check({ force: true });
    else await settingControl(page, label).selectOption(value);
  });

export const switchSetting = (page: Page, label: Label, on = true) =>
  inSettings(page, () => settingControl(page, label).setChecked(on));

export const fillSetting = (page: Page, label: Label, value: string) =>
  inSettings(page, () => settingControl(page, label).fill(value));

/** Empties the workspace and its undo history. */
export async function clearAll(page: Page) {
  const input = page.getByRole('tab').first();
  if (await input.isVisible()) await input.click();
  await page.locator('summary', { hasText: 'Edit' }).click();
  await page.getByRole('button', { name: 'Clear all and history' }).click();
}

/**
 * Turns "Update as you type" off before the page loads, as a visitor who prefers the button has it.
 * It is on by default (ADR-080).
 */
export const startManual = (page: Page) =>
  page.addInitScript(() => {
    if (window !== window.top) return; // a sandboxed preview has no storage
    const key = `cdt:ws:${location.pathname.replaceAll('/', '')}`;
    if (localStorage.getItem(key) === null) localStorage.setItem(key, 'false');
  });
