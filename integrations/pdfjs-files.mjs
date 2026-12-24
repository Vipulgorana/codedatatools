// Serves the data files that PDF.js asks for by name (ADR-079): character maps for Asian fonts,
// stand-ins for the 14 standard fonts, and image decoders. The WebAssembly versions of the decoders
// are left out, because the security policy of the site does not allow WebAssembly.
import { cpSync, existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const base = `pdfjs/${version}`;
/** @param {string} path relative to the package */
const isServed = (path) =>
  /^(cmaps|standard_fonts)(\/|$)/.test(path) || /^wasm(\/(.*_fallback\.js|LICENSE.*))?$/.test(path);

/** @returns {import('astro').AstroIntegration} */
export default function pdfjsFiles() {
  return {
    name: 'codedatatools:pdfjs-files',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => {
        updateConfig({
          vite: { define: { __PDFJS_BASE__: JSON.stringify(`/${base}/`) } },
        });
      },
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(`/${base}`, (request, response, next) => {
          const path = normalize((request.url ?? '').split('?')[0] ?? '').replace(/^[/\\]+/, '');
          const file = join(root, path);
          if (path.includes('..') || !isServed(path) || !existsSync(file)) return next();
          response.setHeader(
            'Content-Type',
            path.endsWith('.js') ? 'text/javascript' : 'application/octet-stream',
          );
          response.end(readFileSync(file));
        });
      },
      'astro:build:done': ({ dir }) => {
        for (const folder of ['cmaps', 'standard_fonts', 'wasm'])
          cpSync(join(root, folder), join(fileURLToPath(dir), base, folder), {
            recursive: true,
            filter: (source) => isServed(source.slice(root.length + 1).replaceAll('\\', '/')),
          });
      },
    },
  };
}
