import { readFileSync, readdirSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { engine, JSON_MINIFIER_ERROR_CODES, JSON_MINIFIER_WARNING_CODES } from './index';
import { decodeUtf8 } from '../../workspace/files';
import { utf8ByteLength } from '../../workspace/utf8';

const directory = 'tests/fixtures/json-suite/test_parsing';
const rejectedImplementationCases =
  /invalid_utf-8|iso_latin_1|lone_utf8|not_in_unicode_range|overlong_sequence|truncated-utf-8|UTF-16LE|UTF-8_invalid|utf16[BL]E_no_BOM|UTF8_surrogate_U/;
describe('JSONTestSuite', () => {
  for (const file of readdirSync(directory)) {
    it(file, () => {
      const decoded = decodeUtf8(readFileSync(directory + '/' + file));
      const accepted =
        file.startsWith('y_') || (file.startsWith('i_') && !rejectedImplementationCases.test(file));
      const result = decoded.ok ? engine(decoded.text) : decoded;
      expect(result.ok).toBe(accepted);
      if (decoded.ok && result.ok && 'output' in result)
        expect(JSON.parse(result.output ?? '')).toEqual(JSON.parse(decoded.text));
    });
  }
});
it('preserves every raw token, including duplicate names', () => {
  const raw = String.raw`{ "a" : -0 , "\u0061" : 123456789012345678901 , "é" : [" a  b ", 1.00E+1111, "\/"] }`;
  const r = engine(raw);
  expect(r.output).toBe(
    String.raw`{"a":-0,"\u0061":123456789012345678901,"é":[" a  b ",1.00E+1111,"\/"]}`,
  );
  expect(r.diagnostics[0]?.code).toBe('JSON_DUPLICATE_KEY');
});
it('handles 100,000 nested arrays without recursion', () => {
  const input = '['.repeat(100000) + '0' + ']'.repeat(100000);
  expect(engine(input).output).toBe(input);
});
it('preserves generated token sequences under whitespace insertion and repeated processing', () => {
  let seed = 623;
  const pick = (n: number) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed % n;
  };
  const values = ['true', '1e-400', 'null', '9007199254740993', '" a b "', '-0', '"é"'];
  for (let n = 0; n < 800; n++) {
    const tokens = Array.from(
      { length: 1 + pick(16) },
      () => values[pick(values.length)] ?? 'true',
    );
    const expected = '[' + tokens.join(',') + ']';
    const source = '[ ' + tokens.join([' , ', '\t,\r\n', '\n,'][pick(3)]) + ' ]';
    expect(engine(source).output).toBe(expected);
    expect(engine(expected).output).toBe(expected);
  }
});
it('locates trailing commas and offers only an explicit edit', () => {
  const r = engine('{\r\n"😀":1,\r\n}');
  expect(r.diagnostics[0]).toMatchObject({
    code: 'JSON_TRAILING_COMMA',
    line: 2,
    column: 6,
    offset: 9,
  });
});

it('refuses deeper inputs at the first excess delimiter', () => {
  expect(engine('['.repeat(100001)).diagnostics[0]).toMatchObject({
    code: 'INPUT_TOO_DEEP',
    offset: 100000,
  });
});
it('reports invalid raw surrogates and accepts escaped or paired surrogates', () => {
  expect(engine('"' + String.fromCharCode(0xd800) + '"').diagnostics[0]?.code).toBe(
    'INPUT_INVALID_UNICODE',
  );
  expect(engine('"😀"').output).toBe('"😀"');
  expect(engine(String.raw`"\uD800"`).output).toBe(String.raw`"\uD800"`);
});

it('preserves top-level scalars, BOM removal, U+2028/2029 inside strings, and string whitespace', () => {
  for (const scalar of ['true', 'false', 'null', '0', '-0', '1e-400', '"  hello\\t\\n  "']) {
    expect(engine(` \t\r\n${scalar}\n `).output).toBe(scalar);
  }
  expect(engine('\uFEFF { "a" : "x\u2028\u2029y" } ').output).toBe('{"a":"x\u2028\u2029y"}');
  expect(engine('[\u00a01]').diagnostics[0]?.code).toBe('JSON_UNEXPECTED_CHARACTER');
  expect(engine('[\u20281]').diagnostics[0]?.code).toBe('JSON_UNEXPECTED_CHARACTER');
});

it('reports every documented error code with accurate line/column/offset', () => {
  const cases: Array<[string, string, number, number, number]> = [
    ['{"a": @}', 'JSON_UNEXPECTED_CHARACTER', 1, 7, 6],
    ['{"a": [1, 2', 'JSON_UNEXPECTED_END', 1, 12, 11],
    ['{"a": 1,}', 'JSON_TRAILING_COMMA', 1, 8, 7],
    ['[1 2]', 'JSON_MISSING_COMMA', 1, 4, 3],
    ['{"a" 1}', 'JSON_MISSING_COLON', 1, 6, 5],
    ['{a: 1}', 'JSON_EXPECTED_KEY', 1, 2, 1],
    ["{'a': 1}", 'JSON_EXPECTED_KEY', 1, 2, 1],
    ['01', 'JSON_INVALID_NUMBER', 1, 2, 1],
    ['+1', 'JSON_INVALID_NUMBER', 1, 1, 0],
    ['.5', 'JSON_INVALID_NUMBER', 1, 1, 0],
    ['NaN', 'JSON_INVALID_NUMBER', 1, 1, 0],
    ['Infinity', 'JSON_INVALID_NUMBER', 1, 1, 0],
    ['"\\q"', 'JSON_INVALID_ESCAPE', 1, 2, 1],
    ['"\\u123"', 'JSON_INVALID_ESCAPE', 1, 2, 1],
    ['"a\nb"', 'JSON_CONTROL_CHARACTER_IN_STRING', 1, 3, 2],
    ['"unterminated', 'JSON_UNTERMINATED_STRING', 1, 14, 13],
    ['// comment\n{}', 'JSON_COMMENT_NOT_ALLOWED', 1, 1, 0],
    ['/* comment */{}', 'JSON_COMMENT_NOT_ALLOWED', 1, 1, 0],
    ['{} {}', 'JSON_TRAILING_CONTENT', 1, 4, 3],
    ['"' + String.fromCharCode(0xdc00) + '"', 'INPUT_INVALID_UNICODE', 1, 2, 1],
    ['['.repeat(100001), 'INPUT_TOO_DEEP', 1, 100001, 100000],
  ];
  for (const [input, code, line, column, offset] of cases) {
    const res = engine(input);
    expect(res.ok, input).toBe(false);
    expect(res.diagnostics[0], input).toMatchObject({
      severity: 'error',
      code,
      line,
      column,
      offset,
    });
  }
  const several = engine('{\n"a":1}\n{"b":2}');
  expect(several.diagnostics[0]).toMatchObject({
    code: 'JSON_TRAILING_CONTENT',
    line: 3,
    column: 1,
  });
  expect(several.diagnostics[0]?.message).toContain('several values');
});

it('satisfies nested property invariants (no unquoted whitespace, idempotence, parse equivalence, UTF-8 length)', () => {
  let seed = 1337;
  const next = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)] as T;
  const wsTokens = ['', ' ', '\t', '\n', '\r\n', '  \t\n '];
  const strings = ['"a"', '" a  b "', '"\\t\\n\\/"', '"é😀"', '"\\u0041"', '""'];
  const numbers = ['0', '-0', '42', '-12.340', '1e+5', '2.5E-2'];
  const scalars = [...strings, ...numbers, 'true', 'false', 'null'];

  function gen(depth: number): { pretty: string; min: string } {
    if (depth >= 3 || next() < 0.45) {
      const s = pick(scalars);
      return { pretty: s, min: s };
    }
    if (next() < 0.5) {
      const len = Math.floor(next() * 4);
      const items = Array.from({ length: len }, () => gen(depth + 1));
      return {
        pretty: `[${pick(wsTokens)}${items.map((x) => `${pick(wsTokens)}${x.pretty}${pick(wsTokens)}`).join(',')}${pick(wsTokens)}]`,
        min: `[${items.map((x) => x.min).join(',')}]`,
      };
    }
    const len = Math.floor(next() * 4);
    const used = new Set<string>();
    const pairs: Array<{ key: string; val: { pretty: string; min: string } }> = [];
    for (let k = 0; k < len; k++) {
      const key = `"k${k}_${Math.floor(next() * 100)}"`;
      if (used.has(key)) continue;
      used.add(key);
      pairs.push({ key, val: gen(depth + 1) });
    }
    return {
      pretty: `{${pick(wsTokens)}${pairs
        .map(
          (p) =>
            `${pick(wsTokens)}${p.key}${pick(wsTokens)}:${pick(wsTokens)}${p.val.pretty}${pick(wsTokens)}`,
        )
        .join(',')}${pick(wsTokens)}}`,
      min: `{${pairs.map((p) => `${p.key}:${p.val.min}`).join(',')}}`,
    };
  }

  for (let i = 0; i < 400; i++) {
    const { pretty, min } = gen(0);
    const wrapped = `${pick(wsTokens)}${pretty}${pick(wsTokens)}`;
    const res = engine(wrapped);
    expect(res.ok, wrapped).toBe(true);
    expect(res.output).toBe(min);
    expect(engine(res.output ?? '').output).toBe(res.output);
    expect(JSON.parse(res.output ?? '')).toEqual(JSON.parse(wrapped));
    expect(utf8ByteLength(wrapped)).toBe(new TextEncoder().encode(wrapped).length);
  }
});

it('documents every engine, warning, and file error code in json-minifier.md', () => {
  const doc = readFileSync('src/content/tools/json-minifier.md', 'utf8');
  const errorRefSection = doc.match(/errorReference:\r?\n([\s\S]*?)\r?\nfaq:/)?.[1] ?? '';
  for (const code of [
    ...JSON_MINIFIER_ERROR_CODES,
    ...JSON_MINIFIER_WARNING_CODES,
    'INPUT_INVALID_UTF8',
    'INPUT_TOO_LARGE',
  ]) {
    expect(errorRefSection, `missing ${code} in json-minifier.md errorReference`).toContain(code);
  }
  const examplesMatch = doc.match(/examples:\r?\n([\s\S]*?)\r?\nerrorReference:/);
  expect(examplesMatch).not.toBeNull();
});
