/**
 * Prompt 20 — every implemented tool, under the production headers: hostile text stays text, and
 * user content never reaches a request, the URL, browser storage or the console (SECURITY.md §2).
 */
import { engine as csvToExcel, type CsvToXlsxData } from '../../src/engines/csv-to-xlsx';
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '../e2e/fixtures';
import { settingControl, switchSetting } from '../support/settings';
import { PUBLISHED_COUNT } from '../support/catalogue';

// Read as text: Playwright does not provide the import.meta.glob the registry module uses.
const TOOLS = readdirSync('src/registry/tools').flatMap((f) => {
  const src = readFileSync(`src/registry/tools/${f}`, 'utf8');
  return /^ {2}engine: /m.test(src) ? [f.replace(/\.ts$/, '')] : [];
});

const CANARY = 'CANARY7f3a';
const MARKUP = `<img src=x onerror="window.__cdtXss=1"><script>window.__cdtXss=1</script>${CANARY}`;
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" onload="window.__cdtXss=1"><script>window.__cdtXss=1</script><image href="/${CANARY}.png"/><text>${CANARY}</text></svg>`;
const IMAGE_TOOLS = [
  'image-converter',
  'image-compressor',
  'image-resizer',
  'image-color-picker',
  'remove-image-metadata',
  'merge-images',
  'split-image',
  'gif-maker',
  'crop-image',
  'blur-image',
  'rotate-image',
  'black-and-white-image',
  'watermark-image',
  'round-image-corners',
  'add-border-to-image',
  'make-background-transparent',
  'meme-maker',
  'png-to-ico',
  'change-image-dpi',
  'images-to-pdf',
  'qr-code-scanner',
  'heic-to-jpg',
  'signature-maker',
  'passport-photo-maker',
  'collage-maker',
  'video-to-gif',
  'extract-audio-from-video',
  'mute-video',
  'trim-video',
  'resize-video',
  'compress-video',
  'gif-compressor',
  'audio-cutter',
];
const PDF_TOOLS = [
  'merge-pdf',
  'split-pdf',
  'organize-pdf',
  'compress-pdf',
  'pdf-to-jpg',
  'protect-pdf',
  'unlock-pdf',
  'add-page-numbers-to-pdf',
  'watermark-pdf',
  'rotate-pdf',
  'flatten-pdf',
  'pdf-pages-per-sheet',
  'edit-pdf-metadata',
  'extract-images-from-pdf',
  'pdf-to-text',
  'crop-pdf',
  'sign-pdf',
  'redact-pdf',
];
const encoded = (s: string) => Buffer.from(s).toString('base64url');
/** Excel allows 31 characters in the name of a sheet. */
const SHEET = `<img src=x onerror=1>${CANARY}`;
/** A table with the markup as a column name and as a label, both of which are drawn in the chart. */
const QUOTED = `"${MARKUP.replaceAll('"', '""')}"`;
const TABLE = `name,${QUOTED}\n${QUOTED},3\nother,2`;
const PAYLOADS: Record<string, string | Uint8Array> = {
  'base64-decoder': Buffer.from(MARKUP).toString('base64'),
  'jwt-decoder': `${encoded('{"alg":"none"}')}.${encoded(JSON.stringify({ sub: MARKUP }))}.`,
  'url-decoder': encodeURIComponent(MARKUP),
  'html-entity-decoder': MARKUP.replaceAll('<', '&lt;'),
  'json-unescape': JSON.stringify(MARKUP),
  'json-to-toml': JSON.stringify({ [MARKUP]: MARKUP }),
  'toml-to-json': `key = ${JSON.stringify(MARKUP)}`,
  'jwt-encoder': JSON.stringify({ sub: MARKUP }),
  // Used as the schema and as the data: the missing property puts the name into an error message.
  'json-schema-validator': JSON.stringify({ title: MARKUP, required: [MARKUP] }),
  'image-to-base64': SVG,
  'svg-viewer': SVG,
  'svg-to-png': SVG,
  'base64-to-image': `data:image/svg+xml;base64,${Buffer.from(SVG).toString('base64')}`,
  // Refused by the image tools, which read pixels only: the message must not run or load anything.
  ...Object.fromEntries(IMAGE_TOOLS.map((id) => [id, SVG])),
  // Refused as well: it only claims to be a PDF.
  ...Object.fromEntries(PDF_TOOLS.map((id) => [id, `%PDF-1.7 ${MARKUP}`])),
  // Names, an expression, and pictures, fonts and parts at other addresses.
  'lottie-viewer': JSON.stringify({
    nm: MARKUP,
    fr: 30,
    ip: 0,
    op: 30,
    w: 10,
    h: 10,
    segments: [{ time: 0 }],
    fonts: {
      list: [{ fName: 'A', fFamily: 'A', fStyle: '', fPath: `/${CANARY}.css`, fOrigin: 'g' }],
    },
    assets: [
      { id: 'i', w: 9, h: 9, u: '/', p: `${CANARY}.png` },
      { id: 'd', t: 3, u: '/', p: `${CANARY}.json` },
    ],
    layers: [
      {
        ty: 2,
        refId: 'i',
        ip: 0,
        op: 30,
        st: 0,
        ln: 'main',
        ks: { o: { a: 0, k: 100, x: 'window.__cdtXss=1' }, p: { a: 0, k: [0, 0, 0] } },
      },
    ],
  }),
  'curl-converter': `curl https://example.com/${CANARY} -d '${MARKUP}'`,
  'jsonpath-tester': JSON.stringify([{ [MARKUP]: MARKUP }]),
  'excel-to-csv': (
    csvToExcel(MARKUP, { sheetName: SHEET }, { progress: () => undefined }).data as CsvToXlsxData
  ).bytes,
  'chart-maker': TABLE,
  'pie-chart-maker': TABLE,
  'bar-graph-maker': TABLE,
  'line-graph-maker': TABLE,
  'hex-to-text': Buffer.from(MARKUP).toString('hex'),
  // These need a header row and at least one row under it.
  'csv-splitter': TABLE,
  'excel-splitter': (
    csvToExcel(TABLE, { sheetName: SHEET }, { progress: () => undefined }).data as CsvToXlsxData
  ).bytes,
  'excel-to-xml': (
    csvToExcel(TABLE, { sheetName: SHEET }, { progress: () => undefined }).data as CsvToXlsxData
  ).bytes,
  'mock-data-generator': JSON.stringify([{ [MARKUP]: MARKUP }]),
};
/** These draw the user's image in one <img> (ADR-051), which must not run or load anything. */
const DRAWS_IMAGE = new Set(['image-to-base64', 'base64-to-image', 'svg-viewer']);
/** For fields where the markup alone is not a valid entry, so that a result is drawn. */
const FIELDS: Record<string, string> = {
  'jsonpath-tester': `$..[?@ != '${MARKUP}!']`,
  'excel-to-csv': SHEET,
  // Their fields also take a count, so the hostile value would only refuse the run.
  'csv-splitter': '1',
  'excel-splitter': '1',
  'excel-to-xml': SHEET,
  'mock-data-generator': '3',
};
function payloadFor(id: string): string | Uint8Array {
  const special = PAYLOADS[id];
  if (special) return special;
  if (id.startsWith('json-')) return JSON.stringify([{ [MARKUP]: MARKUP }]);
  if (id.startsWith('xml-')) return `<r a="${CANARY}"><![CDATA[${MARKUP}]]></r>`;
  if (id.startsWith('yaml-')) return `key: ${JSON.stringify(MARKUP)}\n`;
  if (id.startsWith('css-')) return `/*! ${MARKUP} */ a { content: "${CANARY}"; }`;
  if (id.startsWith('sql-')) return `SELECT '${MARKUP}' FROM t`;
  return MARKUP;
}

test('the list covers every implemented tool', () => {
  expect(TOOLS).toHaveLength(PUBLISHED_COUNT);
});

// HTML Viewer renders its input on purpose; tests/e2e-html-css/html-viewer.spec.ts covers it (ADR-050).
for (const id of TOOLS.filter((t) => t !== 'html-viewer')) {
  test(`${id}: hostile input stays text and private`, async ({ page }) => {
    const sent: string[] = [];
    const logged: string[] = [];
    page.on('request', (r) => sent.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
    page.on('console', (m) => logged.push(m.text()));

    await page.goto(`/${id}`);
    const ws = page.locator('[data-workspace]');
    await expect(ws).toBeVisible();
    // Locators reach into the editors' shadow roots; CodeMirror adds and removes its own empty <img>.
    const elements = () =>
      page.locator('img:not(.cm-widgetBuffer), script, iframe, object, embed').count();
    // It draws its example on arrival, so that picture is counted as well.
    if (id === 'mermaid-editor') await expect(ws).toHaveAttribute('data-status', 'success');
    const before = await elements();

    // Turn on the one workspace setting that is stored, then supply input every way the tool takes it.
    if (await settingControl(page, /auto-process/i).count())
      await switchSetting(page, /auto-process/i);
    const uploads = page.locator('[data-workspace] input[type=file]');
    const uploadCount = await uploads.count();
    for (let i = 0; i < uploadCount; i++)
      await uploads.nth(i).setInputFiles({
        name: `${CANARY}.txt`,
        mimeType: 'text/plain',
        buffer: Buffer.from(payloadFor(id)),
      });
    const fields = ws.locator('input[type=text]:visible');
    const fieldCount = await fields.count();
    for (let i = 0; i < fieldCount; i++) await fields.nth(i).fill(FIELDS[id] ?? MARKUP);
    // It takes text only in a large field.
    if (id === 'base64-to-pdf') await ws.locator('textarea').fill(MARKUP);
    // A hostile label: it is drawn as text in a picture that runs nothing.
    if (id === 'mermaid-editor') {
      await ws.locator('textarea').fill(`flowchart TD\n  A["${MARKUP.replaceAll('"', "'")}"]`);
      await page.waitForTimeout(1000); // drawing starts after a pause in typing
    }
    await page.keyboard.press('Escape'); // closes a list of suggestions over the button

    const run = ws.locator('[data-action="process"]:visible').first();
    if ((await run.count()) && (await run.isEnabled())) await run.click();
    // Regex Tester alone may use its full 2.5 s limit.
    await expect(ws).toHaveAttribute('data-status', /success|invalid|failed/, { timeout: 10_000 });
    if (uploadCount && id !== 'regex-tester' && ![...IMAGE_TOOLS, ...PDF_TOOLS].includes(id))
      await expect(ws, 'the payload is accepted, so its output is rendered').toHaveAttribute(
        'data-status',
        'success',
      );

    expect(
      await page.evaluate(() => (window as unknown as { __cdtXss?: number }).__cdtXss),
    ).toBeUndefined();
    expect(await elements()).toBe(before + (DRAWS_IMAGE.has(id) ? 1 : 0));
    expect(await page.locator('[onerror]').count()).toBe(0);

    const stored = await page.evaluate(
      async (canary) => ({
        local: { ...localStorage } as Record<string, string>,
        session: sessionStorage.length,
        cookie: document.cookie,
        databases: ((await indexedDB.databases?.()) ?? []).length,
        // The site's own files are kept for offline use (ADR-104), but never input.
        keptInput: (
          await Promise.all(
            (await caches.keys()).map(async (name) => {
              const cache = await caches.open(name);
              const files = await Promise.all(
                (await cache.keys()).map(async (key) => {
                  const text = (await (await cache.match(key))?.text()) ?? '';
                  return key.url.includes('?') || `${key.url}${text}`.includes(canary);
                }),
              );
              return files.filter(Boolean).length;
            }),
          )
        ).filter((count) => count > 0),
        history: JSON.stringify(history.state),
      }),
      CANARY,
    );
    expect({ ...stored, local: null }).toEqual({
      local: null,
      session: 0,
      cookie: '',
      databases: 0,
      keptInput: [],
      history: 'null',
    });
    for (const [key, value] of Object.entries(stored.local)) {
      if (key === `cdt:ws:${id}`) expect(value).toMatch(/^(true|false)$/);
      else if (key === `cdt:opts:${id}`) {
        // Choices only: a menu value, a switch or a whole number.
        for (const choice of Object.values(JSON.parse(value) as Record<string, unknown>))
          expect(String(choice)).toMatch(/^[\w./+-]{1,40}$/);
      } else {
        expect(key).toBe('cdt:recent');
        const recent = JSON.parse(value) as { v: number; items: { id: string; t: number }[] };
        expect(recent.items.map((item) => Object.keys(item).sort())).toEqual([['id', 't']]);
        expect(recent.items[0]?.id).toBe(id);
      }
    }

    expect(new URL(page.url()).search + new URL(page.url()).hash).toBe('');
    expect(sent.filter((r) => !r.startsWith('GET ') || r.includes(CANARY))).toEqual([]);
    expect(logged.filter((l) => l.includes(CANARY))).toEqual([]);
  });
}
