// Writes Cloudflare-specific files after the static build (DEPLOYMENT.md §4):
// - dist/_redirects from the build-time manifest dist/redirects.json (then removes the manifest)
// - preview builds: X-Robots-Tag: noindex, nofollow for every path in dist/_headers
import { existsSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

/** @returns {import('astro').AstroIntegration} */
export default function cloudflareFiles() {
  return {
    name: 'codedatatools:cloudflare-files',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const manifest = join(out, 'redirects.json');
        if (!existsSync(manifest)) throw new Error('redirects.json manifest missing from build');
        /** @type {{from: string, to: string, status: number}[]} */
        const redirects = JSON.parse(readFileSync(manifest, 'utf8'));
        rmSync(manifest);
        if (redirects.length) {
          writeFileSync(
            join(out, '_redirects'),
            redirects.map((r) => `${r.from} ${r.to} ${r.status}`).join('\n') + '\n',
          );
        }
        logger.info(`_redirects: ${redirects.length} rule(s)`);

        const production = process.env.PUBLIC_SITE_ENV === 'production';
        if (!production) {
          appendFileSync(join(out, '_headers'), '\n/*\n  X-Robots-Tag: noindex, nofollow\n');
          logger.info('preview build: X-Robots-Tag noindex added to _headers');
        }
      },
    },
  };
}
