// Rewrites src/notices/notices.json from what the build ships (integrations/third-party-notices.mjs).
import { spawnSync } from 'node:child_process';

const result = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, UPDATE_NOTICES: '1', ASTRO_TELEMETRY_DISABLED: '1' },
});
process.exit(result.status ?? 1);
