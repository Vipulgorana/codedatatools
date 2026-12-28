// Builds the browser extension (extension/, ADR-100) into dist-extension/<target>/ and a zip next to it.
// Needs a site build first, because the popup carries dist/search-index.json.
//   node scripts/build-extension.mjs test   → works with the preview site, for trying it out
//   node scripts/build-extension.mjs live   → the same with codedatatools.com, before a store has it
//   node scripts/build-extension.mjs store  → works with codedatatools.com, for the Chrome and Edge stores
//   node scripts/build-extension.mjs e2e    → works with localhost, for tests/e2e-extension
// The files stay separate modules: extension pages load them from disk, so a bundler gains nothing.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import ts from 'typescript';

const SITES = {
  test: 'https://codedatatools-preview.marketanalysis.workers.dev',
  live: 'https://codedatatools.com',
  store: 'https://codedatatools.com',
  e2e: 'http://localhost:8801',
};
// Gives the test and live builds the same ID on every computer (EXTENSION_IDS in src/client/extension.ts). It is
// a public key; its private half was thrown away. The stores assign their own ID, so it stays out there.
const TEST_KEY =
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyo0xlqPWOTZSAFECKu4TUY/hoPAJKwLTWJNBVapVs2crgl2SjDHTzAPt3cxIMJ/rIBfwSM8zg2cjt1gKUyZwalzR51DPjnRGZIoyhEePlu7OgZ+nOye1CiLjTKlT0XtqT4RSwU9ojaT/rKrHbTtAYYHqAGrkP0ju4qD+7RRcjjDVLKp15Wq7xkJj8V5xT2LwDgiMKKNlihcu0JRX05D+MXdjt+6koVcFZtSa55sxqQdxWJ9kgs7eg11Qxi+w0ps9qtXcPraVRDcIZqXPJ+7CH/IbfM6GI+XLSgbFxGd+MvobhbrkHnWNIpvcL1ciKIrsvoeXPWaWyZv7VSccRry1SQIDAQAB';

const target = process.argv[2];
const site = SITES[target];
if (!site)
  throw new Error(`Usage: node scripts/build-extension.mjs <${Object.keys(SITES).join('|')}>`);
const index = process.env.SEARCH_INDEX ?? 'dist/search-index.json';
if (!existsSync(index)) throw new Error(`${index} is missing. Run pnpm build first.`);

const out = join('dist-extension', target);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const manifest = {
  manifest_version: 3,
  name:
    target === 'store'
      ? 'Code Data Tools: JSON, JWT and Developer Tools'
      : `Code Data Tools (${target} build)`,
  short_name: 'Code Data Tools',
  version: JSON.parse(readFileSync('extension/version.json', 'utf8')).version,
  description:
    'Right-click selected text to decode a JWT or format JSON, and search all tools of codedatatools.com.',
  homepage_url: site,
  icons: { 16: 'icons/16.png', 32: 'icons/32.png', 48: 'icons/48.png', 128: 'icons/128.png' },
  action: { default_popup: 'popup.html', default_title: 'Search Code Data Tools' },
  options_ui: { page: 'options.html', open_in_tab: true },
  background: { service_worker: 'js/extension/src/background.js', type: 'module' },
  permissions: ['contextMenus', 'activeTab', 'scripting', 'storage'],
  externally_connectable: { matches: [`${site.replace(/:\d+$/, '')}/*`] },
  commands: { _execute_action: { suggested_key: { default: 'Alt+Shift+K' } } },
  minimum_chrome_version: '123', // light-dark() in the colours
  ...(target === 'store' ? {} : { key: TEST_KEY }),
  // A test cannot open the real right-click menu, which is what grants activeTab.
  ...(target === 'e2e' ? { host_permissions: ['http://localhost/*'] } : {}),
};
writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

/** Compiles one file and everything it imports. Only relative imports exist here. */
const done = new Set();
function compile(file) {
  if (done.has(file)) return;
  done.add(file);
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  const code = outputText.replace(/(from |^import )'([^']+)'/gm, (_, keyword, specifier) => {
    if (!specifier.startsWith('.')) throw new Error(`${file} imports the package ${specifier}.`);
    compile(normalize(join(dirname(file), `${specifier}.ts`)));
    return `${keyword}'${specifier}.js'`;
  });
  const to = join(out, 'js', relative('.', file).replace(/\.ts$/, '.js'));
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, code);
}
for (const entry of ['background', 'popup', 'options']) compile(`extension/src/${entry}.ts`);

// Pages, with the site's colours (AGENTS R5) and fonts.
cpSync('extension/static', out, { recursive: true });
cpSync('extension/icons', join(out, 'icons'), { recursive: true });
cpSync('public/fonts', join(out, 'fonts'), { recursive: true });
cpSync('src/icons/LICENSE-material-symbols.txt', join(out, 'LICENSE-material-symbols.txt'));
cpSync(index, join(out, 'search-index.json'));
const css = readFileSync('src/styles/global.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const colours = css.slice(css.indexOf('--cdt-primary:'), css.indexOf('--cdt-focus-ring:'));
if (!colours.includes('--cdt-logo-center')) throw new Error('The colours in global.css moved.');
writeFileSync(
  join(out, 'extension.css'),
  `:root {\n  ${colours.trim()}\n}\n${readFileSync('extension/static/extension.css', 'utf8')}`,
);

if (target !== 'e2e') {
  const zip = `../codedatatools-extension-${target}.zip`;
  rmSync(join(out, zip), { force: true });
  const result = spawnSync('zip', ['-qrX', zip, '.'], { cwd: out, stdio: 'inherit' });
  if (result.status !== 0) throw new Error('Packing needs the zip command.');
}
console.log(`${out}: ${done.size} modules, version ${manifest.version}, for ${site}`);
