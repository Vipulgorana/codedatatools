import type { Page } from '@playwright/test';

/** Opens the folded parts below a tool (ADR-117), so that their text can be seen and checked. */
export async function openFolded(page: Page) {
  await page.locator('details.cdt-more').evaluateAll((parts) => {
    for (const part of parts) (part as HTMLDetailsElement).open = true;
  });
}
