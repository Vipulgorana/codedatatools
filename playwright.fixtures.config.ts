import { defineConfig, devices } from '@playwright/test';

/**
 * Layout verification with the DEV-ONLY fixture catalogue (/dev/preview/*), served by `astro dev`.
 * These pages never exist in production builds. CSP/headers are verified by the production
 * suite (playwright.config.ts); the dev server injects its own tooling scripts.
 * Run: `pnpm test:e2e:fixtures`. Screenshots → test-results/fixture-shots/.
 */
const PORT = 4398;

export default defineConfig({
  testDir: 'tests/e2e-fixtures',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `node node_modules/astro/bin/astro.mjs dev --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}/dev/preview/home`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { ASTRO_TELEMETRY_DISABLED: '1' },
  },
});
