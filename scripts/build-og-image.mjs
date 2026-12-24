// Renders the social sharing images (docs/DESIGN.md §3.8) with the pinned Playwright's Chromium.
//   node scripts/build-og-image.mjs [--theme light|dark] [--out <file>]     the site-wide card
//   node scripts/build-og-image.mjs --categories <site URL> [--only <id>]   one card per category
//   node scripts/build-og-image.mjs --guides <site URL> [--only <slug>]     one card per guide
// The category and guide cards show real tool results, so they need the built site: `pnpm build && pnpm preview`.
// Set CHROMIUM_PATH to use a browser that is already installed.
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import * as brand from '../src/brand/logo-paths.ts';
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
const logoFill = theme === 'dark' ? '#FFFFFF' : '#111827';
const logo = (height) =>
  `<svg viewBox="${brand.LOGO_VIEWBOX}" height="${height}"><path fill="${logoFill}" d="${brand.LOGO_TILE_PATHS.join('')}"/><path fill="#05FCC0" d="${brand.LOGO_CENTER_PATH}"/></svg>` +
  `<svg viewBox="${brand.WORDMARK_VIEWBOX}" height="${(height * 16) / 32}"><path fill="${logoFill}" fill-rule="evenodd" d="${brand.WORDMARK_PATH}"/></svg>`;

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
.brand { position: absolute; left: 64px; top: 64px; display: flex; align-items: center; gap: 18px }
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
<div class="brand">${logo(76)}</div>
<h1>Free online tools for code, text and data</h1>
<div class="url">codedatatools.com</div>
<div class="editor"><div class="input">${highlight(JSON.stringify(data))}</div><div class="output">${formatted
  .map((line, i) => `<div><b>${i + 1}</b><span>${highlight(line)}</span></div>`)
  .join('')}</div></div>`;

// One real result per category. `sample` fills the tool with its own example and `run` starts it;
// `input` replaces the example. `narrow` uses the phone layout (or a given width), for results that are too wide to read
// here otherwise, and `parent` widens the picture from the labelled element to the panel around it.
// Form tools have no labelled result: `field` names their input and `list` takes the list of results.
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
  'image-tools': {
    tool: 'image-color-picker',
    sample: true,
    result: 'Image Color Picker workspace',
    narrow: true,
  },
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

// The same for each guide, with input that shows what the guide is about.
const GUIDE_CAPTURES = {
  'base64-is-not-encryption': {
    tool: 'base64-decoder',
    input: Buffer.from(
      'DB_HOST=db.internal\nDB_USER=reports\nDB_PASSWORD=Winter-2026\nAPI_KEY=example-key-42\n',
    ).toString('base64'),
    run: 'Decode Base64',
    result: 'Decoded output',
  },
  'css-color-formats': {
    tool: 'color-converter',
    field: '#2563eb',
    list: true,
    narrow: 520,
  },
  'css-minify-gzip': {
    tool: 'css-minifier',
    input:
      '/* Card grid */\n.card {\n  padding: 16px 24px;\n  color: #1e293b;\n}\n\n.card:hover {\n  color: #0f766e;\n}',
    run: 'Minify CSS',
    result: 'Minified CSS',
    narrow: true,
  },
  'escape-html': {
    tool: 'html-entity-encoder',
    input: '<img src=x\n  onerror="alert(1)">\n<b>Tom & Jerry</b>',
    run: 'Encode Entities',
    result: 'Encoded HTML entities',
  },
  'fix-invalid-json': {
    tool: 'json-validator',
    input: '{\n  "name": "Ada",\n  "roles": ["admin", "editor",],\n}',
    run: 'Validate JSON',
    result: 'Input JSON',
  },
  'fix-xml-errors': {
    tool: 'xml-validator',
    input:
      '<order id="1042">\n  <company>Tom & Jerry</company>\n  <item>Keyboard</item>\n  <total>49.90</total>\n</order>',
    run: 'Validate XML',
    result: 'Input XML',
  },
  'image-formats': {
    tool: 'image-converter',
    sample: true,
    result: 'Image Converter workspace',
    narrow: true,
  },
  'json-minification': {
    tool: 'json-minifier',
    input:
      '{\n  "id": 7203685477580712345,\n  "price": 12.50,\n  "tags": ["new", "sale"],\n  "stock": { "berlin": 4, "pune": 11 },\n  "active": true\n}',
    run: 'Minify JSON',
    result: 'Minified output',
  },
  'json-vs-yaml': {
    tool: 'json-to-yaml',
    input: '{"service":"billing","version":"1.10","replicas":2,"ports":[8080,9090],"debug":false}',
    run: 'Convert to YAML',
    result: 'YAML output',
  },
  'jwt-base64url': {
    tool: 'jwt-decoder',
    input: jwt({ alg: 'HS256', typ: 'JWT' }, { name: 'Zoë', role: 'editor' }),
    run: 'Decode JWT',
    result: 'Decoded Token',
  },
  'large-numbers-in-json': {
    tool: 'json-formatter',
    input:
      '{"id":7203685477580712345,"max_safe":9007199254740991,"id_str":"7203685477580712345","price":12.50}',
    run: 'Format JSON',
    result: 'Formatted output',
  },
  'open-json-file': {
    tool: 'json-viewer',
    input:
      '{"order":1042,"customer":{"name":"Ada","city":"London"},"items":["keyboard","mouse"],"paid":true}',
    run: 'View JSON Tree',
    result: 'JSON structure tree',
    narrow: true,
    parent: true,
  },
  'password-length': {
    tool: 'password-generator',
    result: 'Generated passwords',
    narrow: true,
    parent: true,
  },
  'read-cron-expressions': {
    tool: 'cron-expression-parser',
    field: '30 6 * * 1',
    run: 'Explain Cron',
    list: true,
    narrow: 520,
  },
  'sql-quotes': {
    tool: 'sql-formatter',
    input:
      "select id, name from customers where name = 'O''Brien' and city = 'London' order by name;",
    run: 'Format SQL',
    result: 'Formatted SQL',
  },
  'unix-timestamps': {
    tool: 'unix-timestamp-converter',
    field: '2147483647',
    run: 'Convert Timestamp',
    list: true,
    narrow: 520,
  },
  'url-encoding': {
    tool: 'url-encoder',
    input: 'fish & chips, 50% off + café',
    run: 'Encode URL',
    result: 'Percent-encoded output',
    narrow: true,
  },
  'uuid-v4-vs-v7': {
    tool: 'uuid-generator',
    result: 'Generated UUIDs',
    narrow: true,
    parent: true,
  },
  'verify-file-checksum': {
    tool: 'hash-generator',
    input: 'abc',
    run: 'Generate Hash',
    result: 'Hash',
    narrow: true,
  },
};

/** Titles come from the guides, so a card cannot say something else than its page. */
const guides = readdirSync('src/content/guides')
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const source = readFileSync(`src/content/guides/${file}`, 'utf8');
    const title = source.match(/^title: (['"]?)(.+)\1$/m)?.[2];
    if (!title) throw new Error(`No title in ${file}`);
    return { id: file.slice(0, -'.md'.length), title };
  });

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Light catching the edges of three curved sheets behind the tool.
const backdrop = [0, 1, 2]
  .map((i) => {
    const x = 800 + i * 150;
    const edge = `M${x} -10 Q${x - 70} ${330 + i * 40} ${x - 400} 640`;
    return `<path d="${edge} H1210 V-10 Z" fill="#05fcc0" fill-opacity=".035"/><path d="${edge}" fill="none" stroke="url(#edge)" stroke-width="2"/>`;
  })
  .join('');

const toolCard = (text, shot) => `<!doctype html><meta charset="utf-8"><style>
${fonts}
* { box-sizing: border-box; margin: 0 }
body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; position: relative;
  background: radial-gradient(620px 460px at 1010px 150px, #05fcc02e, transparent), ${token('surface')};
  color: ${token('on-surface')}; font-family: Inter }
.backdrop { position: absolute; inset: 0 }
.brand { position: absolute; left: 64px; top: 60px; display: flex; align-items: center; gap: 16px }
.text { position: absolute; left: 64px; top: 120px; height: 410px; width: 510px;
  display: flex; flex-direction: column; justify-content: center }
h1 { font-size: 84px; line-height: 88px; font-weight: 650; letter-spacing: -0.04em; margin-left: -3px }
h1.guide { font-size: 58px; line-height: 64px; letter-spacing: -0.035em; text-wrap: balance }
.label { margin: 0 0 16px; font-size: 26px; line-height: 32px; font-weight: 600; color: #05fcc0 }
p { margin-top: 20px; font-size: 29px; line-height: 40px; text-wrap: balance;
  color: ${token('on-surface-secondary')} }
.url { position: absolute; left: 64px; bottom: 56px; font-size: 26px; font-weight: 500 }
.tool { position: absolute; left: 610px; top: 92px; width: 640px; height: 600px; overflow: hidden;
  border: 2px solid ${token('border-strong')}; border-radius: 18px; background: ${token('editor')};
  box-shadow: 0 30px 80px #000c, 0 0 0 8px #ffffff0d }
.tool img { display: block; width: ${shot.width}px }
</style>
<svg class="backdrop" viewBox="0 0 ${WIDTH} ${HEIGHT}"><linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#05fcc0"/><stop offset="1" stop-color="#05fcc0" stop-opacity=".12"/></linearGradient>${backdrop}</svg>
<div class="brand">${logo(60)}</div>
<div class="text">${text}</div>
<div class="url">codedatatools.com</div>
<div class="tool"><img src="data:image/png;base64,${shot.png.toString('base64')}"></div>`;

const categoryText = (category) =>
  `<h1>${escapeHtml(category.name)}</h1><p>${escapeHtml(category.shortDescription)}</p>`;
const guideText = (guide) =>
  `<p class="label">Guide</p><h1 class="guide">${escapeHtml(guide.title.replaceAll('-', '\u2011'))}</h1>`;

async function capture(browser, site, spec) {
  const { tool, input, field, run, result, list, narrow, parent } = spec;
  const page = await browser.newPage({
    viewport: { width: narrow === true ? 430 : (narrow ?? 1440), height: 1000 },
    deviceScaleFactor: 3,
  });
  // The site is light unless the visitor has switched to dark (ADR-064).
  await page.addInitScript(() => localStorage.setItem('cdt:theme', 'dark'));
  await page.goto(`${site}/${tool}`, { waitUntil: 'networkidle' });
  if (field) {
    await page.locator('#fc-expression, #fc-value, #fc-color').fill(field);
  } else if (input) {
    await page.locator('.cm-content').first().click();
    await page.keyboard.insertText(input);
  } else if (run || spec.sample) {
    await page.getByRole('button', { name: /^sample/i }).click();
  }
  if (run) await page.getByRole('button', { name: run }).click();
  let panel = list
    ? page.locator('[data-workspace] dl').first()
    : page.getByLabel(result, { exact: true }).first();
  if (parent || list) panel = panel.locator('..');
  await panel.waitFor();
  // Let the result, the button's pressed state and the editor's cursor settle.
  await page.waitForTimeout(1000);
  await page.mouse.move(0, 0);
  const { width } = await panel.boundingBox();
  const png = await panel.screenshot({ animations: 'disabled' });
  await page.close();
  return { png, width: Math.round(narrow ? 590 : width * 2) };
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
const only = option('only');
async function drawAll(site, items, captures, text, folder) {
  mkdirSync(folder, { recursive: true });
  for (const item of items.filter(({ id }) => !only || id === only)) {
    if (!captures[item.id]) throw new Error(`No capture for ${item.id}`);
    const shot = await capture(browser, site, captures[item.id]);
    await draw(browser, toolCard(text(item), shot), `${folder}/${item.id}.png`);
  }
}
const social = 'public/brand/social';
if (option('categories')) {
  await drawAll(option('categories'), categories, CAPTURES, categoryText, social);
} else if (option('guides')) {
  await drawAll(option('guides'), guides, GUIDE_CAPTURES, guideText, `${social}/guides`);
} else {
  await draw(browser, siteCard, out);
}
await browser.close();
