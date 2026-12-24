import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';
import {
  compareJson,
  DIFF_MAX_DEPTH,
  DIFF_MAX_ENTRIES,
  engine,
  ROW_KINDS,
  SAME_TEXT,
  type DiffRow,
  type JsonDiffOptions,
  JSON_DIFF_ERROR_CODES,
  JSON_DIFF_WARNING_CODES,
} from './index';

const ctx = { progress: () => undefined };

function layout(left: string, right: string, options?: JsonDiffOptions) {
  const res = compareJson(left, right, { ...options, withRows: true }, ctx);
  if (!res.ok) throw new Error(res.diagnostics[0]?.message);
  return res;
}

function sideText(row: DiffRow, side: 'left' | 'right'): string | null {
  const [, , rawKey, left, right, commas, , rightRawKey] = row;
  const text = side === 'left' || right === SAME_TEXT ? left : right;
  if (text === null) return null;
  const key = side === 'left' ? rawKey : (rightRawKey ?? rawKey);
  return `${key && `${key}: `}${text}${commas & (side === 'left' ? 1 : 2) ? ',' : ''}`;
}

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
      typeChanged: 0,
      unchanged: 4,
      ignored: 0,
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

  it('finds a difference behind more equal values than it can list', () => {
    const left = Array.from({ length: DIFF_MAX_ENTRIES + 5_000 }, (_, i) => i);
    const right = [...left.slice(0, -1), -1];
    const res = compareJson(JSON.stringify(left), JSON.stringify(right), undefined, ctx);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.summary).toMatchObject({
      changed: 1,
      unchanged: left.length - 1,
      ignored: 0,
      truncated: false,
    });
    expect(res.entries.at(-1)).toMatchObject({ kind: 'changed', rightValue: '-1' });
  });

  it('counts type changes and gives the same numbers as the rows', () => {
    const { entries, rows, summary } = layout(
      '{"amount":1499,"note":null,"tags":["web","checkout"],"sub":{"a":[1,{"b":2}]}}',
      '{"tags":["checkout","web","retry"],"amount":"1499.00","new":1,"sub":7}',
    );
    expect(summary).toMatchObject({ added: 2, removed: 1, changed: 4, typeChanged: 2 });
    const marked = new Set(rows.filter((r) => r[6] >= 0).map((r) => r[6]));
    expect([...marked].map((i) => entries[i]?.path)).toEqual(
      entries.filter((e) => e.kind !== 'unchanged').map((e) => e.path),
    );
  });

  it('puts matching lines side by side and leaves gaps', () => {
    const { rows } = layout('{"a":1,"b":2,"c":3}', '{"c":4,"new":[true],"a":1}');
    expect(rows.map((r) => [ROW_KINDS[r[0]], sideText(r, 'left'), sideText(r, 'right')])).toEqual([
      ['same', '{', '{'],
      ['same', '"a": 1,', '"a": 1,'],
      ['removed', '"b": 2,', null],
      ['value', '"c": 3', '"c": 4,'],
      ['added', null, '"new": ['],
      ['added', null, 'true'],
      ['added', null, ']'],
      ['same', '}', '}'],
    ]);
  });

  it('lays out random documents without losing or changing anything', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const value = (depth: number): unknown => {
      const kind = random(depth > 3 ? 5 : 8);
      if (kind < 5) return [random(4), `t${random(3)}"\n`, null, true, 0.5][kind];
      if (kind === 5) return Array.from({ length: random(4) }, () => value(depth + 1));
      return Object.fromEntries(
        Array.from({ length: random(5) }, () => [`k ${random(6)}`, value(depth + 1)]),
      );
    };
    for (let i = 0; i < 2_000; i++) {
      const [left, right] = [value(0), value(0)];
      const ignoreKeyOrder = i % 2 === 0;
      const { rows, summary } = layout(JSON.stringify(left), JSON.stringify(right), {
        ignoreKeyOrder,
      });
      for (const [side, doc] of [
        ['left', left],
        ['right', right],
      ] as const) {
        const text = rows.map((r) => sideText(r, side) ?? '').join('\n');
        const parsed: unknown = JSON.parse(text);
        expect(parsed).toEqual(doc);
        // The left side always keeps its order, and the right one when order counts.
        if (side === 'left' || !ignoreKeyOrder)
          expect(JSON.stringify(parsed)).toBe(JSON.stringify(doc));
      }
      const same = summary.added + summary.removed + summary.changed === 0;
      expect(rows.every((r) => r[0] === 0)).toBe(same);
      if (ignoreKeyOrder) expect(same).toBe(isDeepStrictEqual(left, right));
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
