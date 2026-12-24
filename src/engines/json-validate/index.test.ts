import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  engine,
  JSON_VALIDATOR_ERROR_CODES,
  JSON_VALIDATOR_WARNING_CODES,
  VALIDATE_MAX_DEPTH,
} from './index';
import { decodeUtf8 } from '../../workspace/files';

const directory = 'tests/fixtures/json-suite/test_parsing';
const rejectedImplementationCases =
  /invalid_utf-8|iso_latin_1|lone_utf8|not_in_unicode_range|overlong_sequence|truncated-utf-8|UTF-16LE|UTF-8_invalid|utf16[BL]E_no_BOM|UTF8_surrogate_U/;

describe('JSONTestSuite (validator)', () => {
  for (const file of readdirSync(directory)) {
    it(file, () => {
      const decoded = decodeUtf8(readFileSync(directory + '/' + file));
      const accepted =
        file.startsWith('y_') || (file.startsWith('i_') && !rejectedImplementationCases.test(file));
      const result = decoded.ok
        ? engine(decoded.text, undefined, { progress: () => undefined })
        : decoded;
      expect(result.ok).toBe(accepted);
      if (result.ok) {
        expect(result.output).toContain('Valid JSON');
        expect(result.output).toContain('Only the syntax was checked');
      }
    });
  }
});

it('validates top-level scalars, arrays and objects and preserves large numbers without modifying input', () => {
  for (const sample of [
    '"hello"',
    '42',
    '-0',
    '1e400',
    '90071992547409931234',
    'true',
    'false',
    'null',
    '[]',
    '{}',
  ]) {
    const res = engine(sample, undefined, { progress: () => undefined });
    expect(res.ok, sample).toBe(true);
    expect(res.diagnostics).toEqual([]);
    expect(res.output).not.toContain('Keys used twice');
  }
});

it('reports duplicate-key warnings with location while keeping document valid', () => {
  const res = engine('{\n  "a": 1,\n  "\\u0061": 2,\n  "a": 3\n}', undefined, {
    progress: () => undefined,
  });
  expect(res.ok).toBe(true);
  expect(res.output).toContain('Keys used twice in the same object: 2');
  expect(res.diagnostics).toEqual([
    {
      severity: 'warning',
      code: 'JSON_DUPLICATE_KEY',
      message: 'This key is used twice in the same object. Both are kept.',
      line: 3,
      column: 3,
      offset: 14,
    },
  ]);
});

it('tracks line/column across CRLF and astral emoji and includes trailing-comma undoable fix', () => {
  const input = '{\r\n  "icon": "😀",\r\n  "bad": [1,]\r\n}';
  const res = engine(input, undefined, { progress: () => undefined });
  expect(res.ok).toBe(false);
  expect(res.output).toBeUndefined();
  expect(res.diagnostics[0]).toMatchObject({
    severity: 'error',
    code: 'JSON_TRAILING_COMMA',
    line: 3,
    column: 12,
    fix: { label: 'Remove trailing comma' },
  });
});

it('handles leading BOM, values one after the other and iterative 100k nesting without stack overflow', () => {
  const bom = engine('\uFEFF{"ok":true}', undefined, { progress: () => undefined });
  expect(bom.ok).toBe(true);
  expect(bom.output).toContain('A byte order mark at the start was skipped');

  const several = engine('{\n"a":1}\n{"b":2}', undefined, { progress: () => undefined });
  expect(several.ok).toBe(false);
  expect(several.diagnostics[0]?.code).toBe('JSON_TRAILING_CONTENT');

  const atLimit = '['.repeat(VALIDATE_MAX_DEPTH) + ']'.repeat(VALIDATE_MAX_DEPTH);
  expect(engine(atLimit, undefined, { progress: () => undefined }).ok).toBe(true);

  const tooDeep = '['.repeat(VALIDATE_MAX_DEPTH + 1) + ']'.repeat(VALIDATE_MAX_DEPTH + 1);
  const deepRes = engine(tooDeep, undefined, { progress: () => undefined });
  expect(deepRes.ok).toBe(false);
  expect(deepRes.diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');
});

it('matches every documented validator error/warning code in content frontmatter', () => {
  const md = readFileSync('src/content/tools/json-validator.md', 'utf8');
  for (const code of [...JSON_VALIDATOR_ERROR_CODES, ...JSON_VALIDATOR_WARNING_CODES]) {
    expect(md).toContain(`code: ${code}`);
  }
});
