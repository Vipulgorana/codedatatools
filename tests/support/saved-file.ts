import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Clicks and returns the file that the page saves. Firefox also opens a saved WebP or PDF in a tab,
 * and Playwright then reports no download (checked in Firefox 162, which saves both files). With
 * `isOpened` the file is therefore read where the page gives it to the browser.
 */
export async function savedFile(
  page: Page,
  click: () => Promise<void>,
  isOpened = false,
): Promise<{ name: string; bytes: Buffer }> {
  if (!isOpened) {
    const waiting = page.waitForEvent('download');
    await click();
    const download = await waiting;
    return { name: download.suggestedFilename(), bytes: readFileSync(await download.path()) };
  }
  const saved = await page.evaluateHandle(() => {
    const create = URL.createObjectURL.bind(URL);
    const blobs = new Map<string, Blob>();
    URL.createObjectURL = (blob: Blob) => {
      const url = create(blob);
      blobs.set(url, blob);
      return url;
    };
    const file = new Promise<{ name: string; bytes: number[] }>((resolve) => {
      const listen = (event: MouseEvent) => {
        const link = event.target;
        const blob = link instanceof HTMLAnchorElement ? blobs.get(link.href) : undefined;
        if (!(link instanceof HTMLAnchorElement) || !blob) return;
        event.preventDefault();
        document.removeEventListener('click', listen);
        URL.createObjectURL = create;
        void blob.arrayBuffer().then((buffer) => {
          resolve({ name: link.download, bytes: [...new Uint8Array(buffer)] });
        });
      };
      document.addEventListener('click', listen);
    });
    return { file };
  });
  await click();
  const { name, bytes } = await saved.evaluate(({ file }) => file);
  return { name, bytes: Buffer.from(bytes) };
}
