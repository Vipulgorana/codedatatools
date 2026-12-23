// Renders the social sharing image (docs/DESIGN.md §3.8) with the pinned Playwright's Chromium.
//   node scripts/build-og-image.mjs [--theme light|dark] [--out <file>]
// Set CHROMIUM_PATH to use a browser that is already installed.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const WIDTH = 1200;
const HEIGHT = 630;

const option = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? fallback : process.argv[at + 1];
};
const theme = option('theme', 'dark');
const out = option('out', 'public/brand/social-card.png');

// Light and dark values of the --cdt-* tokens in src/styles/global.css.
const css = readFileSync('src/styles/global.css', 'utf8');
const token = (name) => {
  const pair = css.match(
    new RegExp(`--cdt-${name}:\\s*light-dark\\(\\s*(#\\w+)\\s*,\\s*(#\\w+)\\s*\\)`),
  );
  if (!pair) throw new Error(`Token --cdt-${name} not found in global.css`);
  return pair[theme === 'dark' ? 2 : 1];
};

const font = (file) =>
  `url(data:font/woff2;base64,${readFileSync(`public/fonts/${file}`).toString('base64')})`;
const logo = readFileSync(`public/brand/logo-symbol-${theme}.svg`, 'utf8');

// Both panels show the same data, so the picture is a real result and not a drawing of one.
const data = { id: 42, name: 'Ada', tags: ['code', 'data'], active: true };
const highlight = (json) =>
  json.replace(/("[^"]*")(:?)|\b(true|false|null|\d+)\b/g, (_, string, colon, literal) =>
    string
      ? `<i class="${colon ? 'key' : 'string'}">${string}</i>${colon}`
      : `<i class="${/\d/.test(literal) ? 'number' : 'atom'}">${literal}</i>`,
  );
const formatted = JSON.stringify(data, null, 2).split('\n');

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: ${font('inter-latin-wght.woff2')}; font-weight: 100 900 }
@font-face { font-family: Mono; src: ${font('jetbrains-mono-latin-wght.woff2')}; font-weight: 100 800 }
* { box-sizing: border-box; margin: 0 }
body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; position: relative;
  background: ${token('surface')}; color: ${token('on-surface')}; font-family: Inter }
.brand { position: absolute; left: 64px; top: 64px; display: flex; align-items: center; gap: 20px;
  font-size: 44px; font-weight: 600; letter-spacing: -0.02em }
.brand svg { width: 64px; height: 64px }
h1 { position: absolute; left: 64px; top: 226px; width: 520px;
  font-size: 68px; line-height: 76px; font-weight: 600; letter-spacing: -0.03em }
.url { position: absolute; left: 64px; bottom: 60px; font-size: 28px; line-height: 36px;
  color: ${token('on-surface-secondary')} }
.editor { position: absolute; left: 640px; top: 64px; width: 640px; height: 630px;
  border: 2px solid ${token('border-strong')}; border-radius: 16px; overflow: hidden;
  background: ${token('editor')}; font: 400 30px/46px Mono;
  white-space: pre; color: ${token('hl-punct')} }
.input { padding: 22px 32px; background: ${token('surface-secondary')};
  border-bottom: 2px solid ${token('border-strong')} }
.output { padding: 24px 0 }
.output div { display: flex }
.output b { width: 72px; padding-right: 24px; text-align: right; font-weight: 400;
  color: ${token('on-surface-muted')} }
i { font-style: normal }
.key { color: ${token('hl-property')} }
.string { color: ${token('hl-string')} }
.number { color: ${token('hl-number')} }
.atom { color: ${token('hl-atom')} }
</style>
<div class="brand">${logo}CodeDataTools</div>
<h1>Free online tools for code, text and data</h1>
<div class="url">codedatatools.com</div>
<div class="editor"><div class="input">${highlight(JSON.stringify(data))}</div><div class="output">${formatted
  .map((line, i) => `<div><b>${i + 1}</b><span>${highlight(line)}</span></div>`)
  .join('')}</div></div>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out });
await browser.close();
console.log(`${out} (${WIDTH}×${HEIGHT}, ${theme})`);
