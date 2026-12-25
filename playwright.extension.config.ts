import { defineConfig } from '@playwright/test';

/** The browser extension with the built site (ADR-100). Extensions run in Chromium only. */
export default defineConfig({
  testDir: 'tests/e2e-extension',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  workers: 1,
  webServer: {
    command:
      'node node_modules/wrangler/bin/wrangler.js dev --config wrangler.fixtures.jsonc --port 8801 --log-level warn',
    url: 'http://localhost:8801/jwt-decoder',
    reuseExistingServer: false,
    env: { WRANGLER_SEND_METRICS: 'false' },
  },
});
