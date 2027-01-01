/** Statements in the guides that an engine can check. Each quoted text must still be in the guide. */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import { getEntry } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { parseCronExpression, type CronParseData } from '../../src/engines/cron-parse';
import { convertColor, type ColorData } from '../../src/engines/color';
import { KILOBYTE } from '../../src/engines/image-compress';
import { convertCase } from '../../src/engines/case-convert';
import { engine as hashPassword } from '../../src/engines/bcrypt';
import { engine as toExcel } from '../../src/engines/csv-to-xlsx';
import { engine as viewLines, type JsonlData } from '../../src/engines/jsonl-view';
import { engine as convertCurl } from '../../src/engines/curl-convert';
import { engine as minifyCss } from '../../src/engines/css-minify';
import { generatePasswords } from '../../src/engines/password-generate';
import { layoutSheet, PAPERS, planSheets } from '../../src/engines/pdf-sheet';
import { engine as formatHtml } from '../../src/engines/html-format';
import { engine as formatSql } from '../../src/engines/sql-format';
import { engine as minifySql } from '../../src/engines/sql-minify';
import { engine as formatYaml } from '../../src/engines/yaml-format';
import { engine as validateYaml } from '../../src/engines/yaml-validate';
import { engine as diff } from '../../src/engines/json-diff';
import { engine as hash } from '../../src/engines/hash-generate';
import { engine as decodeHtml } from '../../src/engines/html-entity-decode';
import { engine as encodeHtml } from '../../src/engines/html-entity-encode';
import { engine as decodeBase64 } from '../../src/engines/base64-decode';
import { engine as view } from '../../src/engines/json-viewer';
import { engine as escape } from '../../src/engines/json-escape';
import { engine as format } from '../../src/engines/json-format';
import { engine as minify } from '../../src/engines/json-minify';
import { engine as fromCsv } from '../../src/engines/csv-to-json';
import { engine as viewSvg } from '../../src/engines/svg-viewer';
import { engine as renderMarkdown } from '../../src/engines/markdown-render';
import { engine as diffText } from '../../src/engines/text-diff';
import { engine as toCsv } from '../../src/engines/json-to-csv';
import { engine as toTypeScript } from '../../src/engines/json-to-typescript';
import { engine as toYaml } from '../../src/engines/json-to-yaml';
import { engine as decodeUrl } from '../../src/engines/url-decode';
import { engine as encodeUrl } from '../../src/engines/url-encode';
import { engine as validateXml } from '../../src/engines/xml-validate';
import { engine as fromYaml } from '../../src/engines/yaml-to-json';
import { engine as validate } from '../../src/engines/json-validate';
import { engine as hex } from '../../src/engines/hex-text';
import { toLetters } from '../../src/engines/chmod';
import { engine as queryJson } from '../../src/engines/json-path';
import { makeQr } from '../../src/engines/qr-code/matrix';
import { calculateSubnet, type SubnetData } from '../../src/engines/subnet';
import { layoutPage } from '../../src/engines/pdf-images';
import { CSV_SPLIT_HARD_BYTES, engine as splitCsv } from '../../src/engines/csv-split';
import { removeColor } from '../../src/engines/image-key';
import { planVideo } from '../../src/engines/video-edit';
import { deflateRawSync } from 'node:zlib';
import { buildZip } from '../../src/engines/zip-store';

async function guide(id: string) {
  const body = (await getEntry('guides', id))?.body;
  if (!body) throw new Error(`missing guide ${id}`);
  return body;
}

describe('read-cron-expressions', () => {
  const NOW = Date.UTC(2026, 0, 1); // a Thursday
  const parse = (expression: string, count = 25) =>
    parseCronExpression(expression, { timeZone: 'UTC', nowMs: NOW, count }).data as CronParseData;
  const times = (d: CronParseData) => d.nextRuns.map((r) => /\d\d:\d\d/.exec(r)?.[0]);

  it('gives the values listed for the hour field', async () => {
    const body = await guide('read-cron-expressions');
    for (const [field, hours] of [
      ['8,20', [8, 20]],
      ['*/6', [0, 6, 12, 18]],
      ['8-18/2', [8, 10, 12, 14, 16, 18]],
    ] as const) {
      expect(body).toMatch(new RegExp(`^\\| \`${field.replace(/[*]/g, '\\*')}\` +\\|`, 'm'));
      expect(parse(`0 ${field} * * *`).fields[1]?.values).toEqual(hours);
    }
  });

  it('runs the quoted lines when the guide says they run', async () => {
    const body = await guide('read-cron-expressions');
    for (const e of ['30 6 * * 1', '* 8 * * *', '*/15 9-17 * * *', '0 9 13 * 5', '0 22 1-7 * *'])
      expect(body).toContain(`\`${e}\``);

    expect(parse('30 6 * * 1').nextRuns.every((r) => r.includes('Mon'))).toBe(true);
    expect(times(parse('* 8 * * *', 3))).toEqual(['08:00', '08:01', '08:02']);
    expect(parse('* 8 * * *').fields[0]?.values).toHaveLength(60);
    const day = parse('*/15 9-17 * * *');
    expect(day.fields[1]?.values.at(-1)).toBe(17);
    expect(day.fields[0]?.values.at(-1)).toBe(45);
    expect(parse('*/7 * * * *').fields[0]?.values.at(-1)).toBe(56);
    const either = parse('0 9 13 * 5').nextRuns;
    expect(either.some((r) => r.includes('Fri') && !r.includes('-13'))).toBe(true);
    expect(either.some((r) => !r.includes('Fri') && r.includes('-13'))).toBe(true);
    expect(parse('0 22 1-7 * *', 8).nextRuns.map((r) => /-(\d\d),? /.exec(r)?.[1])).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '01',
    ]);
  });
});

describe('base64-is-not-encryption', () => {
  it.each([
    ['ZGItcGFzc3dvcmQtNDI=', 'db-password-42'],
    ['cmVwb3J0czpXaW50ZXItMjAyNg==', 'reports:Winter-2026'],
    ['eyJzdWIiOiI0MiIsInJvbGUiOiJhZG1pbiJ9', '{"sub":"42","role":"admin"}'],
  ])('%s decodes to the text in the guide', async (encoded, text) => {
    const body = await guide('base64-is-not-encryption');
    expect(body).toContain(encoded);
    expect(body).toContain(text);
    expect(Buffer.from(encoded, 'base64').toString('utf8')).toBe(text);
  });
});

const ctx = { progress: () => undefined };
const parseError = (text: string) => {
  try {
    JSON.parse(text);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error(`parsed: ${text}`);
};
const jsonBlocks = (body: string) =>
  [...body.matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => m[1] ?? '');

describe('fix-invalid-json', () => {
  // The first column of the guide's table is the wording of V8, which Node.js runs too.
  it.each([
    ["Unexpected token '<'", '<!DOCTYPE html>'],
    ['Unexpected end of JSON input', ''],
    ["Expected property name or '}'", "{'port': 1}"],
    ["Expected property name or '}'", '{port: 1}'],
    ["Expected property name or '}'", '{ // staging\n "port": 1}'],
    ['Expected double-quoted property name', '{"port": 1,}'],
    ["Expected ',' or '}' after property value", '{"a": 1 "b": 2}'],
    ['Bad control character in string literal', '{"a": "one\ntwo"}'],
    ['Bad escaped character', '{"dir": "C:\\data"}'],
    ['Unexpected non-whitespace character after JSON', '{"id":1} {"id":2}'],
    ['"[object Object]" is not valid JSON', '[object Object]'],
    ['"undefined" is not valid JSON', 'undefined'],
  ])('%s is what V8 reports', async (message, text) => {
    expect(await guide('fix-invalid-json')).toContain(`\`${message}\``);
    expect(parseError(text)).toContain(message);
    expect(validate(text, undefined, ctx).ok).toBe(false);
  });

  it('shows broken and corrected examples as described', async () => {
    const body = await guide('fix-invalid-json');
    const blocks = jsonBlocks(body);
    expect(blocks.map((b) => validate(b, undefined, ctx).ok)).toEqual([
      false,
      true,
      false,
      false,
      true,
    ]);
    expect(body).toContain('Chrome points to line 4, column 3');
    expect(parseError(blocks[0] ?? '')).toContain('(line 4 column 3)');
    expect(validate(blocks[2] ?? '', undefined, ctx).diagnostics[0]?.code).toBe(
      'JSON_TRAILING_COMMA',
    );
    expect(escape('The "big" release', undefined, ctx).output).toContain('The \\"big\\" release');
  });

  it('rejects a byte order mark and curly quotes', () => {
    expect(() => JSON.parse('\uFEFF{}')).toThrow();
    expect(() => JSON.parse('{“a”: 1}')).toThrow();
  });
});

describe('open-json-file', () => {
  it('shows a number that Chrome changes and our viewer does not', async () => {
    const body = await guide('open-json-file');
    const example = jsonBlocks(body)[0] ?? '';
    const { id, price } = JSON.parse(example) as { id: number; price: number };
    // Chrome's Pretty-print goes through a double.
    expect(body).toContain(`\`${id.toExponential()}\` and the price as \`${price}\``);
    const tree = view(example, undefined, ctx).output ?? '';
    for (const text of ['7203685477580712345', '12.50']) expect(tree).toContain(text);
  });

  it('is right about JSON Lines and saved web pages', () => {
    expect(view('{"a":1}\n{"a":2}', undefined, ctx).output).toContain('$[1].a');
    expect(validate('<!doctype html>', undefined, ctx).ok).toBe(false);
  });
});

describe('large-numbers-in-json', () => {
  const ID = '7203685477580712345';

  it('gives the values JSON.parse returns', async () => {
    const body = await guide('large-numbers-in-json');
    const rows = [...body.matchAll(/^\| `([\d.e]+)` \| `([\d.]+|null)` \|$/gm)];
    expect(rows).toHaveLength(8);
    for (const [, source = '', result] of rows)
      expect(JSON.stringify(JSON.parse(source)), source).toBe(result);
    expect(body).toContain(ID);
  });

  it('has a reviver that keeps long integers and leaves other values alone', async () => {
    const body = await guide('large-numbers-in-json');
    // The same three checks as the snippet, which must stay in the guide word for word.
    for (const line of [
      "typeof value === 'number' &&",
      '!Number.isSafeInteger(value) &&',
      '/^-?\\d+$/.test(context.source);',
      'return isLongInteger ? BigInt(context.source) : value;',
    ])
      expect(body).toContain(line);
    const reviver = (_key: string, value: unknown, context?: { source: string }) =>
      typeof value === 'number' &&
      !Number.isSafeInteger(value) &&
      /^-?\d+$/.test(context?.source ?? '')
        ? BigInt(context?.source ?? '')
        : value;
    const text = `{"id": ${ID}, "neg": -${ID}, "n": 5, "d": 1.5, "s": "${ID}", "big": 1e30}`;
    expect(JSON.parse(text, reviver)).toEqual({
      id: BigInt(ID),
      neg: -BigInt(ID),
      n: 5,
      d: 1.5,
      s: ID,
      big: 1e30,
    });
    expect(() => JSON.stringify({ id: 1n })).toThrow('Do not know how to serialize a BigInt');
  });

  it('describes our tools correctly', () => {
    const json = `[{"id":${ID}}]`;
    for (const tool of [format, minify, toCsv])
      expect(tool(json, undefined, ctx).output).toContain(ID);
    expect(toTypeScript(json, undefined, ctx).diagnostics.map((d) => d.severity)).toContain('info');
    const pair = JSON.stringify({ left: json, right: JSON.stringify(JSON.parse(json)) });
    expect(diff(pair, undefined, ctx).output).toContain(ID);
  });
});

describe('json-vs-yaml', () => {
  const read = (yaml: string) => JSON.parse(fromYaml(yaml, undefined, ctx).output ?? '') as unknown;

  it('shows the same data in both formats', async () => {
    const body = await guide('json-vs-yaml');
    const yaml = /```yaml\n([\s\S]*?)\n```/.exec(body)?.[1] ?? '';
    expect(read(yaml)).toEqual(JSON.parse(jsonBlocks(body)[0] ?? ''));
  });

  it.each([
    ['version: 1.10', { version: 1.1 }],
    ['zip: 012', { zip: 12 }],
    ['country: NO', { country: 'NO' }],
    ['enabled: yes', { enabled: 'yes' }],
  ])('%s is read as the guide says', async (line, value) => {
    expect(await guide('json-vs-yaml')).toContain(`\`${line}\``);
    expect(read(line)).toEqual(value);
  });

  it('sends the reader to a validator that warns about such values', () => {
    for (const line of ['version: 1.10', 'zip: 012', 'country: NO', 'enabled: yes']) {
      const result = validateYaml(line, undefined, ctx);
      expect(result.ok, line).toBe(true);
      expect(
        result.diagnostics.map((d) => d.severity),
        line,
      ).toContain('warning');
    }
  });

  it('keeps strings as strings when converting to YAML', () => {
    const json = '{"a":"1.10","b":"yes","c":"012"}';
    expect(read(toYaml(json, undefined, ctx).output ?? '')).toEqual(JSON.parse(json));
  });
});

describe('unix-timestamps', () => {
  it('gives the dates that JavaScript returns', async () => {
    const body = await guide('unix-timestamps');
    expect(body).toContain('`1767225600` is midnight UTC at the start of 1 January 2026');
    expect(new Date(1767225600 * 1000).toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(body).toContain('new Date(1767225600); // 21 January 1970');
    expect(new Date(1767225600).toISOString()).toMatch(/^1970-01-21/);
    expect(body).toContain('A 9-digit number of seconds is a date before September 2001');
    expect(new Date(1e9 * 1000).toISOString()).toMatch(/^2001-09-09/);
    expect(body).toContain('`2147483647`, on 19 January 2038 at 03:14:07 UTC');
    expect(new Date((2 ** 31 - 1) * 1000).toISOString()).toBe('2038-01-19T03:14:07.000Z');
  });

  it('describes the short day in New York', async () => {
    expect(await guide('unix-timestamps')).toContain('lands at 01:00 on the next day');
    const start = Date.parse('2026-03-08T05:00:00Z'); // midnight at UTC-5
    const local = (ms: number) =>
      new Date(ms).toLocaleString('sv-SE', { timeZone: 'America/New_York' });
    expect(local(start)).toBe('2026-03-08 00:00:00');
    expect(local(start + 86_400_000)).toBe('2026-03-09 01:00:00');
  });
});

describe('url-encoding', () => {
  it('shows what the JavaScript functions return', async () => {
    const body = await guide('url-encoding');
    expect(body).toContain(`// ${encodeURIComponent('fish & chips')}\n`);
    expect(body).toContain(`// ${encodeURI('fish & chips')}\n`);
    expect(body).toContain(`\`${new URLSearchParams({ q: 'fish & chips' }).toString().slice(2)}\``);
    expect(body).toContain(encodeURIComponent('https://example.com/cart?id=7&step=2'));
  });

  it('describes how servers read a query', async () => {
    const body = await guide('url-encoding');
    expect(body).toContain('the parameter `q` with the value "fish " and a second parameter');
    expect([...new URLSearchParams('q=fish & chips')]).toEqual([
      ['q', 'fish '],
      [' chips', ''],
    ]);
    expect(body).toContain('many servers see a C and two spaces');
    expect(new URLSearchParams('q=C++').get('q')).toBe('C  ');
  });

  it('describes our tools correctly', async () => {
    const body = await guide('url-encoding');
    expect(body).toContain('`é` is `%C3%A9`');
    expect(encodeUrl('é', undefined, ctx).output).toBe('%C3%A9');
    expect(decodeUrl('%E9', undefined, ctx).diagnostics[0]?.code).toBe('URL_INVALID_UTF8');
    expect(decodeUrl('a%2520b', undefined, ctx).output).toBe('a%20b');
  });
});

describe('url-length-limit', () => {
  // The limits of the servers and of Chromium were measured by hand.
  it('gives the right lengths for encoded text', async () => {
    const body = await guide('url-length-limit');
    const rows = [...body.matchAll(/^\| `(.+?)`\s+\| (\d+)\s+\| (\d+)\s+\|$/gm)];
    expect(rows).toHaveLength(3);
    for (const [, text = '', characters, encoded] of rows) {
      expect([...text]).toHaveLength(Number(characters));
      expect(encodeUrl(text, undefined, ctx).output).toHaveLength(Number(encoded));
    }
    const json = /```json\n(.+)\n```/.exec(body)?.[1] ?? '';
    expect(json).toHaveLength(87);
    expect(encodeURIComponent(json)).toHaveLength(179);
    expect(/`(country=[^`]+)`/.exec(body)?.[1]).toHaveLength(38);
  });
});

describe('naming-styles', () => {
  // PostgreSQL, MySQL, Go, Chromium and Bash were tried by hand.
  it('shows what the Case Converter returns in both directions', async () => {
    const body = await guide('naming-styles');
    const table = body.slice(body.indexOf('| Back to camelCase'));
    const rows = [...table.matchAll(/^\| `(\w+)`\s+\| `(\w+)`\s+\| `(\w+)`\s+\|$/gm)];
    expect(rows).toHaveLength(3);
    for (const [, name = '', snake = '', back = ''] of rows) {
      expect(convertCase(name, { mode: 'snake' }, ctx).output).toBe(snake);
      expect(convertCase(snake, { mode: 'camel' }, ctx).output).toBe(back);
    }
  });

  it('says rightly that JSON to TypeScript keeps the keys', () => {
    const { output } = toTypeScript('{"user_id": 1, "orderTotal": 2}', undefined, ctx);
    expect(output).toContain('user_id');
    expect(output).toContain('orderTotal');
  });
});

describe('md5-sha1-sha256', () => {
  // The speeds were measured by hand in Python 3.13 on an Intel Xeon.
  it('shows two texts with one MD5 and different SHA-256 values', async () => {
    const body = await guide('md5-sha1-sha256');
    const [first = '', second = ''] = /```text\n(.+)\n(.+)\n```/.exec(body)?.slice(1) ?? [];
    const differing = [...first].flatMap((c, i) => (c === second[i] ? [] : [i + 1]));
    expect(differing).toEqual([22]);
    const md5 = async (text: string) => (await hash(text, { algorithm: 'md5' }, ctx)).output;
    expect(await md5(first)).toBe('faad49866e9498fc1719f5289e7a0269');
    expect(await md5(second)).toBe('faad49866e9498fc1719f5289e7a0269');
    expect(body).toContain('`faad49866e9498fc1719f5289e7a0269`');
    const sha = async (text: string) => (await hash(text, undefined, ctx)).output;
    expect(await sha(first)).not.toBe(await sha(second));
  });
});

describe('curl-mistakes', () => {
  // What a server receives was tried with curl 8.5 in Bash.
  const code = (command: string) => convertCurl(command, { target: 'python' }, ctx).output ?? '';

  it('says rightly that -d sends a form and --json does not', () => {
    const address = 'https://api.example.com/orders';
    expect(code(`curl ${address} -d '{"a": 1}'`)).not.toContain('application/json');
    const json = code(`curl ${address} --json '{"a": 1}'`);
    expect(json).toContain('requests.post');
    expect(json).toMatch(/application\/json|json=/);
  });

  it('encodes the search as the text shows', async () => {
    const sent = /`\/search\?(q=[^`]+)`/.exec(await guide('curl-mistakes'))?.[1];
    expect(new URLSearchParams({ q: 'winter boots & more' }).toString()).toBe(sent);
  });
});

describe('pdf-password-security', () => {
  // The tries per second were measured with qpdf's library on one core.
  it('counts the birth dates and the time for all of them rightly', async () => {
    const body = await guide('pdf-password-security');
    const dates = (Date.UTC(2027, 0, 1) - Date.UTC(1930, 0, 1)) / 86_400_000;
    expect(body).toContain(`${dates.toLocaleString('en')} dates`);
    expect(Math.round(dates / 7_200)).toBe(5);
    expect(Math.round(dates / 240 / 6) / 10).toBeCloseTo(2.5, 1);
    expect(Math.round(1e8 / 6_800 / 3_600)).toBe(4);
  });
});

describe('chmod-644-755', () => {
  // What each mode allows was tried on Linux as a second user.
  it('gives letters in the namei listing that fit the modes', () => {
    expect(toLetters(0o755)).toBe('rwxr-xr-x');
    expect(toLetters(0o700)).toBe('rwx------');
    expect(toLetters(0o644)).toBe('rw-r--r--');
    expect(0o666 & ~0o027).toBe(0o640);
    expect(0o777 & ~0o027).toBe(0o750);
  });
});

describe('qr-code-logo-size', () => {
  // The logo, size and color limits were measured with ZXing-C++ and OpenCV.
  it('gives the right number of squares for each content', async () => {
    const body = await guide('qr-code-logo-size');
    const contact = [
      'BEGIN:VCARD\nVERSION:3.0\nN:Rivera;Sam\nFN:Sam Rivera\nORG:Example Ltd',
      'TEL:+441632960123\nEMAIL:sam@example.com\nURL:https://example.com\nEND:VCARD',
    ].join('\n');
    const link =
      'https://www.example.com/products/shoes?utm_source=poster&utm_medium=print&utm_campaign=spring-sale-2027&ref=window';
    const wifi = 'WIFI:T:WPA;S:Cafe Guest;P:correct horse battery;;';
    for (const text of ['https://example.com/menu', wifi, link, contact])
      expect(body).toMatch(
        new RegExp(`\\| ${text.length}\\s+\\| ${makeQr(text, 'M')?.size ?? 0}\\s+\\|`),
      );
    expect(makeQr(contact, 'L')?.size).toBe(45);
    expect(makeQr(contact, 'H')?.size).toBe(65);
  });
});

describe('jsonpath-differences', () => {
  // The other programs were run by hand. The tester follows RFC 9535.
  it('is right about what the standard returns', async () => {
    const doc = /```json\n([\s\S]+?)\n```/.exec(await guide('jsonpath-differences'))?.[1] ?? '';
    const find = (path: string) => {
      const { ok, output } = queryJson(doc, { path }, ctx);
      return ok ? (JSON.parse(output ?? '') as unknown) : 'error';
    };
    expect(find('$.shipments[-1].id')).toEqual(['S-313']);
    expect(find('$.shipments[-1:].id')).toEqual(['S-313']);
    expect(find('$.shipments[(@.length-1)].id')).toBe('error');
    for (const filter of ['?@.weight > 25', '?(@.weight > 25)'])
      expect(find(`$.shipments[${filter}].id`)).toEqual(['S-312', 'S-313']);
    expect(find('$.shipments[?(@.note)].id')).toEqual(['S-313']);
    expect(find('$.shipments[?(@.note != null)].id')).toEqual(['S-311', 'S-312']);
    expect(find('$.shipments[?(@.note && @.note != null)].id')).toEqual([]);
    expect(find('$.nothing')).toEqual([]);
  });
});

describe('html-whitespace', () => {
  // Gaps and layouts were measured by hand in Chromium 159.
  it('is right about what the HTML Formatter moves', async () => {
    const boxes = [
      ...(await guide('html-whitespace')).matchAll(/```html\n(<div class="half">[\s\S]+?)\n```/g),
    ].map((m) => m[1] ?? '');
    expect(boxes).toHaveLength(2);
    expect(formatHtml(boxes[0] ?? '', undefined, ctx).output?.trim()).toBe(boxes[1]);
    const inline = '<li><a href="/a">One</a><a href="/b">Two</a></li>';
    expect(formatHtml(inline, undefined, ctx).output).toContain('One</a><a href="/b">Two');
  });
});

describe('character-count', () => {
  // MySQL, Python, Go, Java and a form field in Chromium 159 were tried by hand.
  it('gives the right four lengths for both emoji', async () => {
    const body = await guide('character-count');
    const row = (label: string) =>
      new RegExp(`^\\| ${label}\\s+\\| (\\d+)\\s+\\| (\\d+)`, 'm').exec(body)?.slice(1).map(Number);
    const emoji = ['\u{1F44D}', '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'];
    for (const e of emoji) expect(body).toContain(e);
    const seen = (t: string) => [...new Intl.Segmenter('en').segment(t)].length;
    expect(row('What you see')).toEqual(emoji.map(seen));
    expect(row('Code points')).toEqual(emoji.map((t) => [...t].length));
    expect(row('UTF-16 units')).toEqual(emoji.map((t) => t.length));
    expect(row('UTF-8 bytes')).toEqual(emoji.map((t) => Buffer.byteLength(t)));
    expect(seen('नमस्ते')).toBe(3);
    expect([...'नमस्ते']).toHaveLength(6);
  });
});

describe('escape-html', () => {
  it('lists the characters that our encoder escapes', async () => {
    const body = await guide('escape-html');
    const rows = [...body.matchAll(/^\| `(.)` \| `(&[^`]+;)` \|/gm)];
    expect(rows).toHaveLength(5);
    for (const [, char = '', entity] of rows)
      expect(encodeHtml(char, undefined, ctx).output).toBe(entity);
    // A scheme with none of the five characters passes through unchanged.
    expect(encodeHtml('javascript:alert(1)', undefined, ctx).output).toBe('javascript:alert(1)');
  });

  it('describes double escaping and names without a semicolon', async () => {
    const once = encodeHtml('<', undefined, ctx).output ?? '';
    const twice = encodeHtml(once, undefined, ctx).output ?? '';
    expect(await guide('escape-html')).toContain(`\`${twice}\``);
    expect(decodeHtml(twice, undefined, ctx).output).toBe('&lt;');
    expect(decodeHtml('&copy=2', undefined, ctx).output).toBe('©=2');
  });
});

describe('fix-xml-errors', () => {
  const messages = (xml: string) =>
    validateXml(xml, undefined, ctx).diagnostics.map((d) => d.message);

  it('shows broken examples and a correct CDATA section', async () => {
    const body = await guide('fix-xml-errors');
    const blocks = [...body.matchAll(/```xml\n([\s\S]*?)\n```/g)].map((m) => m[1] ?? '');
    expect(blocks.map((b) => validateXml(b, undefined, ctx).ok)).toEqual([
      false,
      true,
      false,
      false,
    ]);
  });

  it.each([
    ['<company>Tom & Jerry</company>', 'This & starts an entity that has no ; at the end.'],
    [
      '<order><item>Tea</order></item>',
      'This is </order>, but <item> is the element that is open.',
    ],
    ['<p>&nbsp;</p>', 'XML does not know the entity "&nbsp;".'],
    [
      '\n<?xml version="1.0"?><a/>',
      'The XML declaration must be the very first thing in the document',
    ],
    ['<item>Tea</item>\n<item>Coffee</item>', '<item> is a second root element.'],
    ['<x:a/>', 'The prefix "x" of <x:a> is not declared.'],
  ])('%s gives the quoted message', async (xml, message) => {
    expect(await guide('fix-xml-errors')).toContain(`\`${message}\``);
    expect(messages(xml)[0]).toContain(message);
  });

  it('links each cause in the message table to a section that exists', async () => {
    const body = await guide('fix-xml-errors');
    const ids = [...body.matchAll(/^## (.+)$/gm)].map((m) =>
      (m[1] ?? '').toLowerCase().replaceAll(' ', '-'),
    );
    const links = [...body.matchAll(/\]\(#([^)]+)\)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(5);
    for (const link of links) expect(ids).toContain(link);
  });

  it('is right about names, numbers, attributes and control characters', () => {
    const ok = (xml: string) => validateXml(xml, undefined, ctx).ok;
    expect(ok('<Item>x</item>')).toBe(false);
    expect(messages('<p>a<br>b</p>')[0]).toMatch(/^This is <\/p>, but <br> is the element/);
    expect(ok('<a>&amp;&lt;&gt;&quot;&apos;&#160;</a>')).toBe(true);
    for (const bad of ['<a id=5/>', '<input disabled/>', '<a id="1" id="2"/>', '<a>&#1;</a>'])
      expect(ok(bad), bad).toBe(false);
    for (const good of ['<a id="5"/>', '<input disabled="disabled"/>'])
      expect(ok(good), good).toBe(true);
  });
});

describe('uuid-v4-vs-v7', () => {
  it('reads the date out of the example', async () => {
    const body = await guide('uuid-v4-vs-v7');
    expect(body).toContain('`01a2a1ce-2642-7…`');
    expect(body).toContain('here 23 December 2026');
    expect(new Date(parseInt('01a2a1ce2642', 16)).toISOString()).toMatch(/^2026-12-23/);
  });
});

describe('verify-file-checksum', () => {
  it.each([
    ['hello', '2cf24dba'],
    ['hello\n', '5891b5b5'],
  ])('%j has the checksum in the guide', async (text, start) => {
    expect(await guide('verify-file-checksum')).toContain(`\`${start}\``);
    expect((await hash(text, undefined, ctx)).output).toMatch(new RegExp(`^${start}`));
  });
});

describe('jwt-base64url', () => {
  const PART = 'eyJuYW1lIjoiWm_DqyIsInJvbGUiOiJlZGl0b3IifQ';
  const JSON_TEXT = '{"name":"Zoë","role":"editor"}';

  it('shows the same text in both alphabets', async () => {
    const body = await guide('jwt-base64url');
    const plain = Buffer.from(JSON_TEXT).toString('base64');
    expect(Buffer.from(JSON_TEXT).toString('base64url')).toBe(PART);
    for (const text of [JSON_TEXT, PART, plain]) expect(body).toContain(text);
    for (const [json, encoded] of [
      ['{"sub":"42"}', 'eyJzdWIiOiI0MiJ9'],
      ['{"sub": "42"}', 'eyJzdWIiOiAiNDIifQ'],
    ] as const) {
      expect(Buffer.from(json).toString('base64url')).toBe(encoded);
      expect(body).toContain(`\`${encoded}\``);
    }
  });

  it('is right about which characters cause the difference', () => {
    // Every pair and position of printable ASCII: only three characters, only as the third byte.
    const found = new Set<string>();
    for (let code = 32; code < 127; code++)
      for (const [at, bytes] of [
        [1, [code, 97, 97]],
        [2, [97, code, 97]],
        [3, [97, 97, code]],
      ] as const)
        if (/[-_]/.test(Buffer.from(bytes).toString('base64url')))
          found.add(`${String.fromCharCode(code)}${at}`);
    expect([...found].sort()).toEqual(['>3', '?3', '~3']);
    for (let code = 65; code < 123; code++)
      expect(Buffer.from(`{"${String.fromCharCode(code)}`).toString('base64url')).toMatch(/^eyJ/);
  });

  it('is right about the share of HS256 signatures', () => {
    // 43 characters; the last holds only four bits of data, so it is never 62 or 63.
    expect(1 - (62 / 64) ** 42).toBeCloseTo(0.75, 1);
  });

  it('has a browser function that decodes the example, unlike atob alone', async () => {
    const body = await guide('jwt-base64url');
    const source = /function decodePart[\s\S]*?\n}/.exec(body)?.[0] ?? '';
    const decodePart = runInNewContext(`${source}; decodePart`, {
      atob,
      TextDecoder,
      Uint8Array,
    }) as (part: string) => unknown;
    expect(decodePart(PART)).toMatchObject({ name: 'Zoë', role: 'editor' });
    expect(() => atob(PART)).toThrow(expect.objectContaining({ name: 'InvalidCharacterError' }));
    expect(atob(PART.replace('_', '/'))).toContain('ZoÃ«');
  });

  it('describes our Base64 Decoder correctly', () => {
    const plain = Buffer.from(JSON_TEXT).toString('base64');
    for (const text of [PART, `${PART}==`, plain])
      expect(decodeBase64(text, undefined, { progress: () => undefined }).output).toBe(JSON_TEXT);
    // A part without - or _ looks like plain Base64, and still needs no padding.
    const role = Buffer.from('{"role":"admin"}').toString('base64url');
    expect(role).toMatch(/^[A-Za-z0-9]{22}$/);
    expect(decodeBase64(role, undefined, { progress: () => undefined }).output).toBe(
      '{"role":"admin"}',
    );
  });
});

describe('sql-quotes', () => {
  const codes = (sql: string, dialect: 'mysql' | 'postgresql' | 'tsql' | 'standard') =>
    [formatSql, minifySql].map((tool) => tool(sql, { dialect }, ctx).diagnostics[0]?.code);

  // The database errors were produced by PostgreSQL (PGlite), MySQL 8.0 and SQLite 3.55.
  it('is right about a backslash before a quote', async () => {
    expect(await guide('sql-quotes')).toContain("`'O\\'Brien'`");
    const sql = "SELECT id FROM customers WHERE name = 'O\\'Brien'";
    expect(codes(sql, 'mysql')).toEqual([undefined, undefined]);
    for (const dialect of ['postgresql', 'tsql', 'standard'] as const)
      expect(codes(sql, dialect)).toEqual(['SQL_UNTERMINATED_STRING', 'SQL_UNTERMINATED_STRING']);
  });

  it('describes what the formatter reports', () => {
    for (const dialect of ['mysql', 'postgresql', 'tsql', 'standard'] as const) {
      expect(codes("SELECT 'O''Brien'", dialect)).toEqual([undefined, undefined]);
      expect(codes('SELECT name FROM customers WHERE city = "London"', dialect)[0]).toBeUndefined();
    }
    const [problem] = formatSql("SELECT 'a';\nSELECT 'O'Brien'", undefined, ctx).diagnostics;
    expect(problem).toMatchObject({ code: 'SQL_UNTERMINATED_STRING', line: 2 });
  });
});

describe('css-minify-gzip', () => {
  it('calculates the savings from the measured sizes', async () => {
    const body = await guide('css-minify-gzip');
    const rows = [...body.matchAll(/^\| [\w ,]+ \| ([\d,]+) \| ([\d,]+) \| (\d+)% \|$/gm)];
    expect(rows).toHaveLength(6);
    for (const [row, before = '', after = '', saved] of rows) {
      const [a, b] = [before, after].map((n) => Number(n.replaceAll(',', ''))) as [number, number];
      expect(Math.round((1 - b / a) * 100), row).toBe(Number(saved));
    }
    expect(280_620 - 33_359).toBeCloseTo(247_000, -3);
    expect(33_359 - 30_772).toBeCloseTo(2_600, -2);
  });

  it('is right that the minifier removes comments', () => {
    const css = '/* Card grid */\n.card {\n  color: red;\n}\n';
    expect(minifyCss(css, undefined, ctx).output).not.toContain('Card grid');
  });
});

describe('password-length', () => {
  const POOL = 88;
  const bits = (length: number, pool: number) => length * Math.log2(pool);

  it('gives the bits and times for the set our generator uses', async () => {
    const body = await guide('password-length');
    const made = generatePasswords({ length: 128, count: 100 });
    expect(made.ok && new Set(made.items.join('')).size).toBe(POOL);
    const rows = [...body.matchAll(/^\| (\d+) characters \| (\d+) \|/gm)];
    expect(rows).toHaveLength(4);
    for (const [, length, shown] of rows)
      expect(Math.round(bits(Number(length), POOL))).toBe(Number(shown));
    const hours = (length: number) => POOL ** length / 1e12 / 3600;
    expect(hours(8)).toBeCloseTo(1, 0);
    expect(hours(10) / 8766).toBeCloseTo(1, 0);
    expect(Math.round(hours(12) / 8766 / 1000)).toBe(7);
  });

  it('is right about letters, words and tokens', async () => {
    expect(await guide('password-length')).toContain('Twenty random small letters have 94 bits');
    expect(Math.round(bits(20, 26))).toBe(94);
    expect(6 ** 5).toBe(7776);
    expect(Math.floor(bits(6, 7776))).toBe(77);
    expect(bits(32, 16)).toBe(128);
    expect(bits(22, 64)).toBeGreaterThanOrEqual(128);
    expect(bits(21, 64)).toBeLessThan(128);
    expect('Summer2026!').toHaveLength(11);
  });
});

describe('css-color-formats', () => {
  const rows = (color: string) =>
    Object.fromEntries(
      (convertColor(color).data as ColorData).rows.map((r) => [r.id, r.value]),
    ) as Record<string, string>;

  it('shows one color in four formats', async () => {
    const body = await guide('css-color-formats');
    const values = Object.values(rows('#2563eb'));
    for (const value of values.slice(0, 4)) expect(body).toContain(`\`${value}\``);
    for (const half of [
      '#2563eb80',
      'rgb(37 99 235 / 0.5)',
      'hsl(221.2 83.2% 53.3% / 0.5)',
      'oklch(54.61% 0.2152 262.88 / 0.5)',
      'rgba(37, 99, 235, 0.5)',
    ]) {
      expect(body).toContain(`\`${half}\``);
      expect(Object.values(rows(half))[0]).toBe('#2563eb80');
    }
  });

  it.each([
    ['#ffff00', ['50%)', '96.8% ', '1.07:1']],
    ['#0000ff', ['50%)', '45.2% ', '8.59:1']],
    ['#767676', ['4.54:1']],
    ['#777777', ['4.47:1']],
    ['oklch(70% 0.3 150)', ['#00be58']],
  ])('%s has the values in the guide', async (color, expected) => {
    const body = await guide('css-color-formats');
    expect(body).toContain(`\`${color}\``);
    const text = Object.values(rows(color)).join('\n');
    for (const value of expected) {
      expect(text).toContain(value);
      expect(body).toContain(value.replace(/[) ]$/, ''));
    }
  });

  it('uses shades that sRGB can show', async () => {
    const shades = (await guide('css-color-formats')).match(/(?<=: )oklch\([^)]+\)(?=;)/g) ?? [];
    expect(shades).toHaveLength(3);
    for (const shade of shades)
      expect((convertColor(shade).data as ColorData).notes, shade).toEqual([]);
  });
});

describe('garbled-characters', () => {
  /** What a reader sees when UTF-8 bytes are taken for Windows-1252. */
  const garble = (text: string) => new TextDecoder('windows-1252').decode(Buffer.from(text));

  it('names the right character for each garbled one', async () => {
    const body = await guide('garbled-characters');
    const rows = [...body.matchAll(/^\| `(\S+)` \| (\S+)(?: \([a-z ]+\))? \|$/gm)];
    expect(rows).toHaveLength(10);
    for (const [, seen, was = ''] of rows) expect(garble(was), was).toBe(seen);
    expect(garble('\u00a0')).toBe('Â\u00a0');
    expect(garble('Café – it’s 5 €')).toBe('CafÃ© â€“ itâ€™s 5 â‚¬');
    expect(body).toContain('`CafÃ© â€“ itâ€™s 5 â‚¬`');
    expect(new TextDecoder('macintosh').decode(Buffer.from('é'))).toBe('√©');
    expect(garble(garble('Café'))).toBe('CafÃƒÂ©');
  });

  it('tells damaged text from text that is only shown wrong', async () => {
    const body = await guide('garbled-characters');
    for (const [text, bytes] of [
      ['é', 'c3 a9'],
      ['Ã©', 'c3 83 c2 a9'],
    ] as const) {
      expect(hex(text, { direction: 'to-hex', separator: 'space' }, ctx).output).toBe(bytes);
      expect(body).toContain(`\`${bytes}\``);
    }
  });
});

describe('yaml-multiline-strings', () => {
  const read = (yaml: string) => JSON.parse(fromYaml(yaml, undefined, ctx).output ?? '') as unknown;

  it('gives the text each sign produces', async () => {
    const body = await guide('yaml-multiline-strings');
    const rows = [...body.matchAll(/^\| `text: (\S+)` \| `(.+)` \|$/gm)];
    expect(rows).toHaveLength(4);
    for (const [, sign = '', result = ''] of rows)
      expect(read(`text: ${sign.replace('\\', '')}\n  one\n  two\n`), sign).toEqual({
        text: result.replaceAll('\\n', '\n'),
      });
    expect(read('text: one\n  two\n')).toEqual({ text: 'one two' });
    expect(read('text: |+\n  one\n\nnext: 1\n')).toEqual({ text: 'one\n\n', next: 1 });
  });

  it('describes its examples correctly', async () => {
    const body = await guide('yaml-multiline-strings');
    const blocks = [...body.matchAll(/```yaml\n([\s\S]*?)\n```/g)].map((m) => read(`${m[1]}\n`));
    expect(blocks).toEqual([
      { text: 'one\ntwo\n' },
      { run: 'npm ci npm test\n' },
      { help: 'Usage:\n  run --all\n  run --one\nDone.\n' },
      { code: '  return total\n}\n' },
      { message: 'First line, still the first line.\nSecond line.' },
    ]);
  });

  it('is right about indentation, comments, tabs and our tools', () => {
    expect(fromYaml('text: |\n    code\n  text\n', undefined, ctx).ok).toBe(false);
    expect(read('run: | # note\n  echo # text\n')).toEqual({ run: 'echo # text\n' });
    expect(validateYaml('text: |\n\tone\n', undefined, ctx).diagnostics[0]?.line).toBe(2);
    expect(formatYaml('a: >-\n   one\n   two\n', undefined, ctx).output).toContain('a: >-');
    expect(toYaml('{"a":"one\\ntwo\\n"}', undefined, ctx).output).toContain('a: |');
  });
});

describe('cidr-subnet-sizes', () => {
  const subnet = (text: string) =>
    Object.fromEntries(
      (calculateSubnet(text).data as SubnetData).rows.map((r) => [r.id, r.value]),
    ) as Record<string, string>;

  it('has the masks and counts of the calculator', async () => {
    const body = await guide('cidr-subnet-sizes');
    const rows = [...body.matchAll(/^\| \/(\d+) \| ([\d.]+) \| ([\d,]+) of ([\d,]+) \|$/gm)];
    expect(rows).toHaveLength(19);
    for (const [, prefix, mask, usable, total] of rows)
      expect(subnet(`10.0.0.0/${prefix}`), prefix).toMatchObject({ mask, total, usable });
  });

  it('finds the networks named in the text', () => {
    expect(subnet('192.168.1.100/26').cidr).toBe('192.168.1.64/26');
    expect(subnet('10.0.2.0/22').cidr).toBe('10.0.0.0/22');
    expect(subnet('172.31.255.255/32').type).toContain('Private');
    expect(subnet('172.32.0.1/32').type).toBe('Public');
  });
});

describe('a4-size-in-pixels', () => {
  const MM = {
    A3: [297, 420],
    A4: [210, 297],
    A5: [148, 210],
    'US Letter': [215.9, 279.4],
    'US Legal': [215.9, 355.6],
  };

  it('calculates every size in the table', async () => {
    const body = await guide('a4-size-in-pixels');
    for (const [name, sides] of Object.entries(MM)) {
      const cells = [96, 150, 200, 300].map((dpi) =>
        sides.map((mm) => Math.round((mm / 25.4) * dpi)).join(' × '),
      );
      expect(body).toContain(`| ${name} | ${cells.join(' | ')} |`);
    }
    expect([35, 45].map((mm) => Math.round((mm / 25.4) * 300))).toEqual([413, 531]);
  });

  it('gives the dpi that Images to PDF arrives at', async () => {
    const body = await guide('a4-size-in-pixels');
    const dpi = (width: number, height: number) =>
      (width /
        layoutPage(width, height, { page: 'a4', orientation: 'auto', margin: 'none' }).image
          .width) *
      72;
    // The whole photo has to fit, so it is a little smaller than the page and has more dpi.
    expect(dpi(4032, 3024)).toBeGreaterThan(345);
    expect(Math.round(4032 / (297 / 25.4))).toBe(345);
    expect(body).toContain('about 345 dpi');
    expect(Math.round(dpi(1920, 1080))).toBe(164);
    expect(Math.round(dpi(2000, 1414) / 10)).toBe(17);
    expect(Math.round(4032 / (420 / 25.4))).toBe(244);
  });
});

describe('date-off-by-one-day', () => {
  const inZone = <T>(zone: string, run: () => T): T => {
    const before = process.env.TZ;
    process.env.TZ = zone;
    try {
      return run();
    } finally {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    }
  };

  it('gives the results that New York sees', async () => {
    const body = await guide('date-off-by-one-day');
    const rows = [...body.matchAll(/^\| `([^`]+)` \| March (\d), (\d\d:\d\d) \|$/gm)];
    expect(rows).toHaveLength(5);
    for (const [, text = '', day, time] of rows) {
      const shown = inZone('America/New_York', () => new Date(text).toString());
      expect(shown, text).toContain(`Mar 0${day} 2026 ${time}`);
    }
  });

  it('gives the text of toISOString in three zones', async () => {
    const body = await guide('date-off-by-one-day');
    for (const [name, zone] of [
      ['New York', 'America/New_York'],
      ['Berlin', 'Europe/Berlin'],
      ['Mumbai', 'Asia/Kolkata'],
    ] as const) {
      const text = inZone(zone, () => new Date(2026, 2, 5).toISOString());
      expect(body).toMatch(new RegExp(`${name}: +${text}`));
    }
    const fixed = inZone('America/New_York', () =>
      new Date('2026-03-05').toLocaleDateString('en-US', { timeZone: 'UTC' }),
    );
    expect(fixed).toBe('3/5/2026');
  });
});

describe('invisible-characters', () => {
  it('is right about the bytes and trim()', async () => {
    const body = await guide('invisible-characters');
    const rows = [...body.matchAll(/^\| [\w -]+ \| `([\da-f ]+)` \| (Yes|No) \|$/gm)];
    expect(rows).toHaveLength(8);
    for (const [, bytes = '', removed] of rows) {
      const char = Buffer.from(bytes.replaceAll(' ', ''), 'hex').toString();
      expect([...char], bytes).toHaveLength(1);
      expect(`${char}a${char}`.trim() === 'a', bytes).toBe(removed === 'Yes');
      expect(validate(`{${char}"a":1}`, undefined, ctx).ok).toBe(false);
      expect(validate(`{"a":"x${char}"}`, undefined, ctx).ok).toBe(true);
    }
  });

  it('has patterns that clean a value and keep emoji whole', async () => {
    const body = await guide('invisible-characters');
    const patterns = [...body.matchAll(/\.replace\(\/(\[.+?\])\/g, '( ?)'\)/g)];
    expect(patterns).toHaveLength(2);
    const clean = (text: string) =>
      patterns.reduce((t, [, set = '', by = '']) => t.replace(new RegExp(set, 'g'), by), text);
    expect(clean('\ufeffada\u200b\u00a0b\u00adc\u2060\u200e')).toBe('ada bc');
    expect(clean('👩‍💻')).toBe('👩‍💻');
    expect('👩‍💻'.replace('\u200d', '')).toBe('👩💻');
    expect(hex('ada\u200b', { direction: 'to-hex', separator: 'space' }, ctx).output).toBe(
      '61 64 61 e2 80 8b',
    );
  });
});

describe('inline-images-base64', () => {
  // The photo sizes and loading times were measured by hand in Chromium 159.
  it('gives the right sizes for the icon and the single photo', async () => {
    const body = await guide('inline-images-base64');
    const size = (data: string | Buffer) => gzipSync(data, { level: 9 }).length;
    const svg = readFileSync('public/brand/tab-icon-light.svg');
    const photo = readFileSync('public/examples/compress-original.webp');
    const percent = svg.toString().replace(/[<>#%{}"]/g, encodeURIComponent);
    const shown = (label: string) =>
      Number(new RegExp(`${label} \\| ([\\d,]+) bytes`).exec(body)?.[1]?.replace(',', ''));
    // Other zlib versions may differ by about 1%.
    const near = (a: number, b: number) => expect(Math.abs(a / b - 1)).toBeLessThan(0.02);
    near(size(svg), shown('in the HTML'));
    near(size(percent), shown('Percent-encoded data URI'));
    near(size(svg.toString('base64')), shown('Base64 data URI'));
    expect(body).toContain(`${photo.length.toLocaleString('en')} byte WebP photo`);
    near(size(photo.toString('base64')), 42_704);
  });

  it('shows a CSS rule whose data URI decodes to a valid SVG', async () => {
    const uri = /url\("data:image\/svg\+xml,([^"]+)"\)/.exec(await guide('inline-images-base64'));
    const svg = decodeURIComponent(uri?.[1] ?? '');
    expect(svg).toContain("fill='#b45309'");
    expect(validateXml(svg, undefined, ctx).ok).toBe(true);
  });
});

describe('svg-not-showing', () => {
  const NS = 'xmlns="http://www.w3.org/2000/svg"';

  // How a browser shows each file was seen in Chromium 159.
  it.each([
    `<svg ${NS}><title>Salt & Pepper</title></svg>`,
    `<svg ${NS}><title>a&nbsp;b</title></svg>`,
    `<svg ${NS}><path d="M0 0h24"></svg>`,
    `<svg ${NS}><use xlink:href="#a"/></svg>`,
    `\n<?xml version="1.0"?><svg ${NS}/>`,
    `<!doctype html><svg ${NS}/>`,
  ])('%s is reported by the XML Validator', (svg) => {
    expect(validateXml(svg, undefined, ctx).ok).toBe(false);
  });

  it('sends the reader to the viewer for a missing xmlns', () => {
    const svg = '<svg viewBox="0 0 24 24"><path d="M0 0h24"/></svg>';
    expect(validateXml(svg, undefined, ctx).ok).toBe(true);
    expect(viewSvg(svg, undefined, ctx).output).toContain(NS);
  });
});

describe('csv-excel-leading-zeros', () => {
  it('describes our converters correctly', async () => {
    const body = await guide('csv-excel-leading-zeros');
    const values = [...body.matchAll(/^\| `([^`]+)` \([a-zA-Z ]+\) \|/gm)].map((m) => m[1] ?? '');
    expect(values).toHaveLength(6);
    const json = fromCsv(`a,b,c,d,e,f\n${values.join(',')}\n`, undefined, ctx).output ?? '';
    for (const value of values) expect(json).toContain(value);
    expect(json).toContain('"01234"');
    expect(toCsv('[{"id":7203685477580712345}]', undefined, ctx).output).toContain(
      '7203685477580712345',
    );
  });

  it('keeps every code of the order line as text in Excel', async () => {
    const body = await guide('csv-excel-leading-zeros');
    const rows = [...body.matchAll(/^\| [^|`]+ \| `(\d+)` \| [^|]+ \| `(\d+)` \|$/gm)];
    expect(rows).toHaveLength(5);
    for (const [, inFile, inWorkbook] of rows) expect(inWorkbook).toBe(inFile);
    const codes = rows.map((row) => row[1] ?? '');
    const sheet = toExcel(`a,b,c,d,e\n${codes.join(',')}\n`, undefined, ctx);
    const kept = sheet.diagnostics.find((d) => d.code === 'XLSX_KEPT_AS_TEXT');
    expect(kept?.message).toMatch(/^5 values/);
  });
});

describe('csv-to-excel-converters-compared', () => {
  it('is right about what our converter does with the test file', async () => {
    const body = await guide('csv-to-excel-converters-compared');
    const csv = /```csv\n([\s\S]*?)\n```/.exec(body)?.[1] ?? '';
    const sheet = toExcel(`${csv}\n`, undefined, ctx);
    const kept = sheet.diagnostics.find((d) => d.code === 'XLSX_KEPT_AS_TEXT');
    // Every column but the quantity and the price.
    expect(kept?.message).toMatch(/^7 values/);
  });
});

describe('markdown-line-breaks', () => {
  const html = (text: string) => renderMarkdown(text, undefined, ctx).output ?? '';

  it('is right about breaks', async () => {
    const body = await guide('markdown-line-breaks');
    for (const text of ['one  \ntwo', 'one\\\ntwo', 'one<br>two'])
      expect(html(text), text).toMatch(/one<br \/>\n?two/);
    expect(html('one\ntwo')).toBe('<p>one\ntwo</p>\n');
    const blocks = [...body.matchAll(/```md\n([\s\S]*?)\n```/g)].map((m) => html(m[1] ?? ''));
    expect(blocks).toHaveLength(4);
    expect(blocks[0]).toContain('Pack 4<br />');
    expect(blocks[1]).toMatch(/<td>9:00 to 12:00<br \/>14:00 to 18:00<\/td>/);
    expect(blocks[2]?.match(/<li>/g)).toHaveLength(2);
    expect(blocks[3]?.match(/<li>/g)).toHaveLength(2);
  });

  it('is right about list paragraphs and headings', () => {
    expect(html('1. one\n\ntwo\n2. three')).toContain('<p>two\n2. three</p>');
    expect(html('1. one\n\n    two\n2. three').match(/<li>/g)).toHaveLength(2);
    expect(html('#Title')).toBe('<p>#Title</p>\n');
  });
});

describe('json-lines', () => {
  const LINES = '{"id":1,"event":"view"}\n{"id":2,"event":"buy"}\n';

  it('quotes the message of V8 for the second line', async () => {
    expect(await guide('json-lines')).toContain(LINES.trim());
    const message = parseError('{"id":1}\n{"id":2}\n');
    expect(message).toContain('Unexpected non-whitespace character after JSON at position 9');
  });

  it('names tools that read it', () => {
    expect(view(LINES, undefined, ctx).output).toContain('$[1].event');
    expect(toCsv(LINES, undefined, ctx).output).toBe('id,event\n1,view\n2,buy');
    expect(validate(LINES, undefined, ctx).ok).toBe(true);
    const spaced = '{ "id": 1 }\n{ "id": 2 }\n';
    expect(minify(spaced, undefined, ctx).output).toBe('{"id":1}\n{"id":2}');
  });
});

describe('regex-different-languages', () => {
  const compiles = (source: string) => {
    try {
      new RegExp(source);
      return true;
    } catch {
      return false;
    }
  };

  // Python 3.13, Go 1.27, PHP 8.3 and Java 21 were run by hand; this checks the JavaScript column.
  it('lists the patterns that JavaScript refuses', async () => {
    const body = await guide('regex-different-languages');
    const rows = [...body.matchAll(/^\| `(.+?)` \| ((?:Python|JavaScript|Go).*) \|$/gm)].filter(
      ([, , languages]) => !languages?.includes('`'),
    );
    expect(rows).toHaveLength(7);
    for (const [, source = '', languages = ''] of rows)
      expect(compiles(source), source).toBe(!languages.includes('JavaScript'));
  });

  it('is right about what JavaScript finds', () => {
    expect(/\d/.test('٣')).toBe(false);
    expect(/\w/.test('é')).toBe(false);
    expect(new RegExp('\\p{L}').test('é')).toBe(false);
    expect(/\p{L}/u.test('é')).toBe(true);
    expect(/^[a-z]+$/.test('ada\n')).toBe(false);
  });
});

describe('line-endings-crlf-lf', () => {
  it('describes our tools correctly', () => {
    expect(hex('a\r\n', { direction: 'to-hex', separator: 'space' }, ctx).output).toBe('61 0d 0a');
    const same = diffText(JSON.stringify({ left: 'a\r\nb\r\n', right: 'a\nb\n' }), undefined, ctx);
    expect(same.ok).toBe(true);
    expect(same.output).not.toMatch(/^[-+]/m);
  });
});

describe('print-pdf-booklet', () => {
  it('lists the order and the sizes that the tool makes', async () => {
    const body = await guide('print-pdf-booklet');
    const rows = body.split('\n').filter((line) => /^\| \d \| (Front|Back)/.test(line));
    const cells = rows.map((row) => row.split('|').map((cell) => cell.trim()));
    const order = (count: number) => planSheets(count, 'booklet').map((pages) => pages.join(', '));
    expect(cells.map((row) => row[3]).filter(Boolean)).toEqual(order(8));
    expect(cells.map((row) => row[4])).toEqual(order(12));
    // Ten pages: the back cover and the page inside it stay empty.
    expect(planSheets(10, 'booklet').slice(0, 2)).toEqual([
      [0, 1],
      [2, 0],
    ]);
    const sizes = [
      ['a4', 'a4'],
      ['letter', 'letter'],
      ['a4', 'a3'],
    ] as const;
    for (const [from, paper] of sizes) {
      const { width, height } = PAPERS[from];
      const [cell] = layoutSheet(
        { kind: 'booklet', paper, isDown: false },
        { width, height },
      ).cells;
      const scale = Math.min((cell?.width ?? 0) / width, (cell?.height ?? 0) / height);
      const points = Number((12 * scale).toFixed(1));
      expect(body).toContain(`| ${Math.round(scale * 100)}% | ${points} pt |`);
    }
  });
});

describe('bcrypt-72-bytes', () => {
  // The libraries and the times were tested on one server.
  it('counts bytes rightly', async () => {
    const body = await guide('bcrypt-72-bytes');
    const bytes = (text: string) => new TextEncoder().encode(text).length;
    expect(['a', 'ü', '密', '😀'].map(bytes)).toEqual([1, 2, 3, 4]);
    expect(bytes('👩‍👩‍👧')).toBe(18);
    expect(body).toContain('A family emoji made of three people takes 18, so four of them');
    expect(btoa('x'.repeat(48))).toHaveLength(64); // SHA-384 has 48 bytes
  });
});

describe('upload-size-limits', () => {
  it('names shapes that keep the proportions of the form, and counts a KB as our tools do', async () => {
    const text = (await getEntry('guides', 'upload-size-limits'))?.body ?? '';
    expect(text).toContain('Portrait | 400 × 460 |');
    expect(400 / 460).toBeCloseTo(200 / 230, 5);
    expect(text).toContain('Signature | 560 × 240 |');
    expect(560 / 240).toBeCloseTo(140 / 60, 5);
    expect(text).toContain('Our tools use 1,000');
    expect(KILOBYTE).toBe(1000);
  });
});

describe('compress-video-for-email', () => {
  it('lists the picture sizes that the compressor chooses for 14 MB', async () => {
    const body = await guide('compress-video-for-email');
    const video = { width: 1920, height: 1080, size: 400_000_000 };
    for (const [label, seconds, width] of [
      ['30 seconds', 30, 1920],
      ['1 minute', 60, 1280],
      ['2 minutes', 120, 854],
      ['3 minutes', 180, 854],
      ['5 minutes', 300, 640],
      ['10 minutes', 600, 640],
    ] as const) {
      const plan = planVideo('compress', { ...video, duration: seconds }, { target: 14 });
      if ('code' in plan) throw new Error(plan.code);
      expect(plan.width).toBe(width);
      expect(body).toMatch(new RegExp(`\\| ${label} +\\| ${plan.width} × ${plan.height} +\\|`));
    }
    expect(planVideo('compress', { ...video, duration: 1200 }, { target: 14 })).toHaveProperty(
      'code',
    );
    expect(body).toMatch(/\| 20 minutes +\| Refused/);
  });

  it('gives sums for email and ffmpeg that are right', async () => {
    const body = await guide('compress-video-for-email');
    expect(btoa('x'.repeat(57))).toHaveLength(76);
    expect(body).toContain('grows by about 37%');
    expect(78 / 57).toBeCloseTo(1.37, 2);
    expect(body).toContain('about 19 MB inside the message');
    expect(Math.round((14 * 78) / 57)).toBe(19);
    expect(body).toContain('For 14 MB and 165 seconds that gives about 550');
    expect(Math.abs((14 * 7600) / 165 - 96 - 550)).toBeLessThan(5);
  });
});

describe('zip-not-smaller', () => {
  it('is right that a photo grows by the 118 bytes of the ZIP and repeated text shrinks', async () => {
    expect(await guide('zip-not-smaller')).toContain('even grew by 118 bytes');
    const zipped = (name: string, bytes: Uint8Array) =>
      buildZip([{ name, bytes, packed: new Uint8Array(deflateRawSync(bytes)) }], new Date()).reduce(
        (sum, part) => sum + part.length,
        0,
      );
    const photo = new Uint8Array(readFileSync('public/examples/compress-original.webp'));
    expect(zipped('coffee.jpg', photo)).toBe(photo.length + 118);
    const text = new TextEncoder().encode('{"customer": "Asha"},\n'.repeat(20_000));
    expect(zipped('a.json', text)).toBeLessThan(text.length / 50);
  });
});

describe('white-background-logo', () => {
  it('leaves almost-white pixels and enclosed areas unless told otherwise', async () => {
    expect(await guide('white-background-logo')).toContain('Similar shades at 12%');
    // Seven pixels in a row, three times: white, almost white, green, white hole, green, …
    const line = [255, 250, 0, 255, 0, 250, 255];
    const solid = [255, 250, 0, 0, 0, 250, 255];
    const picture = () =>
      new Uint8ClampedArray([solid, line, solid].flat().flatMap((v) => [v, v, v, 255]));
    const gone = (tolerance: number, everywhere: boolean) =>
      removeColor(picture(), 7, 3, { color: [255, 255, 255], tolerance, everywhere });
    expect(gone(0, false)).toBe(6);
    expect(gone(12, false)).toBe(12);
    expect(gone(12, true)).toBe(13);
  });
});

describe('csv-too-large-for-excel', () => {
  it('describes the splitter as it is, and adds up the rows', async () => {
    const body = await guide('csv-too-large-for-excel');
    expect(body).toContain('for files up to 100 MB');
    expect(CSV_SPLIT_HARD_BYTES).toBe(100_000_000);
    const split = splitCsv('id,zip\n1,"two\nlines"\n2,01234', { rows: 1 }, ctx);
    const text = new TextDecoder('latin1').decode((split.data as { bytes: Uint8Array }).bytes);
    expect(split.ok && split.output).toContain('2 CSV files');
    expect(text).toContain('part-2.csv');
    expect(2 ** 20).toBe(1_048_576);
    expect(body).toContain('1,048,575 rows of data and the header');
    expect(20_000_000 / 50).toBe(400_000);
    expect(body).toContain('With 50 columns, they are 400,000');
  });
});

describe('the sentence that leads from a guide to its tool', () => {
  /** Guides whose reader has something to paste or open (AEO.md §4), with the tool they name. */
  const FIRST_TOOL: Record<string, string> = {
    'a4-size-in-pixels': 'image-resizer',
    'base64-is-not-encryption': 'base64-decoder',
    'bcrypt-72-bytes': 'bcrypt-generator',
    'cidr-subnet-sizes': 'subnet-calculator',
    'compress-video-for-email': 'compress-video',
    'css-color-formats': 'color-converter',
    'csv-excel-leading-zeros': 'csv-to-excel',
    'csv-too-large-for-excel': 'csv-splitter',
    'curl-mistakes': 'curl-converter',
    'date-off-by-one-day': 'unix-timestamp-converter',
    'escape-html': 'html-entity-encoder',
    'fix-xml-errors': 'xml-validator',
    'gif-file-size': 'gif-compressor',
    'image-formats': 'image-converter',
    'inline-images-base64': 'image-to-base64',
    'invisible-characters': 'invisible-character-detector',
    'json-lines': 'jsonl-viewer',
    'json-vs-yaml': 'json-to-yaml',
    'jsonpath-differences': 'jsonpath-tester',
    'jwt-base64url': 'jwt-decoder',
    'naming-styles': 'case-converter',
    'pdf-file-size': 'compress-pdf',
    'qr-code-logo-size': 'qr-code-generator',
    'read-cron-expressions': 'cron-expression-parser',
    'regex-different-languages': 'regex-tester',
    'sql-quotes': 'sql-formatter',
    'unix-timestamps': 'unix-timestamp-converter',
    'url-encoding': 'url-encoder',
    'uuid-v4-vs-v7': 'uuid-generator',
    'white-background-logo': 'make-background-transparent',
    'zip-not-smaller': 'zip-maker',
  };

  it.each(Object.entries(FIRST_TOOL))('%s names %s before its first heading', async (id, tool) => {
    const [opening = ''] = (await guide(id)).split(/^## /m);
    expect(/\]\(\/(?!guides\/)([a-z0-9-]+)\)/.exec(opening)?.[1]).toBe(tool);
  });

  it('is true for bcrypt, CSV to Excel and JSON Lines', () => {
    const data = { prefix: '2b', cost: 4, salt: new Uint8Array(16).fill(7) } as const;
    const codes = (length: number) =>
      hashPassword('x'.repeat(length), data, ctx).diagnostics.map((d) => d.code);
    expect(codes(72)).not.toContain('BCRYPT_LONG_PASSWORD');
    expect(codes(73)).toContain('BCRYPT_LONG_PASSWORD');

    const sheet = toExcel('zip,id\n01234,7203685477580712345', undefined, ctx);
    const kept = sheet.diagnostics.find((d) => d.code === 'XLSX_KEPT_AS_TEXT');
    expect(kept?.message).toMatch(/\b2\b/);

    const lines = viewLines('{"id":1}\n{"id":2,}', undefined, ctx).data as JsonlData;
    expect(lines.records.map((r) => r.line)).toEqual([1, 2]);
    expect(lines.invalid).toBe(1);
  });
});
