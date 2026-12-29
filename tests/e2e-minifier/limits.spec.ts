import { test, expect } from '../e2e/fixtures';
import { clearAll } from '../support/settings';
test('measure end-to-end processing at configured limits', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium', 'Chromium CDP measurement');
  test.setTimeout(240000);
  await page.goto('/json-minifier');
  // An opened file is processed at once, so the measurement starts it with the button instead.
  await page.getByLabel('Update as you type').uncheck();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    return (await cdp.send('Performance.getMetrics')).metrics.find(
      (m) => m.name === 'JSHeapUsedSize',
    )?.value;
  };
  const ws = page.locator('[data-workspace]');
  const record = '"' + 'x'.repeat(1018) + '",\n';
  const baseline = await heap();
  for (const bytes of [1024, 262144, 1048576, 5242880, 10485760, 20971520]) {
    const prefix = '[' + record.repeat(Math.floor((bytes - 4) / record.length)) + '0';
    for (const valid of [true, false]) {
      const source = prefix.padEnd(bytes - 1, ' ') + (valid ? ']' : '}');
      await page.locator('input[type=file]').setInputFiles({
        name: 'bench.json',
        mimeType: 'application/json',
        buffer: Buffer.from(source),
      });
      await expect(ws).toHaveAttribute('data-status', 'dirty', { timeout: 20000 });
      const result = await page.evaluate(async () => {
        const ws = document.querySelector<HTMLElement>('[data-workspace]');
        if (!ws) throw new Error('Missing workspace');
        let last = performance.now(),
          drift = 0;
        const timer = setInterval(() => {
          const now = performance.now();
          drift = Math.max(drift, now - last - 16);
          last = now;
        }, 16);
        const start = performance.now();
        const done = new Promise<void>((resolve) => {
          const ob = new MutationObserver(() => {
            if (['success', 'failed', 'invalid'].includes(ws.dataset.status ?? '')) {
              ob.disconnect();
              resolve();
            }
          });
          ob.observe(ws, { attributes: true });
        });
        ws.querySelector<HTMLButtonElement>('[data-action=process]')?.click();
        await done;
        const elapsed = performance.now() - start;
        await new Promise((r) => setTimeout(r, 20));
        clearInterval(timer);
        return { wallMs: Math.round(elapsed), maxTimerDriftMs: Math.round(drift) };
      });
      await expect(ws).toHaveAttribute('data-status', valid ? 'success' : 'invalid');
      const used = await heap();
      await clearAll(page);
      await expect(ws).toHaveAttribute('data-status', 'empty');
      console.log(
        'MINIFIER_BENCH',
        JSON.stringify({ bytes, valid, ...result, baseline, used, afterReset: await heap() }),
      );
    }
  }
});
