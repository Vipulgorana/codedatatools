import { describe, expect, it } from 'vitest';
import type { EngineResult } from '../../workspace/contracts';
import { engine as toJson } from '../toml-to-json';
import { engine as fromJson } from './index';

const ctx = { progress: () => undefined };
const toml = (input: unknown, dates = false): EngineResult =>
  fromJson(JSON.stringify(input), { dates }, ctx);

describe('JSON to TOML', () => {
  it('puts simple values above the tables', () => {
    expect(toml({ a: { b: 1 }, c: [{ d: 1 }, { d: 2 }], e: 'x' }).output).toBe(
      'e = "x"\n\n[a]\nb = 1\n\n[[c]]\nd = 1\n\n[[c]]\nd = 2\n',
    );
  });

  it('quotes names and leaves headings out that only lead further down', () => {
    expect(toml({ a: { 'b.c': { d: 1 } } }).output).toBe('[a."b.c"]\nd = 1\n');
  });

  it('writes dates only when asked', () => {
    expect(toml({ a: '2025-11-03' }).output).toBe('a = "2025-11-03"\n');
    expect(toml({ a: '2025-11-03', b: '2025-13-03' }, true).output).toBe(
      'a = 2025-11-03\nb = "2025-13-03"\n',
    );
  });

  it('names the nulls it drops', () => {
    const result = toml({ a: null, b: [1, null] });
    expect(result.output).toBe('b = [1]\n');
    expect(result.diagnostics.map((d) => d.code)).toEqual(['TOML_NULL_DROPPED']);
  });

  it('refuses what TOML cannot hold', () => {
    expect(toml([1]).diagnostics[0]?.code).toBe('TOML_NEEDS_OBJECT');
    expect(fromJson('{"a":99999999999999999999}', {}, ctx).diagnostics[0]?.code).toBe(
      'TOML_INTEGER_TOO_LARGE',
    );
  });

  it('comes back unchanged', () => {
    const value = {
      text: 'a "quoted"\nline\u007f\\',
      list: [[1, 2], [], [{ x: { y: 1.5 } }, 'z']],
      many: [{ a: { b: [{ c: true }] } }, {}],
      empty: {},
      long: Array.from({ length: 40 }, (_, i) => i),
    };
    expect(JSON.parse(toJson(toml(value).output ?? '', {}, ctx).output ?? '')).toEqual(value);
  });
});
