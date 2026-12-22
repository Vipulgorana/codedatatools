import * as yamlOracle from 'yaml';
import { describe, expect, it } from 'vitest';
import { YAML_HARD_BYTES } from '../yaml-shared/parser';
import { yamlToJson } from './index';

describe('YAML to JSON', () => {
  it('converts YAML 1.2 Core types accurately without YAML 1.1 yes/no coercion, matching yaml@2.9.1 Core oracle', () => {
    const src = [
      'nulls: [~, null, Null]',
      'bools: [true, False]',
      'yaml11_strings: [yes, no, on, off]',
      'ints: [0, -42, 0xFF, 0o10]',
      'floats: [3.14, .5, -1.2e+3]',
      'items:',
      '  - id: 1',
      '    name: "alpha"',
    ].join('\n');

    const res = yamlToJson(src);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const ours = JSON.parse(res.output ?? '') as Record<string, unknown>;
    const oracle = yamlOracle.parse(src, { schema: 'core' }) as Record<string, unknown>;
    expect(ours).toEqual(oracle);
    expect(ours['yaml11_strings']).toEqual(['yes', 'no', 'on', 'off']);
  });

  it('stringifies non-string keys with warnings, handles multi-document streams, and rejects billion-laughs / prototype pollution', () => {
    const nonString = '123: numeric-key\ntrue: bool-key\n__proto__: safe-key\n';
    const res = yamlToJson(nonString);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.diagnostics.filter((d) => d.code === 'YAML_NON_STRING_KEY')).toHaveLength(2);
    expect(res.output).toContain('"123": "numeric-key"');
    expect(res.output).toContain('"true": "bool-key"');
    expect(res.output).toContain('"__proto__": "safe-key"');
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();

    const multi = '---\nfirst: 1\n---\nsecond: 2';
    const asArr = yamlToJson(multi, { multiDocument: 'array', indent: 'minify' });
    expect(asArr.ok).toBe(true);
    if (asArr.ok) expect(asArr.output).toBe('[{"first":1},{"second":2}]');

    const firstOnly = yamlToJson(multi, { multiDocument: 'first', indent: 'minify' });
    expect(firstOnly.ok).toBe(true);
    if (firstOnly.ok) {
      expect(firstOnly.output).toBe('{"first":1}');
      expect(firstOnly.diagnostics.some((d) => d.code === 'YAML_EXTRA_DOCUMENTS_IGNORED')).toBe(
        true,
      );
    }

    const bomb = [
      'a0: &a0 ["x","x"]',
      'a1: &a1 [*a0,*a0,*a0,*a0,*a0,*a0,*a0,*a0]',
      'a2: &a2 [*a1,*a1,*a1,*a1,*a1,*a1,*a1,*a1]',
      'a3: &a3 [*a2,*a2,*a2,*a2,*a2,*a2,*a2,*a2]',
    ].join('\n');
    const bombRes = yamlToJson(bomb);
    expect(bombRes.ok).toBe(false);
    if (!bombRes.ok) expect(bombRes.diagnostics[0]?.code).toBe('YAML_ALIAS_LIMIT_EXCEEDED');

    const over = yamlToJson('a: ' + 'x'.repeat(YAML_HARD_BYTES));
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.diagnostics[0]?.code).toBe('INPUT_TOO_LARGE');
  });

  it('emits valid RFC 8259 numbers for every Core decimal spelling, matching the oracle', () => {
    const src = 'v: [012, +7, -007, 0, 000, 5., .5, -.5, +01.50, 1.e3, 90071992547409931234]';
    const res = yamlToJson(src, { indent: 'minify' });
    expect(res.ok).toBe(true);
    expect(res.output).toBe('{"v":[12,7,-7,0,0,5,0.5,-0.5,1.50,1e3,90071992547409931234]}');
    expect(JSON.parse(res.output ?? '')).toEqual(yamlOracle.parse(src, { schema: 'core' }));
  });

  it('rejects an unquoted value that contains a second mapping separator, like the oracle', () => {
    const src = 'title: Part 1: Setup';
    expect(() => yamlOracle.parse(src) as unknown).toThrow();
    const res = yamlToJson(src);
    expect(res.ok).toBe(false);
    expect(res.diagnostics[0]?.code).toBe('YAML_SYNTAX_ERROR');
    expect(yamlToJson('url: http://example.com:80/a\ntime: 12:30').ok).toBe(true);
  });
});
