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
  inSettings(page, () => settingControl(page, label).selectOption(value));

export const switchSetting = (page: Page, label: Label, on = true) =>
  inSettings(page, () => settingControl(page, label).setChecked(on));

export const fillSetting = (page: Page, label: Label, value: string) =>
  inSettings(page, () => settingControl(page, label).fill(value));

/** Empties the workspace and its undo history. */
export async function clearAll(page: Page) {
  const input = page.getByRole('tab').first();
  if (await input.isVisible()) await input.click();
  await page.locator('summary', { hasText: 'History' }).click();
  await page.getByRole('button', { name: 'Clear all and history' }).click();
}
