import { expect, test } from '@playwright/test';

/** How fast a tool page starts (ADR-121). */
test('a tool page names all its scripts in the head', async ({ page }) => {
  const late: string[] = [];
  await page.goto('/csv-to-sql');
  await expect(page.locator('[data-workspace] .cm-content').first()).toBeVisible();
  const named = await page.evaluate(() =>
    [...document.querySelectorAll('head link[rel="modulepreload"], script[src]')].map((e) =>
      new URL(e.getAttribute('href') ?? e.getAttribute('src') ?? '', location.href).toString(),
    ),
  );
  const loaded = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((r) => r.name)
      .filter((name) => name.includes('/_astro/') && name.endsWith('.js')),
  );
  for (const script of loaded) if (!named.includes(script)) late.push(script);
  expect(late).toEqual([]);
});

/** Stands in for an installed extension, which the page asks for a selected text (ADR-100). */
async function withExtension(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    const target = window as unknown as {
      chrome?: { runtime?: unknown };
      answerPage?: (reply: unknown) => void;
    };
    target.chrome = {
      ...target.chrome,
      runtime: {
        sendMessage: (_: string, message: { type: string }, answer: (reply: unknown) => void) => {
          if (message.type === 'take-selection') target.answerPage = answer;
        },
      },
    };
    // The page stops waiting after a second. Here that second never ends.
    const original = window.setTimeout.bind(window);
    window.setTimeout = ((run: () => void, ms?: number) =>
      ms === 1000 ? 0 : original(run, ms)) as typeof window.setTimeout;
  });
}

test('the tool does not wait for the extension, and takes a text that comes later', async ({
  page,
}) => {
  await withExtension(page);
  await page.goto('/json-minifier');
  await expect(page.locator('[data-workspace]')).toBeVisible();
  await page.evaluate(() =>
    (window as unknown as { answerPage: (reply: unknown) => void }).answerPage({
      text: '{ "late": true }',
    }),
  );
  await expect(page.locator('[data-workspace] .cm-content').first()).toContainText('"late"');
  await expect(page.locator('[data-workspace]')).toHaveCount(1);
});

test('no answer from the extension leaves the tool as it is', async ({ page }) => {
  await withExtension(page);
  await page.goto('/json-minifier');
  const editor = page.locator('[data-workspace] .cm-content').first();
  await editor.fill('[1, 2]');
  await page.evaluate(() =>
    (window as unknown as { answerPage: (reply: unknown) => void }).answerPage(undefined),
  );
  await expect(editor).toContainText('[1, 2]');
});
