import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  compareJson,
  DIFF_MAX_DEPTH,
  DIFF_MAX_ENTRIES,
  engine,
  JSON_DIFF_ERROR_CODES,
  JSON_DIFF_WARNING_CODES,
} from './index';

const ctx = { progress: () => undefined };

describe('json-diff', () => {
  it('detects added, removed, changed and unchanged nodes across key-order-ignored objects and arrays', () => {
    const left = '{"a":1,"b":2,"list":[10,20],"keep":true}';
    const right = '{"keep":true,"b":3,"a":1,"list":[10,20,30],"extra":null}';
    const res = compareJson(left, right, { ignoreKeyOrder: true }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.summary).toEqual({
      added: 2,
      removed: 0,
      changed: 1,
      unchanged: 4,
      truncated: false,
    });
    expect(res.entries.filter((e) => e.kind !== 'unchanged')).toEqual([
      { path: '$.b', kind: 'changed', leftValue: '2', rightValue: '3' },
      { path: '$.list[2]', kind: 'added', rightValue: '30' },
      { path: '$.extra', kind: 'added', rightValue: 'null' },
    ]);
  });

  it('respects strict key order when ignoreKeyOrder is false', () => {
    const res = compareJson('{"a":1,"b":2}', '{"b":2,"a":1}', { ignoreKeyOrder: false }, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.summary.added).toBe(2);
    expect(res.summary.removed).toBe(2);
  });

  it('distinguishes or matches numbers according to numericMode without float precision loss', () => {
    const exact = compareJson(
      '{"x":1.00,"big":90071992547409931234,"z":-0}',
      '{"x":1,"big":90071992547409920000,"z":0}',
      { numericMode: 'exact-text' },
      ctx,
    );
    expect(exact.ok).toBe(true);
    if (exact.ok) expect(exact.summary.changed).toBe(3);

    const numeric = compareJson(
      '{"x":1.00,"e":10e-1,"big":90071992547409931234,"z":-0}',
      '{"x":1,"e":1.0,"big":90071992547409920000,"z":0}',
      { numericMode: 'numeric-value' },
      ctx,
    );
    expect(numeric.ok).toBe(true);
    if (numeric.ok) {
      expect(numeric.summary.changed).toBe(1); // big integers remain distinct!
      expect(numeric.summary.unchanged).toBe(3);
    }

    // Extreme exponents beyond IEEE-754 MAX_SAFE_INTEGER remain exact via BigInt scaling.
    const hugeSame = compareJson(
      '{"a":10e9007199254740992}',
      '{"a":1e9007199254740993}',
      { numericMode: 'numeric-value' },
      ctx,
    );
    expect(hugeSame.ok && hugeSame.summary.unchanged).toBe(1);

    const hugeDiff = compareJson(
      '{"a":1e9007199254740992}',
      '{"a":1e9007199254740993}',
      { numericMode: 'numeric-value' },
      ctx,
    );
    expect(hugeDiff.ok && hugeDiff.summary.changed).toBe(1);
  });

  it('pairs duplicate keys by occurrence order and warns explicitly', () => {
    const res = compareJson('{"a":1,"a":2}', '{"a":1,"a":3}', undefined, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.diagnostics.map((d) => d.code)).toEqual([
      'JSON_DUPLICATE_KEY',
      'JSON_DUPLICATE_KEY',
    ]);
    expect(res.entries).toEqual([
      { path: '$.a', kind: 'unchanged', leftValue: '1', rightValue: '1' },
      { path: '$["a (2)"]', kind: 'changed', leftValue: '2', rightValue: '3' },
    ]);
  });

  it('reports side-specific syntax errors and enforces depth/entry limits', () => {
    const badLeft = compareJson('{bad}', '{}', undefined, ctx);
    expect(badLeft.ok).toBe(false);
    if (!badLeft.ok) expect(badLeft.diagnostics[0]?.code).toBe('DIFF_LEFT_INVALID');

    const badRight = compareJson('{}', '[1,]', undefined, ctx);
    expect(badRight.ok).toBe(false);
    if (!badRight.ok) expect(badRight.diagnostics[0]?.code).toBe('DIFF_RIGHT_INVALID');

    const tooDeep = '['.repeat(DIFF_MAX_DEPTH + 1) + ']'.repeat(DIFF_MAX_DEPTH + 1);
    const deep = compareJson(tooDeep, '[]', undefined, ctx);
    expect(deep.ok).toBe(false);
    if (!deep.ok) expect(deep.diagnostics[0]?.code).toBe('INPUT_TOO_DEEP');

    // Bounded entries truncation check (> DIFF_MAX_ENTRIES)
    const manyItems = '[' + new Array(DIFF_MAX_ENTRIES + 5).fill('1').join(',') + ']';
    const trunc = compareJson(manyItems, '[]', undefined, ctx);
    expect(trunc.ok).toBe(true);
    if (trunc.ok) {
      expect(trunc.summary.truncated).toBe(true);
      expect(trunc.entries).toHaveLength(DIFF_MAX_ENTRIES);
      expect(trunc.diagnostics.map((d) => d.code)).toContain('DIFF_OUTPUT_TRUNCATED');
    }
  });

  it('formats comparison reports cleanly via worker engine wrapper and matches doc codes', () => {
    const rep = engine(JSON.stringify({ left: '{"a":1}', right: '{"a":2}' }), undefined, ctx);
    expect(rep.ok).toBe(true);
    expect(rep.output).toContain('Changed: 1');
    expect(rep.output).toContain('~ $.a: 1 → 2');

    const md = readFileSync('src/content/tools/json-diff.md', 'utf8');
    for (const code of [...JSON_DIFF_ERROR_CODES, ...JSON_DIFF_WARNING_CODES]) {
      expect(md).toContain(`code: ${code}`);
    }
  });
});
