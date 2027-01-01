// Renders the social sharing images (docs/DESIGN.md §3.8) with the pinned Playwright's Chromium.
//   node scripts/build-og-image.mjs --site <site URL>                       the site-wide card
//   node scripts/build-og-image.mjs --categories <site URL> [--only <id>]   one card per category
//   node scripts/build-og-image.mjs --guides <site URL> [--only <slug>]     one card per guide
// All cards show real tool results, so they need the built site: `pnpm build && pnpm preview`.
// Add `--theme dark` for the dark tokens.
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
const theme = option('theme', 'light');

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
const logoFill = token('logo-tile');
const logo = (height) =>
  `<svg viewBox="${brand.LOGO_VIEWBOX}" height="${height}"><path fill="${logoFill}" d="${brand.LOGO_TILE_PATHS.join('')}"/><path fill="#05FCC0" d="${brand.LOGO_CENTER_PATH}"/></svg>` +
  `<svg viewBox="${brand.WORDMARK_VIEWBOX}" height="${(height * 16) / 32}"><path fill="${logoFill}" fill-rule="evenodd" d="${brand.WORDMARK_PATH}"/></svg>`;

const fonts = `@font-face { font-family: Inter; src: ${font('inter-latin-wght.woff2')}; font-weight: 100 900 }
@font-face { font-family: Mono; src: ${font('jetbrains-mono-latin-wght.woff2')}; font-weight: 100 800 }`;

// Every card has the same frame: page background, logo, domain, and a screenshot that runs off the edge.
const frame = (shot, width, rules, content) => `<!doctype html><meta charset="utf-8"><style>
${fonts}
* { box-sizing: border-box; margin: 0 }
body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; position: relative;
  background: ${token('surface-muted')}; color: ${token('on-surface')}; font-family: Inter }
.brand { position: absolute; left: 56px; top: 44px; display: flex; align-items: center; gap: 14px }
.url { position: absolute; font-size: 25px; color: ${token('on-surface-secondary')} }
.tool { position: absolute; overflow: hidden; height: 640px; border: 2px solid ${token('border-strong')};
  border-radius: 14px; background: ${token('editor')} }
.tool img { display: block; width: ${width}px }
${rules}
</style>
<div class="brand">${logo(56)}</div>
${content}
<div class="url">codedatatools.com</div>
<div class="tool"><img src="data:image/png;base64,${shot.png.toString('base64')}"></div>`;

const siteCard = (shot) =>
  frame(
    shot,
    1480,
    `h1 { position: absolute; left: 56px; top: 126px; font-size: 46px; line-height: 56px; font-weight: 600; letter-spacing: -0.02em }
.url { right: 56px; top: 56px }
.tool { left: 56px; top: 212px; width: 1480px }`,
    '<h1>Free online tools for code, text and data</h1>',
  );
const SITE_CAPTURE = {
  tool: 'json-formatter',
  input:
    '{"order":1042,"customer":{"name":"Ada","city":"London"},"items":["keyboard","mouse"],"paid":true}',
  run: 'Format JSON',
  workspace: true,
};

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
    result: 'Formatted JSON',
  },
  'csv-tools': {
    tool: 'csv-to-excel',
    run: 'Convert to Excel',
    result: 'Excel file',
  },
  'chart-tools': {
    tool: 'bar-graph-maker',
    input:
      'Month,Online,Shop\nJan,1200,2400\nFeb,1850,2100\nMar,2400,1950\nApr,2900,2300\nMay,3650,2250',
    run: 'Draw chart',
    result: 'Chart',
    narrow: 600,
  },
  'xml-tools': { tool: 'xml-formatter', run: 'Format XML', result: 'Formatted XML' },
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
    result: 'Decoded token',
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
  'pdf-tools': {
    tool: 'organize-pdf',
    sample: true,
    result: 'Organize PDF workspace',
  },
  'video-tools': {
    tool: 'compress-video',
    files: ['tests/fixtures/coffee-pan.webm'],
    selector: '[data-workspace]:has(video)',
    narrow: 460,
  },
  'generator-tools': {
    tool: 'uuid-generator',
    result: 'UUIDs',
    narrow: true,
    parent: true,
  },
  'text-tools': {
    tool: 'case-converter',
    input:
      'user_profile_url\nHTTP server config\nOrder-Total\nMAX_RETRY_COUNT\nlast login date\nIsActive',
    run: 'Convert case',
    result: 'Converted text',
  },
  'yaml-tools': { tool: 'yaml-formatter', run: 'Format YAML', result: 'Formatted YAML' },
  'developer-tools': {
    tool: 'regex-tester',
    run: 'Test regex',
    result: 'Matches and capture groups',
    narrow: true,
    parent: true,
  },
};

// The same for each guide, with input that shows what the guide is about.
const GUIDE_CAPTURES = {
  'compress-video-for-email': {
    tool: 'compress-video',
    files: ['tests/fixtures/coffee-pan.webm'],
    selector: '[data-workspace]:has(video)',
    narrow: 460,
  },
  'csv-too-large-for-excel': {
    tool: 'csv-splitter',
    sample: true,
    selector: '[data-workspace]',
    narrow: 460,
  },
  'gif-file-size': {
    tool: 'gif-compressor',
    files: ['tests/fixtures/coffee-pan.gif'],
    selector: '[data-workspace]:has([data-change])',
    narrow: 460,
  },
  'white-background-logo': {
    tool: 'make-background-transparent',
    sample: true,
    selector: '[data-workspace]',
    narrow: 460,
  },
  'zip-not-smaller': {
    tool: 'zip-maker',
    files: ['public/examples/compress-original.webp', 'tests/fixtures/tone.wav'],
    selector: '[data-workspace]',
    narrow: 460,
  },
  'a4-size-in-pixels': {
    tool: 'images-to-pdf',
    sample: true,
    result: 'Images to PDF workspace',
    narrow: true,
  },
  'base64-is-not-encryption': {
    tool: 'base64-decoder',
    input: Buffer.from(
      'DB_HOST=db.internal\nDB_USER=reports\nDB_PASSWORD=Winter-2026\nAPI_KEY=example-key-42\n',
    ).toString('base64'),
    run: 'Decode Base64',
    result: 'Decoded text',
  },
  'character-count': {
    tool: 'word-counter',
    input: 'Naïve café 👍👨‍👩‍👧',
    run: 'Count Words',
    selector: '[data-panel=output]',
    narrow: 520,
  },
  'chmod-644-755': {
    tool: 'chmod-calculator',
    selector: '[data-workspace] fieldset >> nth=0 >> xpath=../..',
    narrow: 520,
  },
  'cidr-subnet-sizes': {
    tool: 'subnet-calculator',
    field: '10.0.2.0/22',
    list: true,
    narrow: 520,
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
  'csv-excel-leading-zeros': {
    tool: 'csv-to-json',
    input: 'zip,order_id,sku\n01234,7203685477580712345,3E10\n00501,7203685477580712346,A-17\n',
    run: 'Convert to JSON',
    result: 'JSON',
  },
  'curl-mistakes': {
    tool: 'curl-converter',
    input: 'curl https://api.example.com/orders \\\n  --json \'{"sku": "A-204", "quantity": 3}\'',
    run: /^Convert$/,
    selector: '[data-panel=output]',
    narrow: true,
  },
  'date-off-by-one-day': {
    tool: 'unix-timestamp-converter',
    field: '2026-03-05',
    run: 'Convert Timestamp',
    list: true,
    narrow: 520,
  },
  'escape-html': {
    tool: 'html-entity-encoder',
    input: '<img src=x\n  onerror="alert(1)">\n<b>Tom & Jerry</b>',
    run: 'Encode entities',
    result: 'Encoded text',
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
  'garbled-characters': {
    tool: 'hex-to-text',
    input: '43 61 66 C3 A9 20 E2 80 93 20 69 74 E2 80 99 73 20 35 20 E2 82 AC',
    run: 'Convert',
    result: 'Result',
    narrow: true,
  },
  'html-whitespace': {
    tool: 'html-formatter',
    input:
      '<ul><li><a href="/">Home</a><a href="/docs">Docs</a></li><li><b>Tea</b>, coffee</li></ul><pre>  as\n    written</pre>',
    run: 'Format HTML',
    result: 'Formatted HTML',
    narrow: true,
  },
  'image-formats': {
    tool: 'image-converter',
    sample: true,
    result: 'Image Converter workspace',
    narrow: true,
  },
  'inline-images-base64': {
    tool: 'image-to-base64',
    sample: true,
    run: 'Convert to Base64',
    result: 'Base64',
    narrow: true,
  },
  'invisible-characters': {
    tool: 'remove-duplicate-lines',
    // The third line ends with a zero-width space.
    input: 'ada@example.com\ngrace@example.com\nada@example.com\u200b\nlinus@example.com\n',
    run: 'Clean up lines',
    result: 'Result',
    narrow: true,
  },
  'json-lines': {
    tool: 'json-viewer',
    input:
      '{"id":1,"event":"view","user":"ada"}\n{"id":2,"event":"buy","user":"grace"}\n{"id":3,"event":"view","user":"linus"}\n',
    run: 'View JSON Tree',
    result: 'JSON structure tree',
    narrow: true,
    parent: true,
  },
  'json-minification': {
    tool: 'json-minifier',
    input:
      '{\n  "id": 7203685477580712345,\n  "price": 12.50,\n  "tags": ["new", "sale"],\n  "stock": { "berlin": 4, "pune": 11 },\n  "active": true\n}',
    run: 'Minify JSON',
    result: 'Minified JSON',
  },
  'json-vs-yaml': {
    tool: 'json-to-yaml',
    input: '{"service":"billing","version":"1.10","replicas":2,"ports":[8080,9090],"debug":false}',
    run: 'Convert to YAML',
    result: 'YAML',
  },
  'jsonpath-differences': {
    tool: 'jsonpath-tester',
    sample: true,
    run: 'Run',
    selector: '[data-panel=output]',
    narrow: true,
  },
  'jwt-base64url': {
    tool: 'jwt-decoder',
    input: jwt({ alg: 'HS256', typ: 'JWT' }, { name: 'Zoë', role: 'editor' }),
    run: 'Decode JWT',
    result: 'Decoded token',
  },
  'json-formatters-compared': {
    tool: 'json-formatter',
    input: '{"id":918376628608843776,"price":12.50,"big":1e400,"name":"a","name":"b"}',
    run: 'Format JSON',
    result: 'Formatted JSON',
  },
  'csv-to-excel-converters-compared': {
    tool: 'csv-to-excel',
    input: 'sku,ean_barcode,upc_barcode,zip,price\n00417,8901234567894,036000291452,01234,12.50',
    selector: '[data-workspace]',
    narrow: true,
  },
  'check-file-not-uploaded': {
    tool: 'image-compressor',
    files: ['public/examples/compress-original.webp'],
    selector: '[data-workspace]',
    narrow: 460,
  },
  'large-numbers-in-json': {
    tool: 'json-formatter',
    input:
      '{"id":7203685477580712345,"max_safe":9007199254740991,"id_str":"7203685477580712345","price":12.50}',
    run: 'Format JSON',
    result: 'Formatted JSON',
  },
  'line-endings-crlf-lf': {
    tool: 'hex-to-text',
    input: '23 21 2F 62 69 6E 2F 62 61 73 68 0D 0A 65 63 68 6F 20 68 69 0D 0A',
    run: 'Convert',
    result: 'Result',
    narrow: true,
  },
  'markdown-line-breaks': {
    tool: 'markdown-viewer',
    input:
      'Pack 4\\\nShelf 12\n\n| Day | Opening hours |\n| --- | --- |\n| Saturday | 9:00 to 12:00<br>14:00 to 18:00 |\n',
    result: 'Markdown Viewer workspace',
    narrow: true,
  },
  'md5-sha1-sha256': {
    tool: 'hash-generator',
    input: 'TEXTCOLLBYfGiJUETHQ4hAcKSMd5zYpgqf1YRDhkmxHkhPWptrkoyz28wnI9V0aHeAuaKnak',
    run: 'Generate Hash',
    result: 'Hash',
    narrow: true,
  },
  'naming-styles': {
    tool: 'case-converter',
    input: 'order_total\nuser_id\nparse_html_file\nAPI_BASE_URL\nmax-retry-count',
    run: 'Convert Case',
    result: 'Converted text',
    narrow: true,
  },
  'open-json-file': {
    tool: 'json-viewer',
    input:
      '{"order":1042,"customer":{"name":"Ada","city":"London"},"items":["keyboard","mouse"],"paid":true}',
    run: 'View JSON tree',
    result: 'JSON structure tree',
    narrow: true,
    parent: true,
  },
  'password-length': {
    tool: 'password-generator',
    result: 'Passwords',
    narrow: true,
    parent: true,
  },
  'print-pdf-booklet': {
    tool: 'pdf-pages-per-sheet',
    sample: true,
    selector: '[data-workspace]',
    narrow: 460,
  },
  'pdf-sideways': {
    tool: 'rotate-pdf',
    sample: true,
    selector: '[data-workspace]',
    narrow: 460,
  },
  'upload-size-limits': {
    tool: 'image-compressor',
    sample: true,
    selector: '[data-workspace]',
    narrow: 460,
  },
  'signature-on-pdf': {
    tool: 'sign-pdf',
    sample: true,
    selector: '[data-workspace]',
    narrow: 460,
  },
  'bcrypt-72-bytes': {
    tool: 'bcrypt-generator',
    selector: '[data-workspace]',
    narrow: 460,
  },
  'pdf-file-size': {
    tool: 'compress-pdf',
    sample: true,
    selector: '[data-workspace]:has(canvas[aria-label="Page 1 of the result"])',
    narrow: 460,
  },
  'pdf-password-security': {
    tool: 'protect-pdf',
    sample: true,
    selector: '[data-workspace]:has(canvas[aria-label="Page 1 of the result"])',
    narrow: 460,
  },
  'qr-code-logo-size': {
    tool: 'qr-code-generator',
    selector: '[data-qr-code]',
    narrow: true,
  },
  'read-cron-expressions': {
    tool: 'cron-expression-parser',
    field: '30 6 * * 1',
    run: 'Explain cron',
    list: true,
    narrow: 520,
  },
  'redact-pdf': {
    tool: 'pdf-to-text',
    sample: true,
    selector: 'pre[aria-label="Text of the PDF"]',
    narrow: 460,
  },
  'regex-different-languages': {
    tool: 'regex-tester',
    run: 'Test Regex',
    result: 'Matches and capture groups',
    narrow: true,
    parent: true,
  },
  'sql-quotes': {
    tool: 'sql-formatter',
    input:
      "select id, name from customers where name = 'O''Brien' and city = 'London' order by name;",
    run: 'Format SQL',
    result: 'Formatted SQL',
  },
  'svg-not-showing': {
    tool: 'svg-viewer',
    sample: true,
    result: 'SVG Viewer workspace',
    narrow: true,
  },
  'unix-timestamps': {
    tool: 'unix-timestamp-converter',
    field: '2147483647',
    run: 'Convert timestamp',
    list: true,
    narrow: 520,
  },
  'url-encoding': {
    tool: 'url-encoder',
    input: 'fish & chips, 50% off + café',
    run: 'Encode URL',
    result: 'Encoded text',
    narrow: true,
  },
  'url-length-limit': {
    tool: 'url-encoder',
    input:
      '{"filter": {"country": ["IN", "DE"], "price": {"min": 10, "max": 50}}, "sort": "-date"}',
    run: 'Encode URL',
    result: 'Encoded text',
    narrow: true,
  },
  'uuid-v4-vs-v7': {
    tool: 'uuid-generator',
    result: 'UUIDs',
    narrow: true,
    parent: true,
  },
  'verify-file-checksum': {
    tool: 'hash-generator',
    input: 'abc',
    run: 'Generate hash',
    result: 'Hash',
    narrow: true,
  },
  'yaml-multiline-strings': {
    tool: 'yaml-to-json',
    input:
      'pipe: |\n  npm ci\n  npm test\nfolded: >\n  npm ci\n  npm test\nno_break_at_end: |-\n  npm ci\n  npm test\n',
    run: 'Convert to JSON',
    result: 'JSON',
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

const toolCard = (text, shot) =>
  frame(
    shot,
    shot.width,
    `.text { position: absolute; left: 56px; top: 116px; height: 420px; width: 510px;
  display: flex; flex-direction: column; justify-content: center }
h1 { font-size: 76px; line-height: 82px; font-weight: 600; letter-spacing: -0.035em; margin-left: -3px }
h1.guide { font-size: 54px; line-height: 62px; letter-spacing: -0.03em; text-wrap: balance }
.label { margin: 0 0 14px; font-size: 26px; line-height: 32px }
p { margin-top: 20px; font-size: 29px; line-height: 40px; text-wrap: balance;
  color: ${token('on-surface-secondary')} }
.url { left: 56px; bottom: 48px }
.tool { left: 610px; top: 92px; width: 640px }`,
    `<div class="text">${text}</div>`,
  );

const categoryText = (category) =>
  `<h1>${escapeHtml(category.name)}</h1><p>${escapeHtml(category.shortDescription)}</p>`;
const guideText = (guide) =>
  `<p class="label">Guide</p><h1 class="guide">${escapeHtml(guide.title.replaceAll('-', '\u2011'))}</h1>`;

async function capture(browser, site, spec) {
  const { tool, input, field, run, result, list, narrow, parent, workspace, selector } = spec;
  const page = await browser.newPage({
    viewport: { width: workspace ? 1180 : narrow === true ? 430 : (narrow ?? 1440), height: 1000 },
    deviceScaleFactor: 3,
  });
  // The site is light unless the visitor has switched to dark (ADR-064).
  await page.addInitScript((name) => localStorage.setItem('cdt:theme', name), theme);
  await page.goto(`${site}/${tool}`, { waitUntil: 'networkidle' });
  if (spec.files) {
    await page.locator('input[type=file]').first().setInputFiles(spec.files);
  } else if (field) {
    await page.locator('#fc-expression, #fc-value, #fc-color').fill(field);
  } else if (input) {
    await page.locator('.cm-content').first().click();
    await page.keyboard.insertText(input);
    await page.keyboard.press('ControlOrMeta+Home');
  } else if (run || spec.sample) {
    await page.getByRole('button', { name: /^sample/i }).click();
  }
  if (run) await page.getByRole('button', { name: run }).click();
  let panel = selector
    ? page.locator(selector)
    : list || workspace
      ? page.locator(workspace ? '[data-workspace]' : '[data-workspace] dl').first()
      : page.getByLabel(result, { exact: true }).first();
  if (parent || list) panel = panel.locator('..');
  await panel.waitFor();
  // Let the result, the button's pressed state and the editor's cursor settle.
  await page.waitForTimeout(1000);
  await page.mouse.move(0, 0);
  const { width } = await panel.boundingBox();
  const png = await panel.screenshot({
    animations: 'disabled',
    // The handle between the panels would be cut in half at the edge.
    style: workspace ? '' : '[role=separator] { visibility: hidden }',
  });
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
const sharing = 'public/brand/sharing';
if (option('categories')) {
  await drawAll(option('categories'), categories, CAPTURES, categoryText, sharing);
} else if (option('guides')) {
  await drawAll(option('guides'), guides, GUIDE_CAPTURES, guideText, `${sharing}/guides`);
} else if (option('site')) {
  await draw(
    browser,
    siteCard(await capture(browser, option('site'), SITE_CAPTURE)),
    `${sharing}/site.png`,
  );
} else {
  throw new Error('Pass --site, --categories or --guides with the address of the built site');
}
await browser.close();
