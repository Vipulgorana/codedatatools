import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from '../e2e/fixtures';

/**
 * Phases 13F.4 + 13G comprehensive audit (screenshots by tool, multi-width overflow, dark/light axe,
 * 200% zoom, reduced motion, 4x CPU-throttled Chromium benchmarks, bundle isolation).
 * Run: CDT_AUDIT_13G=1 node scripts/build-fixtures.mjs && CDT_AUDIT_13G=1 pnpm exec playwright test review-13g.spec.ts --config playwright.json-tools.config.ts --project=chromium
 */
test.skip(!process.env['CDT_AUDIT_13G'], 'audit run only (set CDT_AUDIT_13G=1)');
test.describe.configure({ mode: 'serial' });

interface ToolAuditDef {
  id: string;
  path: string;
  action: string;
  invalidPayload?: string;
}

const TOOLS: readonly ToolAuditDef[] = [
  { id: 'json-minifier', path: '/json-minifier', action: 'Minify JSON', invalidPayload: '{"a": }' },
  {
    id: 'json-formatter',
    path: '/json-formatter',
    action: 'Format JSON',
    invalidPayload: '{"a": }',
  },
  {
    id: 'json-validator',
    path: '/json-validator',
    action: 'Validate JSON',
    invalidPayload: '{"a":[1,]}',
  },
  { id: 'json-escape', path: '/json-escape', action: 'Escape JSON' },
  {
    id: 'json-unescape',
    path: '/json-unescape',
    action: 'Unescape JSON',
    invalidPayload: '"bad\\x20"',
  },
  { id: 'json-to-csv', path: '/json-to-csv', action: 'Convert to CSV', invalidPayload: '[1,2,3]' },
  {
    id: 'json-to-yaml',
    path: '/json-to-yaml',
    action: 'Convert to YAML',
    invalidPayload: '{"a":}',
  },
  {
    id: 'json-to-xml',
    path: '/json-to-xml',
    action: 'Convert to XML',
    invalidPayload: '{"bad":"\\u0007"}',
  },
  {
    id: 'json-viewer',
    path: '/json-viewer',
    action: 'View JSON Tree',
    invalidPayload: '{"a":[1,]}',
  },
  { id: 'json-diff', path: '/json-diff', action: 'Compare JSON', invalidPayload: '{"left":"bad"' },
  {
    id: 'json-to-typescript',
    path: '/json-to-typescript',
    action: 'Generate TypeScript',
    invalidPayload: '{bad}',
  },
  {
    id: 'json-repair',
    path: '/json-repair',
    action: 'Repair JSON',
    invalidPayload: '{"missing": }',
  },
];

const WIDTHS = [320, 390, 768, 1024, 1280, 1440] as const;

async function waitForWorkspaceReady(page: Page) {
  await expect(page.locator('[data-workspace] [data-action="process"]')).toBeVisible();
}

test('13G: organize light/dark/mobile/error screenshots, check 320-1440px reflow, reduced-motion, 200% zoom, and WCAG 2.2 AA', async ({
  page,
}) => {
  test.setTimeout(600_000);

  for (const t of TOOLS) {
    const dir = `playwright-report/review-13g/${t.id}`;
    mkdirSync(dir, { recursive: true });

    // Light mode desktop 1280x800
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(t.path);
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark');
      try {
        localStorage.setItem('theme', 'light');
      } catch {
        /* ignore storage restrictions */
      }
    });
    await waitForWorkspaceReady(page);
    if (t.id === 'json-diff') {
      await page.getByRole('button', { name: 'Sample pair' }).click();
    } else {
      await page.getByRole('button', { name: 'Sample', exact: true }).click();
    }
    await page.getByRole('button', { name: t.action, exact: true }).click();
    await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'success');

    // Expand errors/faq preview? Keep default initial documentation view for clean review
    await page.screenshot({ path: `${dir}/desktop-light.png`, fullPage: false });
    const lightAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(lightAxe.violations, `${t.id} light axe`).toEqual([]);

    // Dark mode desktop 1280x800 (wait cleanly past 100ms CSS color transitions)
    await page.evaluate(() => {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme-pref', 'dark');
    });
    await page.waitForTimeout(160);
    await page.screenshot({ path: `${dir}/desktop-dark.png`, fullPage: false });
    const darkAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(darkAxe.violations, `${t.id} dark axe`).toEqual([]);

    // Multi-width horizontal overflow check (320, 390, 768, 1024, 1280, 1440)
    await page.evaluate(() => document.documentElement.classList.remove('dark'));
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: w < 768 ? 844 : 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `${t.id} overflow at ${w}px`).toBe(false);
    }

    // Mobile 390px screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${dir}/mobile-390.png`, fullPage: false });

    // Error / Empty state screenshot on desktop 1280x800
    await page.setViewportSize({ width: 1280, height: 800 });
    if (t.invalidPayload) {
      await page
        .locator('input[type=file]')
        .first()
        .setInputFiles({
          name: 'invalid.json',
          mimeType: 'application/json',
          buffer: Buffer.from(t.invalidPayload),
        });
      await page.getByRole('button', { name: t.action, exact: true }).click();
      await expect(page.locator('[data-workspace]')).toHaveAttribute('data-status', 'invalid');
      await page.screenshot({ path: `${dir}/error-state.png`, fullPage: false });
    } else {
      await page.getByRole('button', { name: 'Clear', exact: true }).click();
      await page.screenshot({ path: `${dir}/empty-state.png`, fullPage: false });
    }

    // Reduced-motion & 200% zoom/reflow check (640px CSS width corresponds to 1280px at 200% browser zoom)
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 640, height: 500 });
    const zoomOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(zoomOverflow, `${t.id} 200% zoom reflow overflow`).toBe(false);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
});

test('13F.4: 4x CPU-throttled Chromium benchmarks, bundle sizes, and zero React on discovery pages', async ({
  page,
  context,
}) => {
  test.setTimeout(300_000);

  // Discovery zero-React/CodeMirror check + bundle footprint
  const urls: string[] = [];
  page.on('request', (req) => urls.push(new URL(req.url()).pathname));
  for (const p of ['/', '/tools', '/json-tools']) {
    urls.length = 0;
    await page.goto(p);
    await page.waitForLoadState('networkidle');
    const js = urls.filter((u) => u.endsWith('.js'));
    expect(
      js.filter((u) => /react|codemirror|workspace|worker/i.test(u)),
      p,
    ).toEqual([]);
  }

  const assetsDir = 'dist-fixtures/_astro';
  const jsFiles = readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
  const bundleReport = jsFiles
    .map((f) => {
      const buf = readFileSync(`${assetsDir}/${f}`);
      return { file: f, raw: buf.length, gzip: gzipSync(buf).length };
    })
    .sort((a, b) => b.gzip - a.gzip)
    .slice(0, 15);
  console.log('AUDIT_BUNDLES', JSON.stringify(bundleReport));

  // Enable 4x CPU throttling for engine processing benchmarks
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  const makeRecords = (targetBytes: number) => {
    const rec = '{"id":1,"name":"Alice","active":true,"score":98.5,"tags":["json","tool"]},';
    const count = Math.max(1, Math.floor((targetBytes - 2) / rec.length));
    return '[' + rec.repeat(count).slice(0, -1) + ']';
  };
  const smallPayload = makeRecords(2 * 1024);
  const mediumPayload = makeRecords(180 * 1024);
  const largePayload = makeRecords(2 * 1024 * 1024);
  const deepArrayPayload = '['.repeat(400) + '1' + ']'.repeat(400);
  const deepObjectPayload = '{"a":'.repeat(400) + '1' + '}'.repeat(400);

  const results: unknown[] = [];

  for (const t of TOOLS) {
    await page.goto(t.path);
    await waitForWorkspaceReady(page);
    const loadedRequests: string[] = [];
    page.on('request', (r) => {
      const pathname = new URL(r.url()).pathname;
      if (pathname.endsWith('.js')) loadedRequests.push(pathname);
    });

    const cases: { label: string; payload: string; expectStatus?: string }[] =
      t.id === 'json-diff'
        ? [
            { label: 'small', payload: JSON.stringify({ a: 1, b: 2 }) },
            { label: 'medium-left', payload: mediumPayload },
          ]
        : t.id === 'json-escape' || t.id === 'json-unescape'
          ? [
              {
                label: 'small',
                payload: t.id === 'json-escape' ? 'hello\n"world"\t😀' : 'hello\\n\\"world\\"\\t😀',
              },
              {
                label: 'medium-180k',
                payload:
                  t.id === 'json-escape'
                    ? 'line\t"val"\n'.repeat(15000)
                    : 'line\\t\\"val\\"\\n'.repeat(11000),
              },
              {
                label: 'large-2m',
                payload:
                  t.id === 'json-escape'
                    ? 'line\t"val"\n'.repeat(180000)
                    : 'line\\t\\"val\\"\\n'.repeat(130000),
              },
              ...(t.invalidPayload
                ? [{ label: 'invalid', payload: t.invalidPayload, expectStatus: 'invalid' }]
                : []),
            ]
          : t.id === 'json-to-typescript'
            ? [
                { label: 'small-2k', payload: smallPayload },
                { label: 'medium-180k', payload: mediumPayload },
                { label: 'large-1m', payload: makeRecords(1024 * 1024) },
                { label: 'node-cap-2m', payload: largePayload, expectStatus: 'invalid' },
                ...(t.invalidPayload
                  ? [{ label: 'invalid', payload: t.invalidPayload, expectStatus: 'invalid' }]
                  : []),
                { label: 'deep-400', payload: deepArrayPayload },
              ]
            : [
                { label: 'small-2k', payload: smallPayload },
                { label: 'medium-180k', payload: mediumPayload },
                { label: 'large-2m', payload: largePayload },
                ...(t.invalidPayload
                  ? [{ label: 'invalid', payload: t.invalidPayload, expectStatus: 'invalid' }]
                  : []),
                {
                  label: 'deep-400',
                  payload: t.id === 'json-to-csv' ? deepObjectPayload : deepArrayPayload,
                },
              ];

    for (const c of cases) {
      if (t.id === 'json-diff') {
        await page
          .locator('input[type=file]')
          .first()
          .setInputFiles({
            name: 'left.json',
            mimeType: 'application/json',
            buffer: Buffer.from(c.payload),
          });
        await page
          .locator('input[type=file]')
          .nth(1)
          .setInputFiles({
            name: 'right.json',
            mimeType: 'application/json',
            buffer: Buffer.from(c.payload),
          });
      } else {
        await page.locator('input[type=file]').setInputFiles({
          name: 'bench.json',
          mimeType: 'application/json',
          buffer: Buffer.from(c.payload),
        });
      }

      const start = performance.now();
      await page.getByRole('button', { name: t.action, exact: true }).click();
      await expect(page.locator('[data-workspace]')).toHaveAttribute(
        'data-status',
        c.expectStatus ?? 'success',
        { timeout: 30_000 },
      );
      const wallMs = Math.round(performance.now() - start);
      const memUsed = await page.evaluate(() => {
        const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
        return m ? Math.round(m.usedJSHeapSize / (1024 * 1024)) : null;
      });
      results.push({ tool: t.id, case: c.label, bytes: c.payload.length, wallMs, heapMB: memUsed });
    }
  }

  console.log('AUDIT_BENCH_4X_CPU', JSON.stringify(results));
});
