import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildJsonViewerTree,
  buildPackedViewerTree,
  engine,
  getPackedKeyLabel,
  getPackedPath,
  getPackedJson,
  getPackedValueText,
  JSON_VIEWER_ERROR_CODES,
  JSON_VIEWER_WARNING_CODES,
  type PackedViewerTree,
  VIEWER_MAX_DEPTH,
} from './index';

const ctx = { progress: () => undefined };

describe('json-viewer', () => {
  it('builds indexed lossless tree preserving big numbers, decimals, -0, key order and paths', () => {
    const input =
      '{"10":"ten","2":"two","big":90071992547409931234,"neg":-0,"weird key":[{"ok":1.00}]}';
    const res = buildJsonViewerTree(input, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.tree.nodes.map((n) => [n.path, n.valueText])).toEqual([
      ['$', '{5 keys}'],
      ['$["10"]', '"ten"'],
      ['$["2"]', '"two"'],
      ['$.big', '90071992547409931234'],
      ['$.neg', '-0'],
      ['$["weird key"]', '[1 item]'],
      ['$["weird key"][0]', '{1 key}'],
      ['$["weird key"][0].ok', '1.00'],
    ]);
  });

  it('keeps duplicate object keys as distinct sibling tree nodes with warning diagnostic', () => {
    const res = buildJsonViewerTree('{"a":1,"\\u0061":2}', ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.diagnostics[0]?.code).toBe('JSON_DUPLICATE_KEY');
    expect(
      res.tree.nodes.filter((n) => n.keyLabel === 'a').map((n) => [n.valueText, n.isDuplicateKey]),
    ).toEqual([
      ['1', false],
      ['2', true],
    ]);
  });

  it('rejects malformed JSON and enforces nesting limits cleanly', () => {
    const bad = buildJsonViewerTree('{"x": [1,]}', ctx);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.diagnostics[0]?.code).toBe('JSON_TRAILING_COMMA');

    const tooDeep = '['.repeat(VIEWER_MAX_DEPTH + 1) + ']'.repeat(VIEWER_MAX_DEPTH + 1);
    const deep = buildJsonViewerTree(tooDeep, ctx);
    expect(deep.ok).toBe(false);
    if (!deep.ok) expect(deep.diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');
  });

  it('escapes special keys (quotes, dots, brackets, empty string) cleanly in JSONPath', () => {
    const res = buildJsonViewerTree('{"":"empty","a.b":1,"x[0]":2,"q\\"r":3}', ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.tree.nodes.map((n) => n.path)).toEqual([
      '$',
      '$[""]',
      '$["a.b"]',
      '$["x[0]"]',
      '$["q\\"r"]',
    ]);
  });

  it('supports outline and json-tree engine modes and matches documented error codes', () => {
    const out = engine('{"x":1}', undefined, ctx);
    expect(out.ok).toBe(true);
    expect(out.output).toContain('x: 1  [$.x]');

    const md = readFileSync('src/content/tools/json-viewer.md', 'utf8');
    for (const code of [...JSON_VIEWER_ERROR_CODES, ...JSON_VIEWER_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });

  it('copies any node as lossless JSON, including nested and duplicate members', () => {
    const sample =
      '{"o":{"id":90071992547409931234,"t":["a\\nb",1.00,{},[],null,[true]]},"q\\"r":1,"o":-0,"e":{}}';
    const res = buildPackedViewerTree(sample, ctx);
    if (!res.ok) throw new Error('expected a tree');
    const json = (path: string) => {
      for (let id = 0; id < res.tree.nodeCount; id++) {
        if (getPackedPath(res.tree, id) === path) return getPackedJson(res.tree, id);
      }
      return undefined;
    };
    expect(json('$')).toBe(sample);
    expect(json('$.o')).toBe('{"id":90071992547409931234,"t":["a\\nb",1.00,{},[],null,[true]]}');
    expect(json('$.o.t')).toBe('["a\\nb",1.00,{},[],null,[true]]');
    expect(json('$.o.t[1]')).toBe('1.00');
    expect(json('$.o.t[2]')).toBe('{}');
    expect(json('$.e')).toBe('{}');

    const deep = '['.repeat(2_500) + ']'.repeat(2_500);
    const deepRes = buildPackedViewerTree(deep, ctx);
    if (!deepRes.ok) throw new Error('expected a tree');
    expect(getPackedJson(deepRes.tree, deepRes.tree.rootId)).toBe(deep);
  });

  it('packed-tree mode matches buildJsonViewerTree paths, duplicate flags, and values identically', () => {
    const sample = '{"":"empty","a.b":1,"arr":[10,{"q\\"r":90071992547409931234}],"arr":"dup"}';
    const full = buildJsonViewerTree(sample, ctx);
    const packedRes = engine(sample, { format: 'packed-tree' }, ctx);
    const directPacked = buildPackedViewerTree(sample, ctx);
    expect(full.ok).toBe(true);
    expect(packedRes.ok).toBe(true);
    expect(directPacked.ok).toBe(true);
    if (!full.ok || !packedRes.ok || !directPacked.ok) return;
    const packed = packedRes.data as PackedViewerTree;
    expect(packed.nodeCount).toBe(full.tree.nodeCount);
    for (let id = 0; id < packed.nodeCount; id++) {
      expect(getPackedPath(packed, id)).toBe(full.tree.nodes[id]?.path);
      expect(getPackedKeyLabel(packed, id)).toBe(full.tree.nodes[id]?.keyLabel);
      expect(getPackedValueText(packed, id)).toBe(full.tree.nodes[id]?.valueText);
      expect((packed.duplicate[id] ?? 0) === 1).toBe(full.tree.nodes[id]?.isDuplicateKey);
    }
  });
});
