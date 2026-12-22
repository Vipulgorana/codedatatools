// Lighthouse gate on a production build (TESTING.md §6): mobile preset, median of three runs.
// Usage: PUBLIC_SITE_ENV=production pnpm build && pnpm lhci
// Serves dist/ with Wrangler, so the real headers and routing apply. CHROME_PATH overrides the
// browser; the default is the Chromium that Playwright installed.
import { execFile, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const PORT = 8794;
const RUNS = 3;
const PATHS = ['/', '/tools', '/json-tools', '/json-minifier', '/guides/json-minification'];

/** Release gates from ADR-014 and TESTING.md §8. Scores are 0–1. */
export const GATES = {
  performance: 0.95,
  accessibility: 1,
  'best-practices': 1,
  seo: 1,
  lcpMs: 2500,
  cls: 0.1,
};

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

/** Reduces one Lighthouse result to the numbers the gates use. */
export function summarize(lhr) {
  if (lhr.runtimeError) throw new Error(`${lhr.requestedUrl}: ${lhr.runtimeError.message}`);
  return {
    performance: lhr.categories.performance.score,
    accessibility: lhr.categories.accessibility.score,
    'best-practices': lhr.categories['best-practices'].score,
    seo: lhr.categories.seo.score,
    lcpMs: lhr.audits['largest-contentful-paint'].numericValue,
    cls: lhr.audits['cumulative-layout-shift'].numericValue,
    tbtMs: lhr.audits['total-blocking-time'].numericValue,
  };
}

/** @returns the median of each number, and every gate the medians miss. A missing number fails. */
export function evaluate(runs) {
  const medians = Object.fromEntries(
    Object.keys(runs[0]).map((key) => [key, median(runs.map((run) => run[key]))]),
  );
  const failures = Object.entries(GATES)
    .filter(([key, limit]) => {
      if (runs.some((run) => !Number.isFinite(run[key]))) return true;
      return key === 'lcpMs' || key === 'cls' ? medians[key] > limit : medians[key] < limit;
    })
    .map(([key, limit]) => `${key} ${medians[key]} (gate ${limit})`);
  return { medians, failures };
}

async function waitForServer(url, server) {
  for (let i = 0; i < 120; i++) {
    if (server.exitCode !== null) throw new Error(`Wrangler exited with code ${server.exitCode}`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* not listening yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`${url} did not respond within 60 s`);
}

async function runLighthouse(url, chromePath) {
  const args = [
    'node_modules/lighthouse/cli/index.js',
    url,
    '--quiet',
    '--output=json',
    '--no-enable-error-reporting',
    '--chrome-flags=--headless=new --no-sandbox',
  ];
  const env = { ...process.env, CHROME_PATH: chromePath };
  for (let attempt = 1; ; attempt++) {
    try {
      const { stdout } = await promisify(execFile)(process.execPath, args, {
        env,
        maxBuffer: 64 * 1024 * 1024,
      });
      return summarize(JSON.parse(stdout));
    } catch (error) {
      // Chrome sometimes records no trace. That is a failed measurement, not a low score, so only
      // this case is repeated; low scores never are.
      const reason = String(error.stderr || error.message).trim();
      if (attempt === 3)
        throw new Error(`Lighthouse could not measure ${url}: ${reason}`, { cause: error });
      console.log(`     ${url}: no measurement, trying again (${reason})`);
    }
  }
}

async function main() {
  const home = readFileSync('dist/index.html', 'utf8');
  if (/<meta name="robots" content="[^"]*noindex/.test(home))
    throw new Error('dist/ is a preview build. Build with PUBLIC_SITE_ENV=production first.');

  const { chromium } = await import('@playwright/test');
  const chromePath = process.env.CHROME_PATH ?? chromium.executablePath();
  const origin = `http://localhost:${PORT}`;
  const server = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'dev', '--port', String(PORT), '--log-level', 'warn'],
    {
      stdio: ['ignore', 'ignore', 'inherit'],
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' },
    },
  );
  let failed = false;
  try {
    await waitForServer(origin, server);
    for (const path of PATHS) {
      const runs = [];
      for (let i = 0; i < RUNS; i++) {
        runs.push(await runLighthouse(origin + path, chromePath));
      }
      const { medians, failures } = evaluate(runs);
      const score = (key) => Math.round(medians[key] * 100);
      console.log(
        `${failures.length ? 'FAIL' : 'ok  '} ${path}  perf ${score('performance')}  a11y ${score('accessibility')}  ` +
          `bp ${score('best-practices')}  seo ${score('seo')}  LCP ${Math.round(medians.lcpMs)} ms  ` +
          `TBT ${Math.round(medians.tbtMs)} ms  CLS ${medians.cls.toFixed(4)}`,
      );
      for (const failure of failures) console.log(`       ${failure}`);
      failed ||= failures.length > 0;
    }
  } finally {
    server.kill();
  }
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
