import { defineConfig, devices } from '@playwright/test';

/**
 * Workspace tests run against the FIXTURE BUILD (dist-fixtures, built by
 * scripts/build-fixtures.mjs) served by Wrangler — so the editors, workers and downloads are
 * exercised under the production CSP and static-asset routing. `pnpm test:e2e:workspace`.
 */
const PORT = 8789;

export default defineConfig({
  testDir: 'tests/e2e-workspace',
  fullyParallel: true,
  // The default on a two-core CI runner is one worker, which leaves a core idle.
  ...(process.env.CI ? { workers: 2 } : {}),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } },
    },
    // These two set their own viewports, so a second project would repeat the same checks.
    {
      name: 'mobile',
      testIgnore: ['**/accessibility.spec.ts', '**/touch.spec.ts'],
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    command: `node node_modules/wrangler/bin/wrangler.js dev --config wrangler.fixtures.jsonc --port ${PORT} --log-level warn`,
    url: `http://localhost:${PORT}/dev/workspace`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' },
  },
});
