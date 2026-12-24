/**
 * AEO.md §3.1: every behaviour described in the troubleshooting sections of the nine JSON tools
 * that gained one on 2026-12-22, checked against the engine. Change the page when a case changes.
 */
import { describe, expect, it } from 'vitest';
import { compareJson } from '../../src/engines/json-diff';
import { engine as escape } from '../../src/engines/json-escape';
import { engine as repair } from '../../src/engines/json-repair';
import { engine as toCsv } from '../../src/engines/json-to-csv';
import { engine as toTypeScript } from '../../src/engines/json-to-typescript';
import { engine as toXml } from '../../src/engines/json-to-xml';
import { engine as toYaml } from '../../src/engines/json-to-yaml';
import { engine as unescape } from '../../src/engines/json-unescape';
import { buildPackedViewerTree, getPackedJson, getPackedPath } from '../../src/engines/json-viewer';
import type { EngineResult } from '../../src/workspace/contracts';

const ctx = { progress: () => undefined };
const output = (r: EngineResult) => {
  if (!r.ok) throw new Error(r.diagnostics[0]?.message);
  return r.output ?? '';
};
const error = (r: EngineResult) => {
  if (r.ok) throw new Error('expected an error');
  const d = r.diagnostics[0];
  return d && { code: d.code, column: d.column };
};
const summary = (left: string, right: string, options = {}) => {
  const r = compareJson(left, right, options);
  if (!r.ok) throw new Error(r.diagnostics[0]?.message);
  const { added, removed, changed, unchanged } = r.summary;
  return { added, removed, changed, unchanged };
};

describe('JSON Diff troubleshooting', () => {
  it('compares array items by position', () => {
    expect(summary('[1,2,3]', '[0,1,2,3]')).toEqual({
      added: 1,
      removed: 0,
      changed: 3,
      unchanged: 0,
    });
  });
  it('lists moved members as removed and added when key order counts', () => {
    const moved = summary('{"a":1,"b":2}', '{"b":2,"a":1}', { ignoreKeyOrder: false });
    expect(moved).toMatchObject({ added: 2, removed: 2 });
  });
  it('keeps strings and numbers different in numeric mode', () => {
    const numeric = { numericMode: 'numeric-value' };
    expect(summary('1.0', '1').changed).toBe(1);
    expect(summary('1.0', '1', numeric).changed).toBe(0);
    expect(summary('"1"', '1', numeric).changed).toBe(1);
  });
  it.each([
    ['', '1', 'DIFF_LEFT_INVALID', 'Left JSON:'],
    ['1', '[1,]', 'DIFF_RIGHT_INVALID', 'Right JSON:'],
  ])('names the invalid side for %j and %j', (left, right, code, prefix) => {
    const r = compareJson(left, right);
    expect(r.ok).toBe(false);
    expect(r.diagnostics[0]?.code).toBe(code);
    expect(r.diagnostics[0]?.message.startsWith(prefix)).toBe(true);
  });
});

describe('JSON Escape troubleshooting', () => {
  it('doubles existing backslashes and adds quotes or \\/ only on request', () => {
    expect(output(escape('\\n', {}, ctx))).toBe('\\\\n');
    expect(output(escape('hi', {}, ctx))).toBe('hi');
    expect(output(escape('hi', { wrapInQuotes: true }, ctx))).toBe('"hi"');
    const script = output(escape('</script>', { escapeSlash: true }, ctx));
    expect(script).toBe('<\\/script>');
    expect(JSON.parse(`"${script}"`)).toBe('</script>');
  });
  it('warns about half a surrogate pair', () => {
    expect(escape('a\ud83d', {}, ctx).diagnostics[0]?.code).toBe('INPUT_UNPAIRED_SURROGATE');
  });
});

describe('JSON Repair troubleshooting', () => {
  it.each([
    ["{'a':'it's'}", 'REPAIR_AMBIGUOUS_SYNTAX', 10],
    ['{"a":"5" wide"}', 'REPAIR_AMBIGUOUS_SYNTAX', 10],
    ['{\u201ca\u201d:1}', 'JSON_EXPECTED_KEY', 2],
    ['{"a":\u201cb\u201d}', 'REPAIR_AMBIGUOUS_SYNTAX', 6],
    ['{"a":1};', 'REPAIR_UNSUPPORTED_CONSTRUCT', 8],
    ['callback({"a":1})', 'REPAIR_AMBIGUOUS_SYNTAX', 1],
    ['[1,2', 'JSON_UNEXPECTED_END', 5],
    ['{"a":"x', 'JSON_UNTERMINATED_STRING', 8],
    ['[.5]', 'REPAIR_AMBIGUOUS_SYNTAX', 2],
    ['[+1]', 'REPAIR_AMBIGUOUS_SYNTAX', 2],
    ['[01]', 'REPAIR_UNSUPPORTED_CONSTRUCT', 3],
    ['[1.]', 'REPAIR_UNSUPPORTED_CONSTRUCT', 3],
  ])('refuses %j', (input, code, column) => {
    expect(error(repair(input, {}, ctx))).toEqual({ code, column });
  });
  it('leaves a path with single backslashes alone, although its value has control characters', () => {
    const input = String.raw`{"p":"C:\new\temp"}`;
    const r = repair(input, { format: 'compact' }, ctx);
    expect(output(r)).toBe(input);
    expect(r.diagnostics[0]?.code).toBe('REPAIR_NO_CHANGES');
    expect((JSON.parse(input) as { p: string }).p).toBe('C:\new\temp');
  });
});

describe('JSON to CSV troubleshooting', () => {
  it('makes one row from an object that holds the records', () => {
    expect(output(toCsv('{"items":[{"a":1},{"a":2}]}', {}, ctx))).toBe(
      'items\n"[{""a"":1},{""a"":2}]"',
    );
  });
  it.each([
    ['[1,2]', 'CSV_UNSUPPORTED_SHAPE'],
    ['[[1,2],[3,4]]', 'CSV_UNSUPPORTED_SHAPE'],
  ])('refuses %j', (input, code) => {
    expect(error(toCsv(input, {}, ctx))?.code).toBe(code);
  });
  it('turns one object per line into rows', () => {
    expect(output(toCsv('{"a":1}\n{"a":2}', {}, ctx))).toBe('a\n1\n2');
  });
  it('prefixes negative numbers only with formula protection, and keeps leading zeros', () => {
    expect(output(toCsv('[{"a":-5}]', { protectFormulas: true }, ctx))).toBe("a\n'-5");
    expect(output(toCsv('[{"a":-5,"b":"007"}]', {}, ctx))).toBe('a,b\n-5,007');
  });
});

describe('JSON to TypeScript troubleshooting', () => {
  it.each([
    ['{"a":null}', 'a: null;'],
    ['[{"a":null},{"a":1}]', 'a: null | number;'],
    ['{"a":[]}', 'a: unknown[];'],
    ['[{"a":1},{"b":2}]', 'a?: number;'],
    ['{"id":90071992547409931234}', 'id: number;'],
  ])('%s contains %s', (input, expected) => {
    expect(output(toTypeScript(input, {}, ctx))).toContain(expected);
  });
  it('creates one interface for each data key', () => {
    const ts = output(toTypeScript('{"2026-01-01":{"x":1},"2026-01-02":{"x":2}}', {}, ctx));
    expect(ts.match(/export interface/g)).toHaveLength(3);
  });
});

describe('JSON to XML troubleshooting', () => {
  it.each([
    ['{"first name":1}', '<first_name>'],
    ['{"2":1}', '<_2>'],
    ['{"soap:Body":1}', '<soap_Body>'],
    ['{"a b":1,"a_b":2}', '<a_b>1</a_b>\n  <a_b>2</a_b>'],
    ['{"@id":1}', '<_id>'],
  ])('%s contains %s', (input, expected) => {
    expect(output(toXml(input, {}, ctx))).toContain(expected);
  });
  it('maps only simple @ values to attributes', () => {
    const xml = output(toXml('{"@id":1,"@m":{"a":1}}', { useAttributePrefix: true }, ctx));
    expect(xml).toContain('<root id="1">');
    expect(xml).toContain('<_m>');
  });
  it('refuses U+0000', () => {
    expect(error(toXml('{"a":"\\u0000"}', {}, ctx))?.code).toBe('XML_UNSUPPORTED_CHARACTER');
  });
});

describe('JSON to YAML troubleshooting', () => {
  it('keeps repeated keys and quotes ambiguous ones', () => {
    expect(output(toYaml('{"a":1,"a":2}', {}, ctx))).toBe('a: 1\na: 2');
    expect(output(toYaml('{"on":1,"n":2,"8080":3}', {}, ctx))).toBe('"on": 1\n"n": 2\n"8080": 3');
  });
  it('uses block style only without tabs and carriage returns', () => {
    expect(output(toYaml('{"m":"a\\nb"}', {}, ctx))).toBe('m: |-\n  a\n  b');
    expect(output(toYaml('{"m":"a\\r\\nb"}', {}, ctx))).toBe('m: "a\\r\\nb"');
    expect(output(toYaml('{"m":"a\\tb\\nc"}', {}, ctx))).toBe('m: "a\\tb\\nc"');
  });
  it('turns one object per line into a list', () => {
    expect(output(toYaml('{"a":1}\n{"a":2}', {}, ctx))).toBe('- a: 1\n- a: 2');
  });
});

describe('JSON Unescape troubleshooting', () => {
  it.each([
    ['{"a":"b"}', 'JSON_UNESCAPED_QUOTE', 2],
    [' "a"', 'JSON_UNESCAPED_QUOTE', 2],
    [String.raw`C:\new\Users`, 'JSON_INVALID_ESCAPE', 7],
    [String.raw`it\'s`, 'JSON_INVALID_ESCAPE', 3],
  ])('refuses %j', (input, code, column) => {
    expect(error(unescape(input, {}, ctx))).toEqual({ code, column });
  });
  it('decodes once per run', () => {
    expect(output(unescape(String.raw`C:\\new`, {}, ctx))).toBe(String.raw`C:\new`);
    expect(output(unescape(String.raw`C:\new`, {}, ctx))).toBe('C:\new');
  });
});

describe('JSON Viewer troubleshooting', () => {
  it('copies containers as compact JSON and gives duplicate keys the same path', () => {
    const r = buildPackedViewerTree('{"o": {"x": 1, "y": 2},"a":1,"a":2}');
    if (!r.ok) throw new Error('expected a tree');
    const ids = Array.from({ length: r.tree.nodeCount }, (_, id) => id);
    expect(ids.map((id) => getPackedJson(r.tree, id))).toContain('{"x":1,"y":2}');
    expect(ids.filter((id) => getPackedPath(r.tree, id) === '$.a')).toHaveLength(2);
  });
  it('shows one value per line as the items of an array', () => {
    const r = buildPackedViewerTree('{"a":1}\n{"a":2}');
    if (!r.ok) throw new Error('expected a tree');
    expect(getPackedJson(r.tree, 0)).toBe('[{"a":1},{"a":2}]');
  });
});
