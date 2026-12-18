import { expect, test } from '../e2e/fixtures';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

/**
 * Reproducible 4x CPU-throttled Chromium benchmark suite for Prompt 14 (XML & SQL tools).
 * Run:
 *   node scripts/build-fixtures.mjs
 *   $env:CDT_XML_SQL_BENCH='1'; pnpm exec playwright test xml-sql-bench.spec.ts --config playwright.xml-sql.config.ts --project=chromium
 */
test.skip(!process.env['CDT_XML_SQL_BENCH'], 'benchmark run only (set CDT_XML_SQL_BENCH=1)');
test.describe.configure({ mode: 'serial' });

function makeXmlRecords(targetBytes: number, valid = true): string {
  const row =
    '<item id="123" active="true"><name>Widget</name><note>' + 'x'.repeat(240) + '</note></item>';
  const count = Math.max(1, Math.floor((targetBytes - 30) / row.length));
  return valid ? `<catalog>${row.repeat(count)}</catalog>` : `<catalog>${row.repeat(count)}`;
}

function makeDeepXml(depth: number): string {
  return '<a>'.repeat(depth) + '<x>1</x>' + '</a>'.repeat(depth);
}

function makeSqlStatements(targetBytes: number, valid = true): string {
  const note = 's'.repeat(220);
  const stmt = `SELECT /*+ INDEX(u idx) */ u.id, '${note}' AS note FROM users u WHERE u.tenant = :tenant AND u.active = 1;\n`;
  const count = Math.max(1, Math.floor(targetBytes / stmt.length));
  const sql = stmt.repeat(count);
  return valid ? sql : sql + "SELECT 'unterminated";
}

function median(vals: readonly number[]): number {
  const s = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? (s[mid] ?? 0) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
}

test('Prompt 14 reproducible 4x CPU-throttled XML & SQL benchmarks + bundle check', async ({
  page,
}) => {
  test.setTimeout(300_000);

  const cases: {
    tool: string;
    label: string;
    expected: 'success' | 'invalid';
    payload: string;
  }[] = [
    {
      tool: 'xml-formatter',
      label: 'small-2KiB',
      expected: 'success',
      payload: makeXmlRecords(2 * 1024),
    },
    {
      tool: 'xml-formatter',
      label: 'medium-256KiB',
      expected: 'success',
      payload: makeXmlRecords(256 * 1024),
    },
    {
      tool: 'xml-formatter',
      label: 'large-2MiB',
      expected: 'success',
      payload: makeXmlRecords(2 * 1024 * 1024),
    },
    { tool: 'xml-formatter', label: 'deep-2400', expected: 'success', payload: makeDeepXml(2_400) },
    {
      tool: 'xml-formatter',
      label: 'invalid-2MiB-eof',
      expected: 'invalid',
      payload: makeXmlRecords(2 * 1024 * 1024, false),
    },
    {
      tool: 'xml-minifier',
      label: 'large-2MiB',
      expected: 'success',
      payload: makeXmlRecords(2 * 1024 * 1024),
    },
    {
      tool: 'xml-validator',
      label: 'near-limit-9.5MiB',
      expected: 'success',
      payload: makeXmlRecords(9_961_472),
    },
    {
      tool: 'xml-to-json',
      label: 'large-2MiB',
      expected: 'success',
      payload: makeXmlRecords(2 * 1024 * 1024),
    },
    {
      tool: 'sql-formatter',
      label: 'small-2KiB',
      expected: 'success',
      payload: makeSqlStatements(2 * 1024),
    },
    {
      tool: 'sql-formatter',
      label: 'large-2MiB',
      expected: 'success',
      payload: makeSqlStatements(2 * 1024 * 1024),
    },
    {
      tool: 'sql-formatter',
      label: 'invalid-2MiB',
      expected: 'invalid',
      payload: makeSqlStatements(2 * 1024 * 1024, false),
    },
    {
      tool: 'sql-minifier',
      label: 'near-limit-9.5MiB',
      expected: 'success',
      payload: makeSqlStatements(9_961_472),
    },
  ];

  const results: Record<string, unknown>[] = [];
  let cdp: Awaited<ReturnType<ReturnType<typeof page.context>['newCDPSession']>> | null = null;
  let lastTool = '';

  for (const c of cases) {
    if (c.tool !== lastTool) {
      await page.goto(`/${c.tool}`);
      await expect(page.locator('[data-workspace]')).toBeVisible();
      if (!cdp) {
        cdp = await page.context().newCDPSession(page);
        await cdp.send('Performance.enable');
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      }
      lastTool = c.tool;
    }

    const walls: number[] = [];
    const drifts: number[] = [];
    for (let run = 0; run < 3; run++) {
      await page.locator('input[type=file]').setInputFiles({
        name: `${c.label}.txt`,
        mimeType: 'text/plain',
        buffer: Buffer.from(c.payload),
      });
      await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'dirty');
      const m = await page.evaluate(async (expected) => {
        const ws = document.querySelector<HTMLElement>('[data-workspace]');
        const btn = document.querySelector<HTMLButtonElement>('[data-action="process"]');
        if (!ws || !btn) throw new Error('missing workspace');
        let last = performance.now();
        let maxDrift = 0;
        const timer = window.setInterval(() => {
          const now = performance.now();
          maxDrift = Math.max(maxDrift, Math.max(0, now - last - 16));
          last = now;
        }, 16);
        const start = performance.now();
        btn.click();
        await new Promise<void>((resolve, reject) => {
          const obs = new MutationObserver(() => {
            const st = ws.getAttribute('data-status');
            if (st === expected) {
              obs.disconnect();
              resolve();
            } else if (
              st === 'failed' ||
              st === 'cancelled' ||
              st === 'invalid' ||
              st === 'success'
            ) {
              obs.disconnect();
              reject(new Error(`Unexpected terminal status ${st} (expected ${expected})`));
            }
          });
          obs.observe(ws, { attributes: true, attributeFilter: ['data-status'] });
        });
        const wallMs = Math.round(performance.now() - start);
        window.clearInterval(timer);
        return { wallMs, maxDrift: Math.round(maxDrift) };
      }, c.expected);
      walls.push(m.wallMs);
      drifts.push(m.maxDrift);
      await page.getByText('Options', { exact: true }).first().click();
      await page.getByRole('button', { name: 'Reset and discard undo history' }).click();
      await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'empty');
    }

    await cdp?.send('HeapProfiler.collectGarbage');
    const heapBytes =
      (await cdp?.send('Performance.getMetrics'))?.metrics.find((m) => m.name === 'JSHeapUsedSize')
        ?.value ?? 0;

    results.push({
      tool: c.tool,
      case: c.label,
      bytes: c.payload.length,
      coldMs: walls[0],
      medianMs: Math.round(median(walls)),
      worstMs: Math.max(...walls),
      worstDriftMs: Math.max(...drifts),
      heapMiB: Number((heapBytes / (1024 * 1024)).toFixed(2)),
    });
    console.log('BENCH_CASE', JSON.stringify(results[results.length - 1]));
  }

  // Cancellation check on 9.5 MiB XML input
  await page.goto('/xml-formatter');
  await page.locator('input[type=file]').setInputFiles({
    name: 'cancel.xml',
    mimeType: 'application/xml',
    buffer: Buffer.from(makeXmlRecords(9_961_472)),
  });
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'dirty');
  const cancelMs = await page.evaluate(async () => {
    const ws = document.querySelector<HTMLElement>('[data-workspace]');
    const btn = document.querySelector<HTMLButtonElement>('[data-action="process"]');
    if (!ws || !btn) throw new Error('missing workspace');
    const start = performance.now();
    btn.click();
    await new Promise((r) => setTimeout(r, 15));
    const cBtn = [...document.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Cancel',
    );
    if (cBtn) cBtn.click();
    await new Promise<void>((resolve) => {
      if (ws.getAttribute('data-status') === 'cancelled') {
        resolve();
        return;
      }
      const obs = new MutationObserver(() => {
        const s = ws.getAttribute('data-status');
        if (s === 'cancelled' || s === 'success') {
          obs.disconnect();
          resolve();
        }
      });
      obs.observe(ws, { attributes: true, attributeFilter: ['data-status'] });
    });
    return Math.round(performance.now() - start);
  });

  // Measure gzip chunk sizes from dist-fixtures/_astro
  const assetDir = 'dist-fixtures/_astro';
  const assets = readdirSync(assetDir)
    .filter((f) => /^(Xml|Sql|worker|parser|tokenizer)/.test(f) && f.endsWith('.js'))
    .map((f) => {
      const buf = readFileSync(`${assetDir}/${f}`);
      return { file: f, rawB: buf.length, gzipB: gzipSync(buf).length };
    });

  console.log('XML_SQL_BENCH_RESULT', JSON.stringify({ results, cancelMs, assets }));
});
