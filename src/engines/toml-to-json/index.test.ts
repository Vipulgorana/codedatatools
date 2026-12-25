import { describe, expect, it } from 'vitest';
import { engine as toJson, type TomlToJsonOptions } from './index';

const ctx = { progress: () => undefined };
const json = (toml: string, options: TomlToJsonOptions = { indent: 'none' }): string => {
  const result = toJson(toml, options, ctx);
  return result.ok ? (result.output ?? '') : `${result.diagnostics[0]?.code}`;
};
// parse.ts passed all 720 files of the official toml-test collection for TOML 1.1 (TESTING.md).
describe('TOML to JSON', () => {
  it.each([
    ['a.b = 1\na.c = "x"', '{"a":{"b":1,"c":"x"}}'],
    ['[a.b]\nc = 1\n[a]\nd = 2', '{"a":{"b":{"c":1},"d":2}}'],
    ['[[a]]\nx = 1\n[[a]]\n[a.b]\ny = 2', '{"a":[{"x":1},{"b":{"y":2}}]}'],
    ['a = [1, # one\n 2,\n]', '{"a":[1,2]}'],
    ['a = { b = 1, c.d = 2 }', '{"a":{"b":1,"c":{"d":2}}}'],
    ['a = 0xFF\nb = 1_000\nc = -0b11 ', 'TOML_NUMBER'],
    ['a = 0xFF\nb = 1_000\nc = 1e3\nd = +0.5', '{"a":255,"b":1000,"c":1e3,"d":0.5}'],
    ['a = 9223372036854775807', '{"a":9223372036854775807}'],
    ['a = 9223372036854775808', 'TOML_NUMBER'],
    ['a = 2025-01-02 03:04:05z', '{"a":"2025-01-02T03:04:05Z"}'],
    ['a = 07:30', '{"a":"07:30:00"}'],
    ['a = 2025-02-29', 'TOML_DATE'],
    ['a = 2024-02-29', '{"a":"2024-02-29"}'],
    ['a = """\nx \\\n   y"""', '{"a":"x y"}'],
    ["a = '''it''s'''", '{"a":"it\'\'s"}'],
    ["a = 'C:\\x'", '{"a":"C:\\\\x"}'],
    ['a = "\\u00e9\\x41"', '{"a":"éA"}'],
    ['a = "\\q"', 'TOML_STRING'],
    ['a = "x', 'TOML_STRING'],
    ['a = 1\na = 2', 'TOML_DUPLICATE_KEY'],
    ['[a]\n[a]', 'TOML_DUPLICATE_KEY'],
    ['a = 1\n[a.b]', 'TOML_TABLE_CONFLICT'],
    ['[a.b.c]\n[a]\nb.c.d = 1', 'TOML_TABLE_CONFLICT'],
    ['a = x', 'TOML_VALUE'],
    ['a = null', 'TOML_VALUE'],
    ['a = 012', 'TOML_NUMBER'],
    ['= 1', 'TOML_KEY'],
    ['a = 1 b = 2', 'TOML_SYNTAX'],
    ['a = "\u0001"', 'TOML_CONTROL_CHARACTER'],
    ['  \n', 'TOML_EMPTY_INPUT'],
    ['__proto__ = 1\n2 = 1\n1 = 2', '{"__proto__":1,"2":1,"1":2}'],
    [`a = ${'['.repeat(200)}`, 'INPUT_TOO_COMPLEX'],
  ])('%s', (input, expected) => expect(json(input)).toBe(expected));

  it('says what JSON cannot hold, and where', () => {
    const result = toJson('a = 1\nb = -inf\nc = 9007199254740993', { indent: 'none' }, ctx);
    expect(result.output).toBe('{"a":1,"b":null,"c":9007199254740993}');
    expect(result.diagnostics.map((d) => [d.code, d.line])).toEqual([
      ['TOML_NOT_IN_JSON', 2],
      ['TOML_LARGE_INTEGER', 3],
    ]);
  });

  it('indents', () => {
    expect(json('a = [1]\nb = []', { indent: 'tab' })).toBe(
      '{\n\t"a": [\n\t\t1\n\t],\n\t"b": []\n}',
    );
  });

  it('reads a long file quickly', () => {
    const start = performance.now();
    json(Array.from({ length: 50_000 }, (_, i) => `key${i} = "value ${i}"`).join('\n'));
    expect(performance.now() - start).toBeLessThan(3000);
  });
});
