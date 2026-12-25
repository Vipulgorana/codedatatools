import { defineConfig, devices } from '@playwright/test';
import workspace from './playwright.workspace.config';

export default defineConfig({
  ...workspace,
  testDir: 'tests/e2e-generators-text',
  // Browsers start no service worker behind a test certificate; offline.spec.ts covers it over HTTP.
  use: {
    ...workspace.use,
    baseURL: 'https://localhost:8797',
    ignoreHTTPSErrors: true,
    serviceWorkers: 'block',
  },
  webServer: {
    command:
      'node node_modules/wrangler/bin/wrangler.js dev --config wrangler.fixtures.jsonc --port 8797 --local-protocol https --log-level warn',
    url: 'https://localhost:8797/uuid-generator',
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    env: { WRANGLER_SEND_METRICS: 'false' },
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'chromium-mobile', use: devices['Pixel 7'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'mobile', use: devices['iPhone 13'] },
  ],
  workers: 1,
});
