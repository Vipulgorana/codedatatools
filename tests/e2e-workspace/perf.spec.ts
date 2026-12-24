import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from '../e2e/fixtures';
import { input, open, workspace } from './helpers';
import { switchSetting } from '../support/settings';

/**
 * Prompt 10 measurements (reported, not gated — thresholds stay PROVISIONAL until Prompt 11).
 * Run: CDT_PERF=1 pnpm exec playwright test perf.spec.ts --config playwright.workspace.config.ts --project=desktop
 */
test.skip(!process.env['CDT_PERF'], 'measurement run only (set CDT_PERF=1)');
test.describe.configure({ mode: 'serial' });

const report = (name: string, data: unknown) => console.log(`PERF ${name} ${JSON.stringify(data)}`);

test('transfer sizes of built assets (gzip) and discovery pages load no editor code', async ({
  page,
}) => {
  const dir = 'dist-fixtures/_astro';
  const sizes = Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith('.js'))
      .map((f) => {
        const buf = readFileSync(`${dir}/${f}`);
        return [f, { raw: buf.length, gzip: gzipSync(buf).length }];
      }),
  );
  report('assets', sizes);

  const urls: string[] = [];
  page.on('request', (r) => urls.push(new URL(r.url()).pathname));
  for (const path of ['/', '/tools']) {
    urls.length = 0;
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await page.waitForLoadState('networkidle');
    const js = urls.filter((u) => u.endsWith('.js'));
    report(`discovery-js ${path}`, js);
    expect(
      js.filter((u) => /workspace|worker|codemirror/i.test(u)),
      path,
    ).toEqual([]);
  }
});

test('editor initialisation time (navigation → editor usable)', async ({ page }) => {
  const runs: number[] = [];
  for (let i = 0; i < 5; i++) {
    await page.addInitScript(() => {
      const t = setInterval(() => {
        const host = document.querySelector(
          '[data-workspace-root] [aria-label="Input text"], [data-workspace-root] div',
        );
        const sr = [...document.querySelectorAll('*')].find((e) =>
          e.shadowRoot?.querySelector('.cm-content'),
        );
        if (sr) {
          (window as unknown as { __editorReady: number }).__editorReady = performance.now();
          clearInterval(t);
        }
        void host;
      }, 5);
    });
    await open(page);
    runs.push(
      await page.evaluate(() => (window as unknown as { __editorReady: number }).__editorReady),
    );
  }
  report('editor-init-ms (poll 5ms)', {
    runs: runs.map((r) => Math.round(r)),
    median: [...runs].sort((a, b) => a - b)[2],
  });
});

async function loadFile(page: import('@playwright/test').Page, bytes: number) {
  const chunk = 'key":   "value with   spaces",\n';
  const buffer = Buffer.from(chunk.repeat(Math.ceil(bytes / chunk.length)).slice(0, bytes));
  await page
    .getByLabel(/Upload a file into/)
    .setInputFiles({ name: 'p.txt', mimeType: 'text/plain', buffer });
}

test('worker and inline processing times, cold and warm, by input size', async ({ page }) => {
  const rows: unknown[] = [];
  for (const kib of [1, 100, 1024, 5 * 1024]) {
    for (const mode of ['worker', 'inline']) {
      await open(page, `?mode=${mode}&hard=${30 * 1024 * 1024}&soft=${30 * 1024 * 1024}`);
      await switchSetting(page, 'Auto-process on input', false);
      await loadFile(page, kib * 1024);
      const walls: number[] = [];
      const workspaceTime: string[] = [];
      for (let i = 0; i < 3; i++) {
        // File decoding and editor updates are asynchronous. Time only a runnable input.
        await expect(workspace(page)).toHaveAttribute('data-status', 'dirty');
        const wall = await page.evaluate(async () => {
          const ws = document.querySelector('[data-workspace]') as HTMLElement;
          const done = new Promise<void>((res) => {
            const mo = new MutationObserver(() => {
              if (ws.dataset['status'] === 'success') {
                mo.disconnect();
                res();
              }
            });
            mo.observe(ws, { attributes: true });
          });
          const t0 = performance.now();
          (document.querySelector('[data-action="process"]') as HTMLElement).click();
          await done;
          return performance.now() - t0;
        });
        walls.push(Math.round(wall * 10) / 10);
        workspaceTime.push(
          (await page.locator('[data-stats]').innerText()).match(/Time:\s*([^\n]+)/)?.[1] ?? '?',
        );
        // force a fresh run next iteration (keeps worker warm; marks dirty)
        await input(page).click();
        await page.keyboard.type(' ');
      }
      rows.push({ kib, mode, wallMs: walls, workspaceTimeShown: workspaceTime });
    }
  }
  report('worker-vs-inline (run1=cold incl. worker start, run2/3=warm)', rows);
});

test('responsiveness: main thread stays free during a 2 s worker run; typing latency on 1 MiB', async ({
  page,
}) => {
  await open(page, '?debounce=50');
  await switchSetting(page, 'Auto-process on input', false);
  await input(page).click();
  await page.keyboard.insertText('x @@delay:2000');
  const drift = await page.evaluate(async () => {
    let max = 0;
    let last = performance.now();
    const iv = setInterval(() => {
      const n = performance.now();
      max = Math.max(max, n - last - 16);
      last = n;
    }, 16);
    (document.querySelector('[data-action="process"]') as HTMLElement).click();
    await new Promise((r) => setTimeout(r, 1800));
    clearInterval(iv);
    return Math.round(max);
  });
  report('main-thread max timer drift during 1.8 s of worker processing (ms)', drift);
  await expect(workspace(page)).toHaveAttribute('data-status', 'success', { timeout: 10_000 });

  await open(page, `?debounce=50&hard=${30 * 1024 * 1024}&soft=${30 * 1024 * 1024}`);
  await switchSetting(page, 'Auto-process on input', false);
  await loadFile(page, 1024 * 1024);
  await page.evaluate(() => {
    (window as unknown as { __long: number[] }).__long = [];
    new PerformanceObserver((l) =>
      l
        .getEntries()
        .forEach((e) =>
          (window as unknown as { __long: number[] }).__long.push(Math.round(e.duration)),
        ),
    ).observe({ entryTypes: ['longtask'] });
  });
  await input(page).click();
  const t0 = Date.now();
  for (let i = 0; i < 20; i++) await page.keyboard.type('a');
  const perKey = (Date.now() - t0) / 20;
  report('typing on 1 MiB input', {
    avgMsPerKeystrokeIncludingPlaywrightOverhead: Math.round(perKey),
    longTasks: await page.evaluate(() => (window as unknown as { __long: number[] }).__long),
  });
});

test('memory: JS heap after loading, processing and clearing a 5 MiB input', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const m = await cdp.send('Performance.getMetrics');
    return (
      Math.round(
        ((m.metrics.find((x) => x.name === 'JSHeapUsedSize')?.value ?? 0) / 1024 / 1024) * 10,
      ) / 10
    );
  };
  await cdp.send('Performance.enable');
  await open(page, `?hard=${30 * 1024 * 1024}&soft=${30 * 1024 * 1024}&debounce=50`);
  const base = await heap();
  await loadFile(page, 5 * 1024 * 1024);
  await expect(workspace(page)).toHaveAttribute('data-status', 'success', { timeout: 30_000 });
  const loaded = await heap();
  await page.getByRole('button', { name: /^Clear/ }).click();
  await expect(workspace(page)).toHaveAttribute('data-status', 'empty');
  const cleared = await heap();
  report('heap MiB (main thread; worker heap not included)', {
    baseline: base,
    with5MiBLoadedAndProcessed: loaded,
    afterClear: cleared,
  });
});
