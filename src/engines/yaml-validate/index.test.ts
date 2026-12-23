import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { engine, MAX_LISTED_WARNINGS, YAML_VALIDATOR_CODES } from './index';

const run = (input: string) => engine(input, undefined, { progress: () => undefined });
const codes = (input: string) => run(input).diagnostics.map((d) => d.code);
/** The `yaml` package (test only) is the second opinion on what is valid. */
const secondOpinion = (input: string) =>
  [YAML.parseAllDocuments(input, { uniqueKeys: false, logLevel: 'silent' })]
    .flat()
    .every((d) => 'errors' in d && d.errors.length === 0);

describe('valid files', () => {
  it.each([
    ['a: 1', ''],
    ['- a\n- b: [1, {c: d}]\n', ''],
    ['# only a comment\nkey: "value"\n---\nsecond: 1\n...\n', ''],
    ['a: http://x:80/#y\nb: a-b\nc: -1\nd: "- x"\ne: x, y\nf: a [b] {c}\n', ''],
    ['a: &x 1\nb: *x\n', ''],
    ['A: !Ref B\nC: !If [a, b, !Sub "${c}"]\nD: !Join\n  - ","\n  - - a\n    - b\n', ''],
    ['text: |\n  @not a value\n  }\n', ''],
    ['a:\nb: []\nc: {}\nd: [1, 2, ]\n', ''],
  ])('%j', (input) => {
    expect(secondOpinion(input)).toBe(true);
    expect(run(input)).toMatchObject({ ok: true, diagnostics: [] });
  });

  it('describes what it found and never the values', () => {
    const { output } = run('a: &x secret\nb: [*x, !Ref q]\n---\n- 1\n');
    expect(output).toBe(
      [
        'The YAML syntax is valid.',
        'Field names and allowed values were not checked.',
        '',
        'Documents: 2',
        'Document 1: mapping with 2 keys',
        'Document 2: list with 1 item',
        'Values: 3',
        'Deepest level: 2',
        'Anchors: 1, aliases: 1',
        'Custom tags: !Ref (accepted; only your program knows their meaning)',
      ].join('\n'),
    );
  });
});

describe('invalid files', () => {
  it.each([
    ['a: 1\n\tb: 2', 'YAML_TAB_INDENT', 2, 1],
    ['a: 1\n  b: 2', 'YAML_BAD_INDENT', 2, 3],
    ['a: "x', 'YAML_UNCLOSED_STRING', 1, undefined],
    ['a: [1, 2', 'YAML_UNCLOSED_FLOW', 1, undefined],
    ['a: "\\d"', 'YAML_INVALID_ESCAPE', 1, undefined],
    ['title: Part 1: Setup', 'YAML_SYNTAX_ERROR', 1, undefined],
    ['a: 1\nuser: @name', 'YAML_SYNTAX_ERROR', 2, 7],
    ['a: `x`', 'YAML_SYNTAX_ERROR', 1, 4],
    ['a: %x', 'YAML_SYNTAX_ERROR', 1, 4],
    ['a: - b', 'YAML_SYNTAX_ERROR', 1, 4],
    ['a: -', 'YAML_SYNTAX_ERROR', 1, 4],
    ['a: [-, b]', 'YAML_SYNTAX_ERROR', 1, 5],
    ['a: ]', 'YAML_SYNTAX_ERROR', 1, 4],
    ['a: [1,, 2]', 'YAML_SYNTAX_ERROR', 1, 6],
    ['a: {,b: 1}', 'YAML_SYNTAX_ERROR', 1, 5],
    ['a: [b{c, d]', 'YAML_SYNTAX_ERROR', 1, 5],
    ['a: !x[b', 'YAML_INVALID_TAG', 1, 4],
  ])('%j', (input, code, line, column) => {
    expect(secondOpinion(input)).toBe(false);
    const result = run(input);
    expect(result.ok).toBe(false);
    expect(result.diagnostics[0]).toMatchObject({ code, line, ...(column && { column }) });
  });

  it('needs an anchor before its alias, in the same document', () => {
    expect(run('b: 1\na: *x\nx: &x 1').diagnostics).toMatchObject([
      { code: 'YAML_UNKNOWN_ALIAS', line: 2, column: 4 },
    ]);
    expect(codes('a: &x 1\n---\nb: *x')).toEqual(['YAML_UNKNOWN_ALIAS']);
  });

  it('has nothing to check in an empty input', () => {
    for (const blank of ['', ' \n', '\uFEFF\n']) expect(codes(blank)).toEqual(['YAML_EMPTY_INPUT']);
  });
});

describe('values that YAML versions read differently', () => {
  // The YAML 1.1 schema of the `yaml` package is the independent reading.
  const old = (raw: string): unknown => YAML.parse(raw, { version: '1.1' });
  it.each(['yes', 'No', 'ON', 'off'])('%s is a boolean in YAML 1.1', (word) => {
    expect(typeof old(word)).toBe('boolean');
    const [warning] = run(`a: ${word}`).diagnostics;
    expect(warning).toMatchObject({ code: 'YAML_11_BOOLEAN', line: 1, column: 4 });
    expect(warning?.message).toContain(`read it as ${String(old(word))}.`);
  });

  it.each(['0644', '-017', '22:22', '1:30:05', '1_000', '+1_0'])('%s is another number', (raw) => {
    const [warning] = run(`a: ${raw}`).diagnostics;
    expect(warning?.code).toBe('YAML_11_NUMBER');
    expect(warning?.message).toMatch(new RegExp(`number ${String(old(raw))}\\.`));
    expect(YAML.parse(raw)).not.toEqual(old(raw));
  });

  it.each(['3.10', '1.20', '10.0100'])('%s loses its zero', (raw) => {
    const [warning] = run(`a: ${raw}`).diagnostics;
    expect(warning?.code).toBe('YAML_DROPPED_ZERO');
    expect(warning?.message).toContain(`becomes ${String(YAML.parse(raw))}.`);
  });

  it.each([
    '"yes"',
    "'0644'",
    'yesterday',
    '0',
    '00',
    '07',
    '-007',
    '10',
    '1.0',
    '1.25',
    '8080:80',
    '12:75',
    '1.2.0',
  ])('%s needs no warning', (raw) => expect(codes(`a: ${raw}`)).toEqual([]));

  it('points at the value, not at its entry, its key or a comment', () => {
    const input = '# yes\nno: "x" # yes\nyes: {b: [off, yes]} # on\nc:\n  - on\n';
    expect(run(input).diagnostics.map((d) => input.slice(d.offset).split(/\W/)[0])).toEqual([
      'no',
      'yes',
      'off',
      'yes',
      'on',
    ]);
    expect(run(input).diagnostics.map((d) => [d.line, d.column])).toEqual([
      [2, 1],
      [3, 1],
      [3, 11],
      [3, 16],
      [5, 5],
    ]);
  });

  it('knows the trigger key of a GitHub workflow, and only that one', () => {
    expect(codes('on: push\njobs: {}')).toEqual([]);
    expect(codes('on: push')).toEqual(['YAML_11_BOOLEAN']);
    expect(codes('on: push\njobs: {a: {on: 1}}')).toEqual(['YAML_11_BOOLEAN']);
  });

  it('reports repeated keys, templates and text without a space after the colon', () => {
    expect(run('a: 1\nb: 2\na: 3').diagnostics).toMatchObject([
      { code: 'YAML_DUPLICATE_KEY', line: 3, column: 1 },
    ]);
    expect(codes('a: {{ b }}')).toEqual(['YAML_UNQUOTED_TEMPLATE']);
    expect(codes('port:8080')).toEqual(['YAML_ONLY_TEXT']);
    expect(codes('http://example.com')).toEqual(['YAML_ONLY_TEXT']);
  });

  it('lists a limited number, in the order of the file', () => {
    const { diagnostics, output } = run('- yes\n'.repeat(80));
    expect(diagnostics).toHaveLength(MAX_LISTED_WARNINGS + 1);
    expect(diagnostics.at(-1)).toMatchObject({ code: 'YAML_MORE_WARNINGS', line: 51 });
    expect(diagnostics.at(-1)?.message).toMatch(/^30 more warnings/);
    expect(output).toContain('with 80 warnings');
  });

  it('exports every code it uses', () => {
    for (const input of ['a: yes', 'a: 010', 'a: 1.10', 'a: @', 'a: *b'])
      for (const code of codes(input)) expect(YAML_VALIDATOR_CODES).toContain(code);
  });
});
