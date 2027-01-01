import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** The homepage offers the tools that fit a dropped file or a pasted text (ADR-103, ADR-105). */
const HOME = '/';
const fit = (page: Page) => page.locator('[data-fit]');
const answer = (page: Page) => page.locator('#cdt-search [data-palette-results]');
const search = (page: Page) => page.getByRole('combobox', { name: 'Search tools' });
/** Tools that take the content; the others are links that say they open empty. */
const offered = (page: Page) =>
  answer(page).getByRole('option').filter({ hasNotText: 'Opens empty' });
const option = (page: Page, name: string) =>
  offered(page).filter({ has: page.locator('.text-title-md').getByText(name, { exact: true }) });
const names = async (page: Page) => {
  await expect(offered(page).first()).toBeVisible();
  return offered(page).locator('.text-title-md').allTextContents();
};
const heading = (page: Page, name: string) =>
  page.getByRole('heading', { level: 1, name, exact: true });
const fixture = (name: string) => readFileSync(`tests/fixtures/${name}`);

/** Unlike `page.keyboard`, this needs no clipboard permission. */
const paste = (page: Page, text: string) =>
  page.evaluate((value) => {
    const data = new DataTransfer();
    data.setData('text/plain', value);
    document.body.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }, text);

/** Drops the files on the page. */
const choose = (page: Page, ...files: [string, Buffer][]) =>
  page.evaluate(
    (all) => {
      const data = new DataTransfer();
      for (const [name, base64] of all)
        data.items.add(new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], name));
      document
        .querySelector('main')
        ?.dispatchEvent(
          new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }),
        );
    },
    files.map(([name, buffer]) => [name, buffer.toString('base64')] as const),
  );

/** All the text a person can see in the tool, with what stands in its fields. */
const shown = (page: Page) =>
  page.locator('[data-workspace]').evaluateAll((all) =>
    all
      .flatMap((one) => [
        one.textContent,
        // The editors are in shadow trees.
        ...[...one.querySelectorAll('*')].map((e) => e.shadowRoot?.textContent),
        ...[...one.querySelectorAll('input, textarea')].map((f) => (f as HTMLInputElement).value),
      ])
      .join('\n'),
  );

/** Some tools name the file, the others show the picture. */
async function hasFile(page: Page, name: string, tool: string) {
  const picture = page.locator('[data-workspace] :is(img, canvas, video):visible');
  await expect
    .poll(async () => (await shown(page)).includes(name) || (await picture.count()) > 0, {
      message: tool,
      timeout: 15_000,
    })
    .toBe(true);
}

/** A text of each kind, with a part of it that no sample of a tool contains. */
const TEXTS: Record<string, [text: string, mark: string]> = {
  json: ['{"quokka": 7}', 'quokka'],
  lottie: ['{"nm":"quokka","fr":30,"ip":0,"op":60,"w":10,"h":10,"layers":[]}', 'quokka'],
  'broken-json': ["{'quokka': 7,}", 'quokka'],
  'json-lines': ['{"quokka":7}\n{"quokka":8}', 'quokka'],
  xml: ['<quokka><a>1</a></quokka>', 'quokka'],
  yaml: ['quokka: 7\nother: 8', 'quokka'],
  toml: ['[quokka]\nname = "a"', 'quokka'],
  csv: ['id,quokka\n1,a\n2,b', 'quokka'],
  sql: ['select quokka from a', 'quokka'],
  html: ['<div>quokka</div>', 'quokka'],
  css: ['.quokka { color: red; }', 'quokka'],
  svg: [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><title>quokka</title></svg>',
    'quokka',
  ],
  markdown: ['# Quokka\n\nSome **bold** text.', 'uokka'],
  base64: ['UXVva2thIHF1b2trYSE=', 'UXVva2thIHF1b2trYSE='],
  'base64-image': [
    `data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7`,
    'R0lGODlhAQAB',
  ],
  'base64-pdf': ['JVBERi0xLjQKJcfsj6I=', 'JVBERi0xLjQKJcfsj6I='],
  url: ['https://example.com/?quokka=a%20b', 'quokka'],
  timestamp: ['1234567891', '1234567891'],
  uuid: ['019b2d7e-8a4c-7c3e-9f21-3c5b7a1d2e4f', '019b2d7e-8a4c-7c3e-9f21-3c5b7a1d2e4f'],
  cron: ['7 3 * * 2', '7 3 * * 2'],
  curl: ['curl https://example.com/quokka', 'quokka'],
  color: ['#0f7123', '#0f7123'],
  text: ['One quokka sat there.\nIt smiled.', 'quokka'],
};
const FILES: Record<string, string> = {
  image: 'qr-code.png',
  gif: 'moving.gif',
  heic: 'sample.heic',
  xlsx: 'workbooks/openpyxl.xlsx',
  video: 'clip.webm',
  audio: 'tone.wav',
};

for (const [kind, [text, mark]] of Object.entries(TEXTS)) {
  test(`every tool offered for ${kind} opens with the text`, async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'The same code runs on phones.');
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'GET' || decodeURIComponent(r.url()).includes(mark)) sent.push(r.url());
    });
    await page.goto(HOME);
    await paste(page, text);
    await expect(answer(page)).toContainText('looks like');
    const tools = await names(page);
    for (const name of tools) {
      if (new URL(page.url()).pathname !== HOME) await page.goto(HOME);
      await paste(page, text);
      await option(page, name).click();
      await expect(heading(page, name)).toBeVisible();
      await expect.poll(() => shown(page), name).toContain(mark);
    }
    expect(tools.length).toBeGreaterThan(0);
    expect(sent).toEqual([]);
  });
}

for (const [kind, path] of Object.entries(FILES)) {
  test(`every tool offered for ${kind} files opens with the file`, async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'The same code runs on phones.');
    const name = path.split('/').at(-1) ?? '';
    await page.goto(HOME);
    await choose(page, [name, fixture(path)]);
    const tools = await names(page);
    expect(tools.length).toBeGreaterThan(0);
    for (const tool of tools) {
      await page.goto(HOME);
      await choose(page, [name, fixture(path)]);
      await option(page, tool).click();
      await expect(heading(page, tool)).toBeVisible();
      const stem = name.replace(/\.\w+$/, '');
      await hasFile(page, stem, tool);
    }
  });
}

test('a PDF opens in each of its tools, several go to Merge PDF', async ({ page }) => {
  await page.goto('/images-to-pdf');
  const tool = page.locator('[data-workspace]').first();
  await tool.locator('input[type=file]').setInputFiles('tests/fixtures/qr-code.png');
  await expect(tool).toHaveAttribute('data-status', 'success');
  const download = page.waitForEvent('download');
  await tool
    .getByRole('button', { name: /^Download/ })
    .first()
    .click();
  const pdf = readFileSync(await (await download).path());

  await page.goto(HOME);
  await choose(page, ['quokka.pdf', pdf]);
  const tools = await names(page);
  expect(tools.length).toBeGreaterThan(5);
  for (const name of tools) {
    await page.goto(HOME);
    await choose(page, ['quokka.pdf', pdf]);
    await option(page, name).click();
    await expect(heading(page, name)).toBeVisible();
    await hasFile(page, 'quokka', name);
  }
  await page.goto(HOME);
  await choose(page, ['a.pdf', pdf], ['b.pdf', pdf]);
  await expect(answer(page)).toContainText('2 PDFs');
  await answer(page).getByRole('option').first().click();
  await expect(heading(page, 'Merge PDF')).toBeVisible();
  await expect(page.locator('[data-pdf-row]')).toHaveCount(2);
});

test('opens without a page load, keeps nothing, and Back returns home', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (r) => {
    if (/tool-page|CodeEditor/.test(r.url())) scripts.push(r.url());
  });
  await page.goto(HOME);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => Object.assign(window, { samePage: true }));
  await paste(page, '{"quokka": 7}');
  await expect(answer(page)).toContainText('JSON');
  expect(scripts).toEqual([]); // the page stays light until a tool is chosen
  await option(page, 'JSON Formatter').click();
  await expect(heading(page, 'JSON Formatter')).toBeVisible();
  expect(scripts).not.toEqual([]);
  await expect(page).toHaveURL(/\/json-formatter$/);
  await expect(page).toHaveTitle(/JSON Formatter/);
  expect(await page.evaluate(() => (window as { samePage?: boolean }).samePage)).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const kept = await page.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }, history.state, location.href]),
  );
  expect(kept).not.toContain('quokka');
  await page.goBack();
  await expect(fit(page)).toBeVisible();
  await expect(answer(page)).toBeHidden();
  await paste(page, 'a: 1\nb: 2');
  await expect(answer(page)).toContainText('YAML');
});

test('two texts are compared', async ({ page }) => {
  await page.goto(HOME);
  await choose(
    page,
    ['a.json', Buffer.from('{"quokka":1}')],
    ['b.json', Buffer.from('{"wombat":2}')],
  );
  await expect(answer(page)).toContainText('Compare a.json with b.json?');
  await option(page, 'JSON Diff').click();
  await expect.poll(() => shown(page)).toContain('quokka');
  await expect.poll(() => shown(page)).toContain('wombat');
});

test('a dropped file works anywhere on the page, and the results are accessible', async ({
  page,
}) => {
  await page.goto(HOME);
  const drop = (type: string) =>
    page.evaluate((name) => {
      const data = new DataTransfer();
      data.items.add(new File(['id,name\n1,Ana'], 'people.csv'));
      document
        .querySelector('footer')
        ?.dispatchEvent(
          new DragEvent(name, { dataTransfer: data, bubbles: true, cancelable: true }),
        );
    }, type);
  await drop('dragover');
  await expect(fit(page)).toHaveAttribute('data-over', '');
  await drop('drop');
  await expect(fit(page)).not.toHaveAttribute('data-over', '');
  await expect(answer(page)).toContainText('people.csv looks like a table (CSV).');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('says why nothing fits', async ({ page }) => {
  await page.goto(HOME);
  await choose(page, ['program.exe', Buffer.from('MZ\0\0')]);
  await expect(answer(page)).toHaveText('No tool here opens program.exe.');
  await choose(page, ['empty.txt', Buffer.alloc(0)]);
  await expect(answer(page)).toHaveText('empty.txt is empty.');
  await choose(page, ['a.png', fixture('qr-code.png')], ['b.txt', Buffer.from('hello')]);
  await expect(answer(page)).toContainText('Several files work for images and PDFs of one kind');
});

test('a tool with stricter security is a link that says it opens empty', async ({ page }) => {
  await page.goto(HOME);
  await paste(page, 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln');
  await expect(answer(page)).toContainText('Opens empty for your security.');
  await expect(answer(page).getByRole('option', { name: 'JWT Decoder' })).toHaveAttribute(
    'href',
    '/jwt-decoder',
  );
});

test('a lost connection is explained', async ({ page, context }) => {
  await page.goto(HOME);
  await paste(page, 'hello there');
  await expect(answer(page)).toContainText('plain text');
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await option(page, 'Word Counter').click();
  await expect(answer(page)).toContainText('Word Counter could not be opened.');
});

test('the search field takes a pasted text, and words stay a search', async ({ page }) => {
  await page.goto(HOME);
  await page.locator('[data-hero-search]').click();
  const into = (text: string) =>
    search(page).evaluate((field, value) => {
      const data = new DataTransfer();
      data.setData('text/plain', value);
      return field.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
      );
    }, text);
  expect(await into('json formatter')).toBe(true); // the browser puts it into the field
  await expect(page.getByRole('button', { name: 'Remove Pasted text' })).toHaveCount(0);

  expect(await into('{"quokka": 7}')).toBe(false);
  await expect(page.getByRole('button', { name: 'Remove Pasted text' })).toBeVisible();
  await expect(answer(page)).toContainText('This looks like JSON.');
  await expect(search(page)).toBeFocused();
  await page.keyboard.press('Backspace');
  await expect(page.getByRole('button', { name: 'Remove Pasted text' })).toHaveCount(0);

  await into('{"quokka": 7}');
  await expect(answer(page)).toContainText('This looks like JSON.');
  await page.keyboard.type('xml');
  await expect(answer(page).getByRole('option').first()).toContainText('XML');

  await into('{"quokka": 7}');
  await expect(answer(page)).toContainText('This looks like JSON.');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(heading(page, 'JSON Viewer')).toBeVisible();
  await expect(search(page)).toBeHidden();
  await expect.poll(() => shown(page)).toContain('quokka');
  // The search of the tool page is the usual one.
  await page.keyboard.press('Control+k');
  await expect(answer(page)).toContainText('Recently used');
});

test('taking the file away leaves an empty search, and Escape returns to the search', async ({
  page,
}) => {
  await page.goto(HOME);
  await choose(page, ['people.csv', Buffer.from('id,name\n1,Ana')]);
  await page.getByRole('button', { name: 'Remove people.csv' }).click();
  await expect(search(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-hero-search]')).toBeFocused();
});

// A long name used to run under the buttons beside it.
for (const slug of ['base64-decoder', 'html-entity-encoder', 'image-to-base64', 'url-decoder'])
  test(`${slug}: on a phone the name keeps a line of its own`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 700 });
    await page.goto(`/${slug}`);
    const name = await page.locator('h1').boundingBox();
    const other = await page.locator('[data-switch-tool]').boundingBox();
    if (!name || !other) throw new Error('no name or switch link');
    expect(name.y + name.height).toBeLessThanOrEqual(other.y);
  });
