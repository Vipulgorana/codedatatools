import { test } from '../e2e/fixtures';
import { open, setInput, workspace } from './helpers';
import { startInTheme } from '../support/theme';

/** Screenshots for comparison with design/mockups (set CDT_SHOTS=1). Output: test-results/workspace-shots/. */
test.skip(!process.env['CDT_SHOTS'], 'screenshot run only (set CDT_SHOTS=1)');

const dir = 'test-results/workspace-shots';
const SAMPLE =
  '{\n  "service": "api",\n  "enabled": true,\n  "tags": ["a",   "b"],\n  "limits": { "rps": 100 }\n}\n';

for (const scheme of ['light', 'dark'] as const) {
  test(`shots ${scheme}`, async ({ page }, info) => {
    const m = info.project.name;
    await startInTheme(page, scheme);
    await open(page, '?debounce=50');
    await page.screenshot({ path: `${dir}/${m}-${scheme}-1-empty.png`, fullPage: true });
    await setInput(page, SAMPLE);
    await page.locator('[data-workspace][data-status="success"]').waitFor();
    await page.screenshot({ path: `${dir}/${m}-${scheme}-2-success.png`, fullPage: true });
    await setInput(page, '{\n  "a": 1,\n  @@invalid\n}');
    await page.locator('[data-workspace][data-status="invalid"]').waitFor();
    await page.screenshot({ path: `${dir}/${m}-${scheme}-3-invalid.png`, fullPage: true });
    await workspace(page).scrollIntoViewIfNeeded();
  });
}
