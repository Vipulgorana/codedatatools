// Keeps /licenses true (ADR-053). The list and licence texts live in src/notices/notices.json. Every
// build records the npm packages whose code ends up in the browser bundles, workers included, and
// fails when that file no longer matches. `pnpm notices:build` rewrites it.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FILE = join(ROOT, 'src/notices/notices.json');

/** Shipped files that are not JavaScript modules, so the bundle cannot reveal them. */
const COPIED = [
  { name: 'Inter', file: 'public/fonts/LICENSE-inter.txt', license: 'OFL-1.1' },
  { name: 'JetBrains Mono', file: 'public/fonts/LICENSE-jetbrains-mono.txt', license: 'OFL-1.1' },
  {
    name: 'Material Symbols',
    file: 'src/icons/LICENSE-material-symbols.txt',
    license: 'Apache-2.0',
  },
  {
    name: 'HTML Standard, named character references',
    file: 'src/engines/html-entity-shared/LICENSE-whatwg-html.txt',
    license: 'BSD-3-Clause',
  },
];

/** @param {string} from @param {string} name */
const packageDir = (from, name) => {
  let dir = dirname(createRequire(join(from, 'package.json')).resolve(name));
  for (; dir !== dirname(dir); dir = dirname(dir)) {
    try {
      if (JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name === name) return dir;
    } catch {
      // no package.json at this level
    }
  }
  throw new Error(`package ${name} not found`);
};

/**
 * The directory of the package a bundled module comes from, or null for our own code.
 * @param {string} id
 */
export function modulePackageDir(id) {
  const path = id.replaceAll('\\', '/');
  const inPackage = /^\0?(.*\/node_modules\/(?:@[^/]+\/)?[^/?]+)\//.exec(path)?.[1];
  if (inPackage) return inPackage;
  const bare = path.replace(/^\0/, '');
  // Small helpers that the build tools add to the output themselves.
  const vite = () => packageDir(packageDir(ROOT, 'astro'), 'vite');
  if (bare.startsWith('vite/')) return vite();
  if (bare.startsWith('rolldown/')) return packageDir(vite(), 'rolldown');
  if (path.startsWith('\0')) throw new Error(`notices: unknown source of bundled module "${bare}"`);
  return null;
}

/** @param {string} dir */
function readPackage(dir) {
  const { name, version, license } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const file = readdirSync(dir).find((f) => /^licen[cs]e(\.(md|txt))?$/i.test(f));
  if (!file || typeof license !== 'string') throw new Error(`notices: ${name} has no licence text`);
  let text = readFileSync(join(dir, file), 'utf8');
  // Vite appends the licences of everything it bundles for its own use; none of that is shipped.
  if (name === 'vite') text = text.split(/^# Licenses of bundled dependencies/m)[0] ?? text;
  return { name, version, license, text };
}

/**
 * One entry per distinct licence text, each with the components it covers.
 * @param {Iterable<string>} dirs
 */
export function buildNotices(dirs) {
  const components = [
    ...[...new Set(dirs)].map(readPackage),
    ...COPIED.map(({ file, ...c }) => ({ ...c, text: readFileSync(join(ROOT, file), 'utf8') })),
  ];
  /** @type {Map<string, {license: string, components: {name: string, version?: string}[], text: string}>} */
  const groups = new Map();
  for (const { text: raw, license, ...component } of components) {
    const text = raw.replaceAll('\r\n', '\n').replace(/^\n+|\s+$/g, '');
    const group = groups.get(text) ?? { license, components: [], text };
    group.components.push(component);
    groups.set(text, group);
  }
  const order = (/** @type {string} */ a, /** @type {string} */ b) => (a < b ? -1 : a > b ? 1 : 0);
  for (const g of groups.values()) g.components.sort((a, b) => order(a.name, b.name));
  return [...groups.values()].sort((a, b) =>
    order(a.components[0]?.name ?? '', b.components[0]?.name ?? ''),
  );
}

/** @returns {import('astro').AstroIntegration} */
export default function thirdPartyNotices() {
  /** @type {Set<string>} */
  const dirs = new Set();
  // Tailwind's base styles are part of the CSS, which its plugin inlines before the bundler sees it.
  dirs.add(packageDir(ROOT, 'tailwindcss'));
  const collect = (/** @type {boolean} */ worker) => ({
    name: `codedatatools:notices${worker ? '-worker' : ''}`,
    /** @this {any} @param {unknown} _ @param {Record<string, any>} bundle */
    generateBundle(_, bundle) {
      if (!worker && this.environment?.name !== 'client') return;
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const [id, m] of Object.entries(chunk.modules)) {
          const dir = m.renderedLength > 0 ? modulePackageDir(id) : null;
          if (dir) dirs.add(dir);
        }
      }
    },
  });
  return {
    name: 'codedatatools:third-party-notices',
    hooks: {
      'astro:config:setup': ({ command, updateConfig }) => {
        if (command !== 'build') return;
        updateConfig({
          vite: { plugins: [collect(false)], worker: { plugins: () => [collect(true)] } },
        });
      },
      'astro:build:done': ({ logger }) => {
        const next = JSON.stringify(buildNotices(dirs), null, 2) + '\n';
        if (process.env.UPDATE_NOTICES === '1') {
          writeFileSync(FILE, next);
          logger.info('src/notices/notices.json written; build again to publish it');
        } else if (next !== readFileSync(FILE, 'utf8').replaceAll('\r\n', '\n')) {
          throw new Error(
            'src/notices/notices.json does not match the software in this build. Run `pnpm notices:build`, review the change and commit it.',
          );
        }
      },
    },
  };
}
