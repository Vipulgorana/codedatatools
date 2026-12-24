import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';
import { compareJson, engine, type JsonDiffOptions } from './index';
import { ignoredFields } from './match';

function compare(left: unknown, right: unknown, options: JsonDiffOptions = {}) {
  const res = compareJson(JSON.stringify(left), JSON.stringify(right), {
    withRows: true,
    ...options,
  });
  if (!res.ok) throw new Error('invalid input');
  return res;
}
const changes = (left: unknown, right: unknown, options?: JsonDiffOptions) =>
  compare(left, right, options)
    .entries.filter((e) => e.kind !== 'unchanged')
    .map((e) => `${e.kind} ${e.path}`);

/** A small RFC 6902 reader, written apart from the engine. */
function apply(document: unknown, patch: { op: string; path: string; value?: unknown }[]): unknown {
  const holder = { root: structuredClone(document) };
  for (const { op, path, value } of patch) {
    const keys = ['root', ...path.split('/').slice(1)].map((k) =>
      k.replaceAll('~1', '/').replaceAll('~0', '~'),
    );
    const last = keys.pop() ?? '';
    let at = holder as Record<string, unknown>;
    for (const key of keys) at = at[key] as Record<string, unknown>;
    if (Array.isArray(at)) {
      expect(Number(last)).toBeLessThanOrEqual(at.length - (op === 'add' ? 0 : 1));
      if (op === 'add') at.splice(Number(last), 0, value);
      else if (op === 'remove') at.splice(Number(last), 1);
      else at[Number(last)] = value;
    } else {
      expect(last in at).toBe(op !== 'add');
      if (op === 'remove') Reflect.deleteProperty(at, last);
      else
        Object.defineProperty(at, last, {
          value,
          configurable: true,
          enumerable: true,
          writable: true,
        });
    }
  }
  return holder.root;
}

let seed = 11;
const random = (n: number) => (seed = (seed * 48_271) % 2_147_483_647) % n;
function randomValue(depth: number): unknown {
  const kind = random(depth > 3 ? 4 : 7);
  if (kind < 2) return random(4);
  if (kind === 2) return ['x', 'y/z', '~'][random(3)];
  if (kind === 3) return [null, true, false][random(3)];
  if (kind < 6) return Array.from({ length: random(4) }, () => randomValue(depth + 1));
  const names = ['id', 'a/b', 'c~d', 'e'];
  return Object.fromEntries(names.slice(random(4)).map((n) => [n, randomValue(depth + 1)]));
}

describe('lists', () => {
  const left = [
    { id: 1, n: 'a' },
    { id: 2, n: 'b' },
    { id: 3, n: 'c' },
  ];
  const right = [
    { id: 3, n: 'c' },
    { id: 9, n: 'new' },
    { id: 1, n: 'A' },
  ];

  it('pairs items by a field', () => {
    expect(changes(left, right, { listMode: 'field', listField: 'id' })).toEqual([
      'changed $[0].n',
      'removed $[1]',
      'added $[1]',
    ]);
    // Without the field, items are compared by position.
    expect(changes([1, 2], [1, 3], { listMode: 'field', listField: 'id' })).toEqual([
      'changed $[1]',
    ]);
  });

  it('ignores the order', () => {
    const any = { listMode: 'any-order' } as const;
    expect(changes(['web', 'checkout'], ['checkout', 'web', 'retry'], any)).toEqual(['added $[2]']);
    expect(changes([1, 1, 2], [2, 1], any)).toEqual(['removed $[1]']);
    expect(changes([[1, 2], [3]], [[3], [2, 1]], any)).toEqual([]);
    // One changed object is still compared field by field.
    expect(changes([{ a: 1, b: 1 }, { a: 2 }], [{ a: 2 }, { a: 1, b: 5 }], any)).toEqual([
      'changed $[0].b',
    ]);
  });

  it('finds no difference in shuffled random lists, and shows every line once', () => {
    for (let i = 0; i < 500; i++) {
      const list = Array.from({ length: random(8) }, () => randomValue(1));
      const shuffled = list
        .map((value) => ({ value, at: random(1000) }))
        .sort((a, b) => a.at - b.at)
        .map(({ value }) => value);
      expect(changes(list, shuffled, { listMode: 'any-order' })).toEqual([]);
      const other = [...shuffled.slice(1), randomValue(1)];
      for (const listMode of ['any-order', 'field'] as const) {
        const { rows } = compare(list, other, { listMode });
        // Brackets are left out: an empty list opens over two lines if the other side has items.
        const values = (value: unknown) =>
          JSON.stringify(value, null, 2)
            .split('\n')
            .filter((line) => !/^ *(".*": )?[[\]{}]+,?$/.test(line)).length;
        const shown = (side: 3 | 4) =>
          rows.filter((r) => r[side] !== null && !/^[[\]{}]+$/.test(String(r[side] || r[3])));
        expect(shown(3)).toHaveLength(values(list));
        expect(shown(4)).toHaveLength(values(other));
      }
    }
  });
});

describe('ignored fields', () => {
  it('leaves out names everywhere and paths at one place', () => {
    const left = { at: 1, meta: { id: 1, at: 2 }, users: [{ token: 'a', n: 1 }] };
    const right = { at: 2, meta: { id: 2, at: 3 }, users: [{ token: 'b', n: 2 }] };
    expect(changes(left, right, { ignored: 'at, $.meta.id, $.users[*].token' })).toEqual([
      'changed $.users[0].n',
    ]);
    const { summary, rows } = compare(left, right, { ignored: 'at' });
    expect(summary.ignored).toBe(2);
    expect(rows.filter((r) => r[0] === 5)).toHaveLength(2);
    // A field that is missing on one side is left out too.
    expect(changes({ a: 1 }, { a: 1, extra: 2 }, { ignored: 'extra' })).toEqual([]);
  });

  it('does not count ignored fields when it looks for a partner', () => {
    const options = { ignored: 'at', listMode: 'any-order' } as const;
    expect(
      changes(
        [
          { n: 1, at: 1 },
          { n: 2, at: 2 },
        ],
        [
          { n: 2, at: 8 },
          { n: 1, at: 9 },
        ],
        options,
      ),
    ).toEqual([]);
  });

  it('reads rules exactly', () => {
    expect(ignoredFields(' , ')).toBeUndefined();
    const rule = ignoredFields('$.a[*].b');
    expect(rule?.('$.a[12].b', 'b')).toBe(true);
    expect(rule?.('$.a[12].bc', 'bc')).toBe(false);
    expect(rule?.('$.a.x.b', 'b')).toBe(false);
  });
});

describe('JSON Patch', () => {
  const patchOf = (left: string, right: string, options: JsonDiffOptions = {}) =>
    engine(
      JSON.stringify({ left, right }),
      { ...options, format: 'json-patch' },
      { progress: () => undefined },
    );

  it('turns 3,000 random documents into their partners', () => {
    for (let i = 0; i < 3_000; i++) {
      const [left, right] = [randomValue(0), randomValue(0)];
      const res = patchOf(JSON.stringify(left), JSON.stringify(right));
      if (!res.ok) throw new Error('no patch');
      const patch = JSON.parse(res.output ?? '') as { op: string; path: string }[];
      const result = apply(left, patch);
      if (!isDeepStrictEqual(result, right))
        throw new Error(JSON.stringify({ left, right, patch, result }));
      if (isDeepStrictEqual(left, right)) expect(patch).toEqual([]);
    }
  });

  it('keeps numbers as written, stays small for an inserted item and skips ignored fields', () => {
    const res = patchOf(
      '{"l":[1,2,3],"n":1,"at":1}',
      '{"l":[1,9,2,3],"n":12345678901234567890,"at":2}',
      {
        ignored: 'at',
      },
    );
    expect(res.ok && res.output).toBe(
      '[\n  { "op": "add", "path": "/l/1", "value": 9 },\n  { "op": "replace", "path": "/n", "value": 12345678901234567890 }\n]',
    );
  });

  it('refuses a document that repeats a name', () => {
    const res = patchOf('{"a":1,"a":2}', '{"a":1}');
    expect(res.ok ? '' : res.diagnostics[0]?.code).toBe('PATCH_REPEATED_NAME');
  });
});
