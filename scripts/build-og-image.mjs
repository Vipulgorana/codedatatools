// Renders the social sharing images (docs/DESIGN.md §3.8) with the pinned Playwright's Chromium.
//   node scripts/build-og-image.mjs [--theme light|dark] [--out <file>]     the site-wide card
//   node scripts/build-og-image.mjs --categories <site URL> [--only <id>]   one card per category
// The category cards show real tool results, so they need the built site: `pnpm build && pnpm preview`.
// Set CHROMIUM_PATH to use a browser that is already installed.
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { categories } from '../src/registry/categories.ts';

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

const fonts = `@font-face { font-family: Inter; src: ${font('inter-latin-wght.woff2')}; font-weight: 100 900 }
@font-face { font-family: Mono; src: ${font('jetbrains-mono-latin-wght.woff2')}; font-weight: 100 800 }`;

const siteCard = `<!doctype html><meta charset="utf-8"><style>
${fonts}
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

// One real result per category. `sample` fills the tool with its own example and `run` starts it;
// `input` replaces the example. `narrow` uses the phone layout, for results that are too wide to read
// here otherwise, and `parent` widens the picture from the labelled element to the panel around it.
const base64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = (header, payload) =>
  `${base64url(header)}.${base64url(payload)}.${base64url('example')}`;
const CAPTURES = {
  'json-tools': {
    tool: 'json-formatter',
    input:
      '{"order":1042,"customer":{"name":"Ada","city":"London"},"items":["keyboard","mouse"],"paid":true}',
    run: 'Format JSON',
    result: 'Formatted output',
  },
  'xml-tools': { tool: 'xml-formatter', run: 'Format XML', result: 'Formatted output' },
  'sql-tools': {
    tool: 'sql-formatter',
    input:
      "select c.name, count(*) as total from customers c left join orders o on o.customer_id = c.id where c.country in ('IN', 'SE') and o.status <> 'void' group by c.name order by 2 desc limit 10;",
    run: 'Format SQL',
    result: 'Formatted SQL',
  },
  'encoding-tools': {
    tool: 'jwt-decoder',
    input: jwt({ alg: 'HS256', typ: 'JWT' }, { sub: 'user-42', name: 'Ada', role: 'editor' }),
    run: 'Decode JWT',
    result: 'Decoded Token',
  },
  'html-tools': {
    tool: 'html-formatter',
    input:
      '<main><h1>Orders</h1><ul class="list"><li>Keyboard</li><li>Mouse</li></ul><p>Total: <b>2</b></p></main>',
    run: 'Format HTML',
    result: 'Formatted HTML',
  },
  'css-tools': { tool: 'css-formatter', run: 'Format CSS', result: 'Formatted CSS' },
  'generator-tools': {
    tool: 'uuid-generator',
    result: 'Generated UUIDs',
    narrow: true,
    parent: true,
  },
  'text-tools': {
    tool: 'case-converter',
    input:
      'user_profile_url\nHTTP server config\nOrder-Total\nMAX_RETRY_COUNT\nlast login date\nIsActive',
    run: 'Convert Case',
    result: 'Converted text',
  },
  'yaml-tools': { tool: 'yaml-formatter', run: 'Format YAML', result: 'Formatted YAML' },
  'developer-tools': {
    tool: 'regex-tester',
    run: 'Test Regex',
    result: 'Matches and capture groups',
    narrow: true,
    parent: true,
  },
};

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Light catching the edges of three curved sheets behind the tool.
const backdrop = [0, 1, 2]
  .map((i) => {
    const x = 800 + i * 150;
    const edge = `M${x} -10 Q${x - 70} ${330 + i * 40} ${x - 400} 640`;
    return `<path d="${edge} H1210 V-10 Z" fill="#05fcc0" fill-opacity=".035"/><path d="${edge}" fill="none" stroke="url(#edge)" stroke-width="2"/>`;
  })
  .join('');

const categoryCard = (category, shot) => `<!doctype html><meta charset="utf-8"><style>
${fonts}
* { box-sizing: border-box; margin: 0 }
body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; position: relative;
  background: radial-gradient(620px 460px at 1010px 150px, #05fcc02e, transparent), ${token('surface')};
  color: ${token('on-surface')}; font-family: Inter }
.backdrop { position: absolute; inset: 0 }
.brand { position: absolute; left: 64px; top: 60px; display: flex; align-items: center; gap: 16px;
  font-size: 34px; font-weight: 600; letter-spacing: -0.02em }
.brand svg { width: 50px; height: 50px }
.text { position: absolute; left: 64px; top: 120px; height: 410px; width: 510px;
  display: flex; flex-direction: column; justify-content: center }
h1 { font-size: 84px; line-height: 88px; font-weight: 650; letter-spacing: -0.04em; margin-left: -3px }
p { margin-top: 20px; font-size: 29px; line-height: 40px; text-wrap: balance;
  color: ${token('on-surface-secondary')} }
.url { position: absolute; left: 64px; bottom: 56px; font-size: 26px; font-weight: 500 }
.tool { position: absolute; left: 610px; top: 92px; width: 640px; height: 600px; overflow: hidden;
  border: 2px solid ${token('border-strong')}; border-radius: 18px; background: ${token('editor')};
  box-shadow: 0 30px 80px #000c, 0 0 0 8px #ffffff0d }
.tool img { display: block; width: ${shot.width}px }
</style>
<svg class="backdrop" viewBox="0 0 ${WIDTH} ${HEIGHT}"><linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#05fcc0"/><stop offset="1" stop-color="#05fcc0" stop-opacity=".12"/></linearGradient>${backdrop}</svg>
<div class="brand">${logo}CodeDataTools</div>
<div class="text"><h1>${escapeHtml(category.name)}</h1><p>${escapeHtml(category.shortDescription)}</p></div>
<div class="url">codedatatools.com</div>
<div class="tool"><img src="data:image/png;base64,${shot.png.toString('base64')}"></div>`;

async function capture(browser, site, { tool, input, run, result, narrow, parent }) {
  const page = await browser.newPage({
    viewport: { width: narrow ? 430 : 1440, height: 1000 },
    deviceScaleFactor: 3,
    colorScheme: 'dark',
  });
  await page.goto(`${site}/${tool}`, { waitUntil: 'networkidle' });
  if (input) {
    await page.locator('.cm-content').first().click();
    await page.keyboard.insertText(input);
  } else if (run) {
    await page.getByRole('button', { name: /^sample/i }).click();
  }
  if (run) await page.getByRole('button', { name: run }).click();
  let panel = page.getByLabel(result, { exact: true }).first();
  if (parent) panel = panel.locator('..');
  await panel.waitFor();
  // Let the result, the button's pressed state and the editor's cursor settle.
  await page.waitForTimeout(1000);
  await page.mouse.move(0, 0);
  const { width } = await panel.boundingBox();
  const png = await panel.screenshot({ animations: 'disabled' });
  await page.close();
  return { png, width: Math.round(width * (narrow ? 1.48 : 2)) };
}

async function draw(browser, html, file) {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
  await page.close();
  console.log(`${file} (${WIDTH}×${HEIGHT}, ${theme})`);
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const site = option('categories');
if (site) {
  const only = option('only');
  mkdirSync('public/brand/social', { recursive: true });
  for (const category of categories.filter((c) => !only || c.id === only)) {
    const shot = await capture(browser, site, CAPTURES[category.id]);
    await draw(browser, categoryCard(category, shot), `public/brand/social/${category.id}.png`);
  }
} else {
  await draw(browser, siteCard, out);
}
await browser.close();
