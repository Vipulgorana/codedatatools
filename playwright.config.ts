import { defineConfig, devices } from '@playwright/test';

/**
 * E2E against the real static build served by Wrangler (Cloudflare static-asset routing, 404
 * handling and the CSP from _headers are all live). Run via `pnpm test:e2e` (builds first).
 * Local default: Chromium only. CI nightly matrix adds Firefox/WebKit (TESTING.md §7).
 * E2E_BASE_URL runs the same tests against a deployed host instead (DEPLOYMENT.md §5).
 */
const PORT = 8788;
const deployed = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // The default on a two-core CI runner is one worker, which leaves a core idle.
  ...(process.env.CI ? { workers: 2 } : {}),
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: deployed || `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  ...(deployed
    ? {}
    : {
        webServer: {
          command: `node node_modules/wrangler/bin/wrangler.js dev --port ${PORT} --log-level warn`,
          url: `http://localhost:${PORT}/`,
          reuseExistingServer: false,
          timeout: 120_000,
          env: { WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' },
        },
      }),
});
