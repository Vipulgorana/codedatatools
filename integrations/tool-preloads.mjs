// Names every script that a tool page needs in its <head>, so that the browser loads all of them at
// once (ADR-121). Without this it finds them step by step: page script, React, the tool, the editor.
// Low priority, because the page text and its styles come first.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOADERS = 'src/islands/workspace/registry.ts';

/** @returns {import('astro').AstroIntegration} */
export default function toolPreloads() {
  /** Scripts of the browser build by file name. @type {Map<string, string[]>} */
  const imports = new Map();
  /** Source module to script. @type {Map<string, string>} */
  const scriptOf = new Map();

  /** @param {Iterable<string>} files */
  function withImports(files) {
    const all = new Set(files);
    for (const file of all) for (const next of imports.get(file) ?? []) all.add(next);
    return all;
  }

  return {
    name: 'codedatatools:tool-preloads',
    hooks: {
      'astro:config:setup': ({ command, updateConfig }) => {
        if (command !== 'build') return;
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'codedatatools:collect-scripts',
                /** @param {import('vite').Rollup.OutputBundle} bundle */
                generateBundle(_, bundle) {
                  if (this.environment.name !== 'client') return;
                  for (const item of Object.values(bundle)) {
                    if (item.type !== 'chunk') continue;
                    imports.set(item.fileName, item.imports);
                    for (const id of item.moduleIds) scriptOf.set(id, item.fileName);
                  }
                },
              },
            ],
          },
        });
      },
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        /** @type {Map<string, string>} */
        const scripts = new Map();
        for (const [, id, name] of readFileSync(LOADERS, 'utf8').matchAll(
          /'([a-z0-9-]+)':\s*\(\)\s*=>\s*import\('\.\/(\w+)'\)/g,
        )) {
          const module = [...scriptOf.keys()].find((path) =>
            path.endsWith(`/islands/workspace/${name}.tsx`),
          );
          if (id && module) scripts.set(id, scriptOf.get(module) ?? '');
        }

        let pages = 0;
        for (const name of readdirSync(out, { recursive: true, encoding: 'utf8' })) {
          if (!name.endsWith('.html')) continue;
          const html = readFileSync(join(out, name), 'utf8');
          const id = html.match(/ data-tool-id="([^"]+)"/)?.[1];
          if (!id) continue;
          const tool = scripts.get(id);
          if (!tool) throw new Error(`${name}: no script found for the tool "${id}"`);
          const named = [...html.matchAll(/<script[^>]* src="\/([^"]+)"/g)].map((m) => m[1] ?? '');
          const links = [...withImports([...named, tool])]
            .filter((file) => file.startsWith('_astro/') && !named.includes(file))
            .map((file) => `<link rel="modulepreload" fetchpriority="low" href="/${file}">`);
          writeFileSync(
            join(out, name),
            html.replace('</head>', () => `${links.join('')}</head>`),
          );
          pages += 1;
        }
        logger.info(`scripts named in advance on ${pages} tool pages`);
      },
    },
  };
}
