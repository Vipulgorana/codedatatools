import { expect, type Page } from '@playwright/test';

type Label = string | RegExp;

/** The control itself, without the "About …" button that explains it. */
export const settingControl = (page: Page, label: Label) =>
  page.locator('[data-workspace] :is(select, input)').and(page.getByLabel(label));

/** The radio buttons of a setting whose choices are all in view. */
const choicesOf = (page: Page, label: Label) =>
  page.locator('[data-workspace]').getByRole('group', { name: label }).locator('input[type=radio]');

/**
 * Runs `change` with the setting in view: on the page, in one of the tabs of the side panel, or on a
 * phone in the sheet, where only the main ones are on the page.
 */
export async function inSettings(page: Page, label: Label, change: () => Promise<unknown>) {
  await expect(page.locator('[data-workspace]')).toBeVisible();
  const setting = settingControl(page, label).or(choicesOf(page, label)).first();
  const open = page.locator('[data-settings-open]');
  const isPhone = (await open.isVisible()) && !(await setting.isVisible());
  if (isPhone) await open.click();
  for (const tab of await page.locator('[data-options] [role=tab]').all()) {
    if (await setting.count()) break;
    await tab.click();
  }
  await change();
  if (isPhone) await page.getByRole('button', { name: 'Done', exact: true }).click();
}

export const chooseSetting = (page: Page, label: Label, value: string | { label: string }) =>
  inSettings(page, label, async () => {
    // Short choices are drawn as buttons. The label is what a visitor presses, and the click waits
    // until the sheet has stopped moving.
    const choice = page
      .locator('[data-workspace]')
      .getByRole('group', { name: label })
      .locator('label')
      .filter({ has: page.locator(`input[type=radio][value="${String(value)}"]`) });
    if (await choice.count()) await choice.click();
    else await settingControl(page, label).selectOption(value);
  });

export const switchSetting = (page: Page, label: Label, on = true) =>
  inSettings(page, label, () => settingControl(page, label).setChecked(on));

export const fillSetting = (page: Page, label: Label, value: string) =>
  inSettings(page, label, () => settingControl(page, label).fill(value));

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
