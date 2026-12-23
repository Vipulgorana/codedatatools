/** Statements in the guides that an engine can check. Each quoted text must still be in the guide. */
import { getEntry } from 'astro:content';
import { describe, expect, it } from 'vitest';
import { parseCronExpression, type CronParseData } from '../../src/engines/cron-parse';
import { engine as diff } from '../../src/engines/json-diff';
import { engine as escape } from '../../src/engines/json-escape';
import { engine as format } from '../../src/engines/json-format';
import { engine as minify } from '../../src/engines/json-minify';
import { engine as toCsv } from '../../src/engines/json-to-csv';
import { engine as toTypeScript } from '../../src/engines/json-to-typescript';
import { engine as toYaml } from '../../src/engines/json-to-yaml';
import { engine as fromYaml } from '../../src/engines/yaml-to-json';
import { engine as validate } from '../../src/engines/json-validate';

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
    ['Unexpected non-whitespace character after JSON', '{"id":1}\n{"id":2}'],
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

  it('keeps strings as strings when converting to YAML', () => {
    const json = '{"a":"1.10","b":"yes","c":"012"}';
    expect(read(toYaml(json, undefined, ctx).output ?? '')).toEqual(JSON.parse(json));
  });
});
