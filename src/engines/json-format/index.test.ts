import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  engine,
  FORMAT_MAX_DEPTH,
  FORMAT_MAX_OUTPUT_BYTES,
  JSON_FORMATTER_ERROR_CODES,
  JSON_FORMATTER_WARNING_CODES,
  type IndentChoice,
} from './index';
import { engine as minify } from '../json-minify';
import { decodeUtf8 } from '../../workspace/files';
import { utf8ByteLength } from '../../workspace/utf8';

const directory = 'tests/fixtures/json-suite/test_parsing';
const rejectedImplementationCases =
  /invalid_utf-8|iso_latin_1|lone_utf8|not_in_unicode_range|overlong_sequence|truncated-utf-8|UTF-16LE|UTF-8_invalid|utf16[BL]E_no_BOM|UTF8_surrogate_U/;

describe('JSONTestSuite (formatter)', () => {
  for (const file of readdirSync(directory)) {
    it(file, () => {
      const decoded = decodeUtf8(readFileSync(directory + '/' + file));
      const accepted =
        file.startsWith('y_') || (file.startsWith('i_') && !rejectedImplementationCases.test(file));
      const result = decoded.ok ? engine(decoded.text) : decoded;
      expect(result.ok).toBe(accepted);
      if (decoded.ok && result.ok && 'output' in result && result.output !== undefined) {
        expect(JSON.parse(result.output)).toEqual(JSON.parse(decoded.text));
        expect(minify(result.output).output).toBe(minify(decoded.text).output);
      }
    });
  }
});

it('formats 2-space (default), 4-space and tab indentation deterministically and keeps empty containers inline', () => {
  const input = '{"emptyObj":{},"emptyArr":[],"nested":{"b":[true,false,null],"a":1}}';
  expect(engine(input).output).toBe(
    '{\n  "emptyObj": {},\n  "emptyArr": [],\n  "nested": {\n    "b": [\n      true,\n      false,\n      null\n    ],\n    "a": 1\n  }\n}',
  );
  expect(engine(input, { indent: '4' }).output).toBe(
    '{\n    "emptyObj": {},\n    "emptyArr": [],\n    "nested": {\n        "b": [\n            true,\n            false,\n            null\n        ],\n        "a": 1\n    }\n}',
  );
  expect(engine(input, { indent: 'tab' }).output).toBe(
    '{\n\t"emptyObj": {},\n\t"emptyArr": [],\n\t"nested": {\n\t\t"b": [\n\t\t\ttrue,\n\t\t\tfalse,\n\t\t\tnull\n\t\t],\n\t\t"a": 1\n\t}\n}',
  );
});

it('is idempotent across all indentation choices and falls back safely to 2 spaces', () => {
  const sample = '{"z":[1,{"k":"  a\\n\\tb  ","empty":[]},-0,1.00],"10":"x","2":"y"}';
  for (const indent of ['2', '4', 'tab'] as const) {
    const first = engine(sample, { indent });
    expect(first.ok).toBe(true);
    const second = engine(first.output ?? '', { indent });
    expect(second.output).toBe(first.output);
  }
  expect(engine(sample, { indent: 'unexpected' }).output).toBe(
    engine(sample, { indent: '2' }).output,
  );
});

it('preserves raw numbers, duplicate keys with warnings, member order, escapes and string whitespace', () => {
  const raw = String.raw`{ "a" : -0 , "\u0061" : 123456789012345678901 , "é" : [" a  b ", 1.00E+1111, "\/"] }`;
  const r = engine(raw, { indent: '2' });
  expect(r.ok).toBe(true);
  expect(r.output).toBe(
    '{\n  "a": -0,\n  "\\u0061": 123456789012345678901,\n  "é": [\n    " a  b ",\n    1.00E+1111,\n    "\\/"\n  ]\n}',
  );
  expect(r.diagnostics).toHaveLength(1);
  expect(r.diagnostics[0]).toMatchObject({ severity: 'warning', code: 'JSON_DUPLICATE_KEY' });
  expect(minify(r.output ?? '').output).toBe(minify(raw).output);
});

it('handles top-level scalars, BOM removal, U+2028/2029 inside strings and non-standard outer whitespace', () => {
  for (const scalar of ['true', 'false', 'null', '0', '-0', '1e-400', '"  hello\\t\\n  "']) {
    expect(engine(` \t\r\n${scalar}\n `).output).toBe(scalar);
  }
  expect(engine('\uFEFF{"a":"x\u2028\u2029y"}').output).toBe('{\n  "a": "x\u2028\u2029y"\n}');
  expect(engine('[\u00a01]').diagnostics[0]?.code).toBe('JSON_UNEXPECTED_CHARACTER');
});

it('reports all syntax error codes with 1-based line, code-point column and trailing-comma fix', () => {
  const trailing = engine('{\r\n"😀":1,\r\n}');
  expect(trailing.diagnostics[0]).toMatchObject({
    code: 'JSON_TRAILING_COMMA',
    line: 2,
    column: 6,
    offset: 9,
    fix: { label: 'Remove trailing comma', edits: [{ from: 9, to: 10, insert: '' }] },
  });

  const cases: Array<[string, string, number, number]> = [
    ['{"a": @}', 'JSON_UNEXPECTED_CHARACTER', 1, 7],
    ['{"a": [1, 2', 'JSON_UNEXPECTED_END', 1, 12],
    ['[1 2]', 'JSON_MISSING_COMMA', 1, 4],
    ['{"a" 1}', 'JSON_MISSING_COLON', 1, 6],
    ['{a: 1}', 'JSON_EXPECTED_KEY', 1, 2],
    ["{'a': 1}", 'JSON_EXPECTED_KEY', 1, 2],
    ['01', 'JSON_INVALID_NUMBER', 1, 2],
    ['+1', 'JSON_INVALID_NUMBER', 1, 1],
    ['.5', 'JSON_INVALID_NUMBER', 1, 1],
    ['NaN', 'JSON_INVALID_NUMBER', 1, 1],
    ['Infinity', 'JSON_INVALID_NUMBER', 1, 1],
    ['"\\q"', 'JSON_INVALID_ESCAPE', 1, 2],
    ['"a\nb"', 'JSON_CONTROL_CHARACTER_IN_STRING', 1, 3],
    ['"unterminated', 'JSON_UNTERMINATED_STRING', 1, 14],
    ['// comment\n{}', 'JSON_COMMENT_NOT_ALLOWED', 1, 1],
    ['{} {}', 'JSON_TRAILING_CONTENT', 1, 4],
    ['"' + String.fromCharCode(0xd800) + '"', 'INPUT_INVALID_UNICODE', 1, 2],
  ];
  for (const [input, code, line, column] of cases) {
    const res = engine(input);
    expect(res.ok, input).toBe(false);
    expect(res.diagnostics[0], input).toMatchObject({ severity: 'error', code, line, column });
  }
  const several = engine('{\n"a":1}\n{"b":2}');
  expect(several.diagnostics[0]).toMatchObject({
    code: 'JSON_TRAILING_CONTENT',
    line: 3,
    column: 1,
  });
  expect(several.diagnostics[0]?.message).toContain('several values');
});

it('enforces formatter nesting limit before exponential indentation expansion', () => {
  const safe = '['.repeat(FORMAT_MAX_DEPTH) + ']'.repeat(FORMAT_MAX_DEPTH);
  expect(engine(safe, { indent: 'tab' }).ok).toBe(true);

  const tooDeep = '['.repeat(FORMAT_MAX_DEPTH + 1) + ']'.repeat(FORMAT_MAX_DEPTH + 1);
  expect(engine(tooDeep, { indent: 'tab' }).diagnostics[0]).toMatchObject({
    code: 'INPUT_TOO_DEEP',
    offset: FORMAT_MAX_DEPTH,
  });
});

it('rejects compact expanding JSON when formatted output exceeds 200 MB before excessive allocation', () => {
  // Each of the 41,000 zeros sits 1,250 levels deep, behind 5,000 spaces.
  const nested = '['.repeat(1250) + '0,'.repeat(41_000) + '0' + ']'.repeat(1250);
  const deepExpand = engine(nested, { indent: '4' });
  expect(deepExpand.ok).toBe(false);
  expect(deepExpand.diagnostics[0]?.code).toBe('OUTPUT_TOO_LARGE');

  // A result of 50 million pieces still fits into one text.
  expect(engine('[' + '1,'.repeat(20_000_000) + '1]', { indent: '2' }).output?.length).toBe(
    20_000_001 * 5 + 2,
  );

  // A flat array of single digits grows 2.5 times: from 82 MB to more than 200 MB.
  const manyNumbers = '[' + '1,'.repeat(41_000_000) + '1]';
  const flatExpand = engine(manyNumbers, { indent: '2' });
  expect(flatExpand.ok).toBe(false);
  expect(flatExpand.diagnostics[0]?.code).toBe('OUTPUT_TOO_LARGE');
  expect(FORMAT_MAX_OUTPUT_BYTES).toBe(200_000_000);
}, 60_000);

it('satisfies nested property invariants (idempotence, minify round-trip, JSON.parse equality, UTF-8 length)', () => {
  let seed = 9001;
  const next = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)] as T;
  const scalars = [
    '"a"',
    '" a  b "',
    '"\\t\\n\\/"',
    '"é😀"',
    '"\\u0041"',
    '""',
    '0',
    '-0',
    '1.00',
    '1e+5',
    'true',
    'false',
    'null',
  ];

  function gen(depth: number): string {
    if (depth >= 3 || next() < 0.45) return pick(scalars);
    if (next() < 0.5) {
      const len = Math.floor(next() * 4);
      return `[${Array.from({ length: len }, () => gen(depth + 1)).join(',')}]`;
    }
    const len = Math.floor(next() * 4);
    const used = new Set<string>();
    const pairs: string[] = [];
    for (let k = 0; k < len; k++) {
      const key = `"k${k}_${Math.floor(next() * 50)}"`;
      if (used.has(key)) continue;
      used.add(key);
      pairs.push(`${key}:${gen(depth + 1)}`);
    }
    return `{${pairs.join(',')}}`;
  }

  const indents: readonly IndentChoice[] = ['2', '4', 'tab'];
  for (let i = 0; i < 400; i++) {
    const raw = gen(0);
    const indent = pick(indents);
    const first = engine(raw, { indent });
    expect(first.ok, raw).toBe(true);
    const formatted = first.output ?? '';
    expect(engine(formatted, { indent }).output).toBe(formatted);
    expect(minify(formatted).output).toBe(minify(raw).output);
    expect(JSON.parse(formatted)).toEqual(JSON.parse(raw));
    expect(utf8ByteLength(formatted)).toBe(new TextEncoder().encode(formatted).length);
  }
});

it('documents every formatter error and warning code in json-formatter.md', () => {
  const doc = readFileSync('src/content/tools/json-formatter.md', 'utf8');
  const errorRefSection = doc.match(/errorReference:\r?\n([\s\S]*?)\r?\nfaq:/)?.[1] ?? '';
  for (const code of [
    ...JSON_FORMATTER_ERROR_CODES,
    ...JSON_FORMATTER_WARNING_CODES,
    'INPUT_INVALID_UTF8',
    'INPUT_TOO_LARGE',
  ]) {
    expect(errorRefSection, `missing ${code} in json-formatter.md errorReference`).toContain(code);
  }
});

describe('Sort keys', () => {
  const sort = (input: string) => engine(input, { sortKeys: true });

  it('sorts nested objects, and leaves lists, numbers and escapes alone', () => {
    const result = sort('{"b":[{"z":1.00,"a":"\\u0041"}],"B":0,"a":[3,1]}');
    expect(result.output?.replace(/\s+/g, '')).toBe(
      '{"B":0,"a":[3,1],"b":[{"a":"\\u0041","z":1.00}]}',
    );
  });
  it('keeps repeated keys in their order, and warns at their place in the input', () => {
    const result = sort('{"b":1,\n"a":1,"a":2}');
    expect(result.output?.replace(/\s+/g, '')).toBe('{"a":1,"a":2,"b":1}');
    expect(result.diagnostics).toMatchObject([{ code: 'JSON_DUPLICATE_KEY', line: 2 }]);
  });
  it('sorts each record of JSON Lines', () => {
    const result = sort('{"b":1,"a":2}\n{"d":1,"c":2}');
    expect(result.output?.replace(/\s+/g, '')).toBe('{"a":2,"b":1}{"c":2,"d":1}');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['JSON_LINES']);
  });
  it('reports an error at its place in the input', () => {
    expect(sort('{"b":1,\n}').diagnostics[0]).toMatchObject({
      code: 'JSON_TRAILING_COMMA',
      line: 1,
    });
  });
  it('gives the same text for the same data in any key order', () => {
    const a = sort('{"x":{"k":1,"j":[{"q":1,"p":2}]},"w":null}').output;
    expect(sort('{"w":null,"x":{"j":[{"p":2,"q":1}],"k":1}}').output).toBe(a);
  });
});
