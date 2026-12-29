import { test, expect } from '../e2e/fixtures';
import { clearAll } from '../support/settings';

test('benchmark JSON Formatter across limits, nesting, output expansion and Unicode', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium', 'Chromium CDP measurement');
  test.setTimeout(240_000);
  await page.goto('/json-formatter');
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
  const baseline = await heap();

  const measureProcess = () =>
    page.evaluate(async () => {
      const el = document.querySelector<HTMLElement>('[data-workspace]');
      if (!el) throw new Error('Missing workspace');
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
          if (['success', 'failed', 'invalid'].includes(el.dataset.status ?? '')) {
            ob.disconnect();
            resolve();
          }
        });
        ob.observe(el, { attributes: true });
      });
      el.querySelector<HTMLButtonElement>('[data-action=process]')?.click();
      await done;
      const wallMs = Math.round(performance.now() - start);
      await new Promise((r) => setTimeout(r, 20));
      clearInterval(timer);
      return { wallMs, maxTimerDriftMs: Math.round(drift) };
    });

  // 1. Scale across configured formatter boundaries: 1 KiB, 128 KiB, 512 KiB, 1 MiB, 5 MiB, 10 MiB
  const record = '{"id":1,"v":"' + 'x'.repeat(990) + '"},\n';
  for (const bytes of [1024, 131072, 524288, 1048576, 5242880, 10485760]) {
    const prefix = '[' + record.repeat(Math.floor((bytes - 4) / record.length)) + '0';
    for (const valid of [true, false]) {
      const source = prefix.padEnd(bytes - 1, ' ') + (valid ? ']' : '}');
      await page.locator('input[type=file]').setInputFiles({
        name: 'bench.json',
        mimeType: 'application/json',
        buffer: Buffer.from(source),
      });
      await expect(ws).toHaveAttribute('data-status', 'dirty', { timeout: 20_000 });
      const res = await measureProcess();
      await expect(ws).toHaveAttribute('data-status', valid ? 'success' : 'invalid');
      const used = await heap();
      await clearAll(page);
      await expect(ws).toHaveAttribute('data-status', 'empty');
      console.log(
        'FORMATTER_BENCH',
        JSON.stringify({ bytes, valid, ...res, baseline, used, afterReset: await heap() }),
      );
    }
  }

  // 2. Adversarial nesting (2,501 levels rejected before exponential whitespace expansion)
  const tooDeep = '['.repeat(2501) + ']'.repeat(2501);
  await page.locator('input[type=file]').setInputFiles({
    name: 'deep.json',
    mimeType: 'application/json',
    buffer: Buffer.from(tooDeep),
  });
  await expect(ws).toHaveAttribute('data-status', 'dirty', { timeout: 20_000 });
  const deepRes = await measureProcess();
  await expect(ws).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toContainText('2,500');
  console.log('FORMATTER_DEEP_GUARD', JSON.stringify(deepRes));

  // 3. Output expansion guard (> 200 MB formatted output stopped pre-allocation)
  const expanding = '['.repeat(1250) + '0,'.repeat(90_000) + '0' + ']'.repeat(1250);
  await page.locator('input[type=file]').setInputFiles({
    name: 'expand.json',
    mimeType: 'application/json',
    buffer: Buffer.from(expanding),
  });
  await expect(ws).toHaveAttribute('data-status', 'dirty', { timeout: 20_000 });
  const expandRes = await measureProcess();
  await expect(ws).toHaveAttribute('data-status', 'invalid');
  await expect(page.getByRole('alert')).toContainText('200 MB');
  console.log('FORMATTER_EXPAND_GUARD', JSON.stringify(expandRes));

  // 4. Unicode-heavy 4-byte emoji payload (~1 MiB)
  const emojiItem = '{"k":"😀🔥🚀✨"},';
  const emojiInput = '[' + emojiItem.repeat(36_000) + '{"end":"🎉"}]';
  await page.locator('input[type=file]').setInputFiles({
    name: 'unicode.json',
    mimeType: 'application/json',
    buffer: Buffer.from(emojiInput),
  });
  await expect(ws).toHaveAttribute('data-status', 'dirty', { timeout: 20_000 });
  const unicodeRes = await measureProcess();
  await expect(ws).toHaveAttribute('data-status', 'success');
  console.log(
    'FORMATTER_UNICODE_1MIB',
    JSON.stringify({ inBytes: Buffer.byteLength(emojiInput), ...unicodeRes }),
  );
});
