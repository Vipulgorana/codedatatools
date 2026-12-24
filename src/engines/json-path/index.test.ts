import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseJsonAst, serializeCompactJson } from '../json-shared/ast';
import { engine } from './index';
import { evaluate, JsonPathError, normalizedPath, parseQuery } from './query';

interface Case {
  name: string;
  selector: string;
  invalid_selector?: boolean;
  document?: unknown;
  result?: unknown;
  results?: unknown[];
  result_paths?: string[];
  results_paths?: string[][];
}
const suite = JSON.parse(readFileSync('tests/fixtures/jsonpath-suite/cts.json', 'utf8')) as {
  tests: Case[];
};
const ctx = { progress: () => undefined };

describe('the official test suite of RFC 9535', () => {
  it('has all its cases', () => expect(suite.tests.length).toBeGreaterThan(700));

  it.each(suite.tests.map((t) => [t.name, t] as const))('%s', (_name, t) => {
    if (t.invalid_selector) {
      expect(() => parseQuery(t.selector)).toThrow(JsonPathError);
      return;
    }
    const parsed = parseJsonAst(JSON.stringify(t.document));
    if (!parsed.ok) throw new Error('the document of the case is not JSON');
    const matches = evaluate(parseQuery(t.selector), parsed.root, 1e6);
    const values = matches.map((m) => JSON.parse(serializeCompactJson(m.node)) as unknown);
    const paths = matches.map(normalizedPath);
    const allowed = (t.results ?? [t.result]).map((value, i) => ({
      values: value,
      paths: (t.results_paths ?? [t.result_paths])[i] ?? paths,
    }));
    expect(allowed).toContainEqual({ values, paths });
  });
});

describe('the tool', () => {
  const doc = '{"a": [{"n": 1.50, "id": 90071992547409931}, {"n": 2}]}';
  const run = (path: string, show?: string) =>
    engine(doc, { path, ...(show && { show: show as 'values' }) }, ctx);

  it('keeps numbers as they are written', () => {
    expect(run('$.a[0].*').output).toBe('[\n  1.50,\n  90071992547409931\n]\n');
  });
  it('shows paths, or both', () => {
    expect(run('$..n', 'paths').output).toBe(`[\n  "$['a'][0]['n']",\n  "$['a'][1]['n']"\n]\n`);
    expect(JSON.parse(run('$.a[1].n', 'both').output ?? '')).toEqual([
      { path: "$['a'][1]['n']", value: 2 },
    ]);
  });
  it('gives the position of a mistake and keeps an empty result valid', () => {
    expect(run('$.a[?@.n = 1]').diagnostics[0]?.message).toBe(
      'JSONPath, character 10: Compare with two equal signs: ==.',
    );
    expect(run('$.b').output).toBe('[]\n');
    expect(run('$.b').diagnostics[0]?.code).toBe('JSONPATH_NO_MATCH');
    expect(run('').ok).toBe(false);
  });
  it('reads JSON Lines, and reports mistakes in the document', () => {
    expect(engine('{"a":1}\n{"a":2}', { path: '$[*].a' }, ctx).output).toBe('[\n  1,\n  2\n]\n');
    expect(engine('{"a":}', { path: '$' }, ctx).diagnostics[0]?.code).toBe(
      'JSON_UNEXPECTED_CHARACTER',
    );
  });
  it('says that ^ and $ are ordinary characters', () => {
    expect(run("$.a[?match(@.id, '^9.*')]").diagnostics.map((d) => d.code)).toContain(
      'JSONPATH_ANCHOR',
    );
  });
  it('stops at 100,000 matches', () => {
    const list = `[${'0,'.repeat(100_000)}0]`;
    expect(engine(list, { path: '$[*]' }, ctx).diagnostics[0]?.code).toBe('OUTPUT_TOO_LARGE');
  });
});
