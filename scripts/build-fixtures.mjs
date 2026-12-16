// Builds the site WITH dev-only fixture routes into dist-fixtures/ (git-ignored, never deployed).
// Used by `pnpm test:e2e:workspace` so fixtures are tested under the real CSP/headers/Wrangler routing.
import { spawnSync } from 'node:child_process';

const result = spawnSync(
  process.execPath,
  ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', 'dist-fixtures'],
  {
    stdio: 'inherit',
    env: { ...process.env, PUBLIC_CDT_FIXTURES: '1', ASTRO_TELEMETRY_DISABLED: '1' },
  },
);
process.exit(result.status ?? 1);
