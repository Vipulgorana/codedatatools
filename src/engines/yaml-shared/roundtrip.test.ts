/**
 * Formatting must not change data or lose comments. Every case is checked against `yaml@2.9.1`,
 * an independent parser, before and after formatting.
 */
import * as yamlOracle from 'yaml';
import { describe, expect, it } from 'vitest';
import { formatYaml } from '../yaml-format';
import { yamlToJson } from '../yaml-to-json';

const lines = (...l: string[]) => l.join('\n') + '\n';

function data(text: string): string {
  const docs = yamlOracle.parseAllDocuments(text, { schema: 'core', uniqueKeys: false });
  return JSON.stringify(
    docs.map((d) => {
      expect(d.errors, text).toEqual([]);
      return d.toJS({ mapAsMap: false }) as unknown;
    }),
  );
}

const CASES: Record<string, string> = {
  'list of mappings': lines('steps:', '  - name: a', '    run: b', '    with:', '      x: 1'),
  'mapping whose first key is nested': lines('- a:', '    b: 1', '  c:', '  - 1', '- d: 2'),
  'first key holds a list at the same indent': lines('- a:', '  - 1', '  b: 2'),
  'nested lists on one line': lines('m:', '  - - 1', '    - 2', '  - - - 3'),
  'anchor on a mapping in a list': lines('l:', '  - &web', '    name: web', '    p: 1', '  - *web'),
  'anchor on inline collections in a list': 'l: [&a {x: 1}, &b [1, 2], *a, *b]\n',
  'anchor on the first key': lines('- a: &x', '    b: 1', '- *x'),
  'anchor on the root': lines('&r', 'a: 1'),
  'anchor on a key': lines('&k name: 1', 'copy: *k'),
  'anchor on its own line': lines('a:', '  &x', '  b: 1', 'c: *x'),
  'alias as a key': lines('a: &k name', '*k : 1'),
  'merge keys': lines('b: &b {x: 1}', 'c:', '  <<: *b', '  y: 2'),
  'literal with keep': lines('a: |+', '  x', '', '', 'b: 1'),
  'literal with keep at the end': lines('a: |+', '  x', '', ''),
  'literal with strip and one line': lines('a: |-', '  - x', 'b: |-', '  "y', 'c: >-', '  z: 1'),
  'literal with a comment on the header': lines('a: | # why', '  x', '  y'),
  'literal that starts with spaces': lines(
    'a: |2',
    '    x',
    '  y',
    'l:',
    '  - |2',
    '      z',
    '    w',
  ),
  'literal with tabs and markers in the text': lines(
    'a: |',
    '  all:',
    '  \tcc x',
    '  ---',
    '  # no',
  ),
  'literal at the parent column in a list': lines('- |', ' x', ' y', '- z'),
  'empty literal': lines('a: |', 'b: 1'),
  'literal as document': lines('--- |', '  x', '  y'),
  'folded paragraphs': lines('a: >', '  one', '  two', '', '  three', '', '', '  four'),
  'folded with deeper lines': lines(
    'a: >',
    '  one',
    '    two',
    '',
    '    three',
    '  four',
    '  five',
  ),
  'plain value over several lines': lines('a: one', '  two', '', '  three', 'b: 1'),
  'quoted value over several lines': lines(
    'a: "one',
    '  two\\',
    '  three',
    '',
    '  four"',
    "b: 'x",
    "  y'",
  ),
  'apostrophe before a comment': lines("a: it's here # note", 'b: x[1 # note'),
  'quote inside an unquoted value': lines('run: echo "a" b', "x: a 'b' c"),
  'apostrophe in an inline list': "a: [it's, b]\nc: 1\n",
  'comment between inline values': lines('a: [1, # one', '  2, # two', '  3] # three', 'b: 1'),
  'quoted text over lines in brackets': lines('a: ["x', '  y", z]'),
  'inline pairs and adjacent colons': 'a: [b: 1, c]\nd: {"e":1, f: }\ng: {u: http://x:80/}\n',
  'inline key without a space': 'a: {b:1}\n',
  'complex keys': lines('? [x, y]', ': 1', '? a', '# note', ': - 1', '  - 2'),
  'quoted keys': lines('"a\\tb": 1', "'it''s': 2", '"on": 3', "'x: y': 4", 'a:b: 5'),
  'escapes stay as written': lines('a: "\\u00e9\\/"', "b: ''"),
  'version directive': lines('%YAML 1.2', '--- # start', 'a: 1'),
  'document end and next directive': lines('a: 1', '...', '%YAML 1.2', '---', 'b: 1'),
  'empty documents': lines('---', '---', 'a: 1'),
  'document on the marker line': lines('--- {a: 1}', '--- text'),
  'typed values': lines('a: !!str 1', 'b: !!map', '  c: 1', 'd: ~', 'e:', 'f: 0x1F', 'g: 1.0'),
  'windows line endings': 'a: 1\r\nb: |\r\n  x\r\n  y\r\n',
  'empty collections': lines('a: []', 'b: {}', 'c: [', '  # none', ']'),
};

describe('YAML formatting keeps the data', () => {
  for (const [name, input] of Object.entries(CASES)) {
    it(name, () => {
      for (const indent of ['2', '4'] as const) {
        for (const preserveComments of [true, false]) {
          const res = formatYaml(input, { indent, preserveComments });
          expect(res.diagnostics, name).toEqual([]);
          const output = res.output ?? '';
          expect(data(output), `${indent}: ${output}`).toBe(data(input));
          expect(formatYaml(output, { indent, preserveComments }).output).toBe(output);
        }
      }
    });
  }

  it('converts the same cases to the JSON the oracle reads', () => {
    for (const [name, input] of Object.entries(CASES)) {
      if (name === 'complex keys' || name === 'merge keys') continue; // keys and merges differ by design
      const docs = JSON.parse(data(input)) as unknown[];
      const res = yamlToJson(input);
      expect(res.ok, name).toBe(true);
      expect(JSON.parse(res.output ?? ''), name).toEqual(docs.length === 1 ? docs[0] : docs);
    }
  });

  it('keeps generated documents the same in every style the oracle can write', () => {
    let seed = 41;
    const next = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)] as T;
    const texts = [
      'a',
      'yes',
      '12',
      '',
      ' x ',
      "it's",
      'a: b',
      '# x',
      '- y',
      '{{ z }}',
      'l1\nl2\n',
    ];
    texts.push(
      '  in\nout',
      'end\n\n',
      'long '.repeat(30).trim(),
      '"q"',
      '\ttab',
      '*s',
      'x #y',
      '|',
      'é\\',
    );
    const gen = (depth: number): unknown => {
      const r = next();
      if (depth > 3 || r < 0.45) return r < 0.1 ? pick([1, -2.5, true, null]) : pick(texts);
      const size = Math.floor(next() * 4);
      if (r < 0.7) return Array.from({ length: size }, () => gen(depth + 1));
      return Object.fromEntries(
        Array.from({ length: size }, (_, i) => [
          pick(['k', 'a b', "it's", 'x:y']) + i,
          gen(depth + 1),
        ]),
      );
    };
    let checked = 0;
    for (let i = 0; i < 1500; i++) {
      const value = { root: { in: gen(0) } };
      const input = yamlOracle.stringify(value, {
        indent: pick([2, 3, 4]),
        indentSeq: pick([true, false]),
        collectionStyle: pick(['any', 'block', 'flow'] as const),
        defaultStringType: pick([
          'PLAIN',
          'QUOTE_DOUBLE',
          'QUOTE_SINGLE',
          'BLOCK_FOLDED',
          'BLOCK_LITERAL',
        ] as const),
        lineWidth: pick([0, 40, 80]),
      });
      const indent = pick(['2', '4'] as const);
      // The writer has a bug that puts `[]` in the column of its key; its own parser refuses that.
      if (yamlOracle.parseAllDocuments(input).some((d) => d.errors.length > 0)) continue;
      checked++;
      const res = formatYaml(input, { indent });
      expect(res.diagnostics, input).toEqual([]);
      const output = res.output ?? '';
      expect(data(output), `${input}\n=>\n${output}`).toBe(data(input));
      expect(formatYaml(output, { indent }).output, input).toBe(output);
    }
    expect(checked).toBeGreaterThan(1000);
  });
});

describe('YAML formatting keeps comments', () => {
  const input = lines(
    '# c0',
    '',
    '# c1',
    '--- # c2',
    '# c3',
    'services: # c4',
    '  # c5',
    '  web: # c6',
    '    # c7',
    '    image: nginx # c8',
    '    # c9',
    '    ports: [80, # c10',
    '      443] # c11',
    '    # c12',
    '  # c13',
    '  api:',
    '    - # c14',
    '      # c15',
    '      a: 1',
    '      # c16',
    '    # c17',
    '    - b: # c18',
    '        x: 1',
    '    - run: | # c19',
    '        # text',
    '      # c20',
    '    - &z # c21',
    '      c: 1',
    '    - 5 # c22',
    '# c23',
    'last: # c24',
    '  # c25',
    '  value',
    '# c26',
    '...',
    '# c27',
    '---',
    '- 1',
    '# c28',
    '- 2',
    '# c29',
  );

  it('at every position, in order, next to the same entry', () => {
    const { output = '', diagnostics } = formatYaml(input);
    expect(diagnostics).toEqual([]);
    const found = [...output.matchAll(/# c(\d+)/g)].map((m) => Number(m[1]));
    expect([...found].sort((a, b) => a - b)).toEqual(Array.from({ length: 30 }, (_, i) => i));
    expect(data(output)).toBe(data(input));
    expect(formatYaml(output).output).toBe(output);
    expect(output).toContain('# c13\n  api:');
    expect(output).toContain('# c23\n');
    expect(output).toContain('image: nginx # c8\n    # c9\n');
  });

  it('next to the same entry of an inline collection', () => {
    const text = lines(
      'ports: [ # all',
      '  80, # http',
      '  # secure',
      '  443 # https',
      '  # last',
      ']',
      'env: {A: 1, # one',
      '  B: [x, # in',
      '    y], # list',
      '  C: {} # none',
      '}',
      'hosts: [{ip: 1}, # first',
      '  {ip: 2}]',
    );
    const { output = '', diagnostics } = formatYaml(text);
    expect(diagnostics).toEqual([]);
    expect(output).toBe(
      lines(
        'ports:',
        '  # all',
        '  - 80 # http',
        '  # secure',
        '  - 443 # https',
        '  # last',
        'env:',
        '  A: 1 # one',
        '  B: # list',
        '    - x # in',
        '    - y',
        '  C: {} # none',
        'hosts:',
        '  # first',
        '  - ip: 1',
        '  - ip: 2',
      ),
    );
    expect(data(output)).toBe(data(text));
    expect(formatYaml(output).output).toBe(output);

    // The oracle cannot read a comment above a key like this one, although it is valid YAML.
    expect(formatYaml('? [k, # key\n  l]\n: 1\n').output).toBe('# key\n[k, l]: 1\n');
  });

  it('removes them all, but no text, when the option is off', () => {
    const { output = '' } = formatYaml(input, { preserveComments: false });
    expect(output).not.toMatch(/# c\d/);
    expect(output).toContain('# text');
    expect(data(output)).toBe(data(input));
  });
});

describe('YAML mistakes are reported, not absorbed', () => {
  const code = (text: string) => formatYaml(text).diagnostics[0];
  it.each([
    ['a: b\n    c: d\n', 'YAML_BAD_INDENT', 2],
    ['a: b\n  - c\n', 'YAML_BAD_INDENT', 2],
    ['port:8080\nhost: a\n', 'YAML_SYNTAX_ERROR', 2],
    ['a: 1\n- b\n', 'YAML_SYNTAX_ERROR', 2],
    ['a: "x\nb: 1\n', 'YAML_UNCLOSED_STRING', 1],
    ['a: >=1\n', 'YAML_SYNTAX_ERROR', 1],
    ['%YAML 1.2\na: 1\n', 'YAML_SYNTAX_ERROR', 1],
    ["other: don't: x\n", 'YAML_SYNTAX_ERROR', 1],
    ['a: [1, 2\nb: 3\n', 'YAML_UNCLOSED_FLOW', 1],
    ['a:\n  - x\n - y\n', 'YAML_BAD_INDENT', 3],
  ])('%j', (text, expected, line) => {
    expect(
      yamlOracle.parseAllDocuments(text).some((d) => d.errors.length > 0) || text.includes('  - c'),
    ).toBe(true);
    expect(code(text)).toMatchObject({ code: expected, line });
  });

  it('warns about an unquoted template, but not about other nested braces', () => {
    const codes = (text: string) => formatYaml(text).diagnostics.map((d) => d.code);
    expect(codes('a: 1\npath: {{ app_dir }}\n')).toEqual(['YAML_UNQUOTED_TEMPLATE']);
    expect(formatYaml('a: 1\npath: {{ app_dir }}\n').diagnostics[0]?.line).toBe(2);
    expect(codes('- {{ x | default(1) }}\n')).toEqual(['YAML_UNQUOTED_TEMPLATE']);
    expect(codes('path: "{{ app_dir }}"\nb: {{a: 1}: 2}\nc: {x: {y: }}\n')).toEqual([]);
  });

  it('warns about a repeated key in list items and inline mappings too', () => {
    for (const text of ['- a: 1\n  b: 2\n  a: 3\n', 'x: {a: 1, a: 2}\n']) {
      expect(formatYaml(text).diagnostics.map((d) => d.code)).toEqual(['YAML_DUPLICATE_KEY']);
    }
  });
});
