import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * Sync Astro content collections into `.astro/data-store.json` before Vitest starts.
 * Vitest runs Vite with `command: 'serve'`, where Astro resolves `astro:content`
 * entries from `.astro/data-store.json` rather than `astro sync`'s build-cache
 * location under `node_modules/.astro/data-store.json`.
 */
export default async function setup(): Promise<void> {
  const root = process.cwd();
  const require = createRequire(import.meta.url);
  const astroPkgDir = dirname(require.resolve('astro/package.json'));
  const astroBin = resolve(astroPkgDir, 'bin', 'astro.mjs');

  await execFileAsync(process.execPath, [astroBin, 'sync', '--root', root], {
    cwd: root,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });

  const cachedStore = resolve(root, 'node_modules', '.astro', 'data-store.json');
  const devStoreDir = resolve(root, '.astro');
  const devStore = resolve(devStoreDir, 'data-store.json');

  if (existsSync(cachedStore)) {
    mkdirSync(devStoreDir, { recursive: true });
    copyFileSync(cachedStore, devStore);
  }
}
