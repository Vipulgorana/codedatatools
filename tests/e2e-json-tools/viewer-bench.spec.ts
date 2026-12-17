import { expect, test } from '../e2e/fixtures';

/**
 * Reproducible JSON Viewer benchmark suite (Prompt 14.0).
 * Measures cold + warm runs, median & worst-case wall latency, main-thread timer drift,
 * worker cancellation latency, and CDP JSHeapUsedSize under 4x CPU-throttled Chromium.
 *
 * Run:
 *   node scripts/build-fixtures.mjs
 *   $env:CDT_VIEWER_BENCH='1'; pnpm exec playwright test viewer-bench.spec.ts --config playwright.json-tools.config.ts --project=chromium
 */
test.skip(!process.env['CDT_VIEWER_BENCH'], 'benchmark run only (set CDT_VIEWER_BENCH=1)');
test.describe.configure({ mode: 'serial' });

interface BenchCase {
  name: string;
  expectedStatus: 'success' | 'invalid';
  payload: string;
}

function makeNested(depth: number): string {
  return '{"a":'.repeat(depth) + '1' + '}'.repeat(depth);
}

function makeRecords(targetBytes: number, valid = true): string {
  const row = '{"id":12345,"name":"alpha-beta","active":true,"score":98.75,"tags":["a","b"]},';
  const count = Math.max(1, Math.floor((targetBytes - 120) / row.length));
  const body = row.repeat(count) + '{"id":99999,"end":true}';
  return valid ? `{"items":[${body}]}` : `{"items":[${body}]`;
}

function makeStringHeavy(targetBytes: number): string {
  const chunk = 'x'.repeat(32_768);
  const count = Math.max(1, Math.floor((targetBytes - 200) / (chunk.length + 14)));
  const fields = Array.from({ length: count }, (_, i) => `"f${i}":"${chunk}"`);
  return `{${fields.join(',')}}`;
}

function makeCompactArray(count: number): string {
  return '[' + Array.from({ length: count }, (_, i) => String(i % 10)).join(',') + ']';
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

test('reproducible 4x CPU-throttled JSON Viewer benchmark protocol', async ({ page }) => {
  test.setTimeout(300_000);

  await page.goto('/json-viewer');
  await expect(page.locator('[data-workspace]')).toBeVisible();

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  const readHeapMiB = async (): Promise<number> => {
    await cdp.send('HeapProfiler.collectGarbage');
    const metrics = (await cdp.send('Performance.getMetrics')).metrics;
    const used = metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0;
    return Number((used / (1024 * 1024)).toFixed(2));
  };

  const cases: readonly BenchCase[] = [
    { name: 'small-2KiB-nested', expectedStatus: 'success', payload: makeRecords(2 * 1024) },
    { name: 'medium-256KiB-worker', expectedStatus: 'success', payload: makeRecords(256 * 1024) },
    {
      name: 'large-2MiB-objects',
      expectedStatus: 'success',
      payload: makeRecords(2 * 1024 * 1024),
    },
    {
      name: 'near-limit-9.5MiB-strings',
      expectedStatus: 'success',
      payload: makeStringHeavy(9_961_472),
    },
    {
      name: 'near-limit-450k-nodes',
      expectedStatus: 'success',
      payload: makeCompactArray(450_000),
    },
    { name: 'deep-2400-nesting', expectedStatus: 'success', payload: makeNested(2_400) },
    { name: 'guard-500k1-nodes', expectedStatus: 'invalid', payload: makeCompactArray(500_001) },
    {
      name: 'invalid-9.5MiB-eof',
      expectedStatus: 'invalid',
      payload: makeRecords(9_961_472, false),
    },
  ];

  const baselineHeap = await readHeapMiB();
  const rows: Record<string, unknown>[] = [];

  for (const c of cases) {
    const walls: number[] = [];
    const drifts: number[] = [];
    const peaks: number[] = [];
    const postResets: number[] = [];

    for (let run = 0; run < 3; run++) {
      await page.locator('input[type=file]').setInputFiles({
        name: `${c.name}.json`,
        mimeType: 'application/json',
        buffer: Buffer.from(c.payload),
      });
      await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'dirty');

      const res = await page.evaluate(async (expected) => {
        const ws = document.querySelector<HTMLElement>('[data-workspace]');
        const btn = document.querySelector<HTMLButtonElement>('[data-action="process"]');
        if (!ws || !btn) throw new Error('Workspace controls missing');
        let last = performance.now();
        let maxDrift = 0;
        const t = window.setInterval(() => {
          const now = performance.now();
          maxDrift = Math.max(maxDrift, Math.max(0, now - last - 16));
          last = now;
        }, 16);
        const start = performance.now();
        btn.click();
        await new Promise<void>((resolve, reject) => {
          const obs = new MutationObserver(() => {
            const s = ws.getAttribute('data-status');
            if (s === expected) {
              obs.disconnect();
              resolve();
            } else if (
              s === 'failed' ||
              s === 'cancelled' ||
              (s === 'invalid' && expected !== 'invalid')
            ) {
              obs.disconnect();
              reject(new Error(`Unexpected terminal status: ${s}`));
            }
          });
          obs.observe(ws, { attributes: true, attributeFilter: ['data-status'] });
        });
        const wallMs = performance.now() - start;
        window.clearInterval(t);
        return { wallMs, maxDrift };
      }, c.expectedStatus);

      walls.push(Math.round(res.wallMs));
      drifts.push(Math.round(res.maxDrift));
      peaks.push(await readHeapMiB());

      await page.getByRole('button', { name: 'Reset session', exact: true }).click();
      await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'empty');
      postResets.push(await readHeapMiB());
    }

    rows.push({
      case: c.name,
      bytes: c.payload.length,
      coldMs: walls[0],
      medianMs: Math.round(median(walls)),
      worstMs: Math.max(...walls),
      medianDriftMs: Math.round(median(drifts)),
      worstDriftMs: Math.max(...drifts),
      peakHeapMiB: Math.max(...peaks),
      postResetHeapMiB: postResets[postResets.length - 1],
    });
  }

  // Cancellation latency on near-limit dense input
  const cancelPayload = makeCompactArray(450_000);
  const cancelTimes: number[] = [];
  for (let run = 0; run < 3; run++) {
    await page.locator('input[type=file]').setInputFiles({
      name: 'cancel.json',
      mimeType: 'application/json',
      buffer: Buffer.from(cancelPayload),
    });
    await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'dirty');
    const ms = await page.evaluate(async () => {
      const ws = document.querySelector<HTMLElement>('[data-workspace]');
      const btn = document.querySelector<HTMLButtonElement>('[data-action="process"]');
      if (!ws || !btn) throw new Error('Workspace controls missing');
      const start = performance.now();
      btn.click();
      await new Promise((r) => setTimeout(r, 15));
      const cancelBtn = [...document.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === 'Cancel',
      );
      if (cancelBtn) cancelBtn.click();
      await new Promise<void>((resolve) => {
        if (ws.getAttribute('data-status') === 'cancelled') {
          resolve();
          return;
        }
        const obs = new MutationObserver(() => {
          if (
            ws.getAttribute('data-status') === 'cancelled' ||
            ws.getAttribute('data-status') === 'success'
          ) {
            obs.disconnect();
            resolve();
          }
        });
        obs.observe(ws, { attributes: true, attributeFilter: ['data-status'] });
      });
      return Math.round(performance.now() - start);
    });
    cancelTimes.push(ms);
    await page.getByRole('button', { name: 'Reset session', exact: true }).click();
    await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'empty');
  }

  console.log(
    'VIEWER_BENCH_RESULT',
    JSON.stringify({ baselineHeapMiB: baselineHeap, cases: rows, cancelMs: cancelTimes }),
  );
});
