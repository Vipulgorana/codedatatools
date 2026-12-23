import { describe, expect, it } from 'vitest';
import { DEDUPE_LINES_CODES, engine, type DedupeLinesOptions } from './index';

const run = (input: string, options?: DedupeLinesOptions) =>
  engine(input, options, { progress: () => undefined });
const out = (input: string, options?: DedupeLinesOptions) => run(input, options).output;
const codes = (input: string, options?: DedupeLinesOptions) =>
  run(input, options).diagnostics.map((d) => d.code);

describe('lines-dedupe engine', () => {
  it('keeps the first of each line, in order', () => {
    const result = run('b\na\nb\nc\na');
    expect(result.output).toBe('b\na\nc');
    expect(result.diagnostics).toEqual([
      {
        severity: 'info',
        code: 'LINES_REMOVED',
        message: '2 lines removed, 3 lines left.',
        line: 3,
        column: 1,
        offset: 4,
      },
    ]);
    expect(run('a\nb').diagnostics).toEqual([]);
  });

  it.each([
    ['last', 'c\nb\na'],
    ['once', 'c'],
    ['repeated', 'a\nb'],
    ['all', 'a\nb\na\nc\nb\na'],
  ] as const)('keeps %s', (keep, expected) => {
    expect(out('a\nb\na\nc\nb\na', { keep })).toBe(expected);
  });

  it('leaves blank lines alone unless they are to be removed', () => {
    expect(out('a\n\nb\n\na\n \nc')).toBe('a\n\nb\n\n \nc');
    expect(out('a\n\nb\n\na\n \nc', { removeEmpty: true })).toBe('a\nb\nc');
    expect(run('a\n\n\nb', { removeEmpty: true }).diagnostics[0]).toMatchObject({
      message: '2 empty lines removed, 2 lines left.',
      line: 2,
      offset: 2,
    });
  });

  it('compares case and spaces as asked', () => {
    expect(out('Ann\nann\nANN')).toBe('Ann\nann\nANN');
    expect(out('Ann\nann\nANN', { ignoreCase: true })).toBe('Ann');
    expect(out('a \n a\n\ta')).toBe('a \n a\n\ta');
    expect(codes('x\na \na')).toEqual(['LINES_SPACES_DIFFER']);
    expect(run('x\na \na').diagnostics[0]).toMatchObject({ line: 3, offset: 5 });
    expect(out(' a \na', { trim: true })).toBe('a');
    expect(codes('a \nA', { ignoreCase: true })).toEqual(['LINES_SPACES_DIFFER']);
  });

  it('sorts numbers by value, and accents next to their letter', () => {
    const list = 'item 10\nitem 2\n\nZoe\nélan\neast\nItem 2';
    expect(out(list, { sort: 'asc' })).toBe('east\nélan\nitem 2\nItem 2\nitem 10\nZoe');
    expect(out(list, { sort: 'desc' })?.split('\n')[0]).toBe('Zoe');
    // As the page says: only whole numbers without a sign are compared by value.
    expect(out('1.10\n1.5', { sort: 'asc' })).toBe('1.5\n1.10');
    expect(out('b\na\nb', { keep: 'all', sort: 'asc' })).toBe('a\nb\nb');
  });

  it('keeps the kind of line break and the last one', () => {
    expect(out('a\r\nb\r\na\r\n')).toBe('a\r\nb\r\n');
    expect(out('a\rb\ra')).toBe('a\rb');
    expect(out('a\na\n')).toBe('a\n');
  });

  it('handles names of object members, empty input and empty results', () => {
    expect(out('__proto__\nconstructor\n__proto__')).toBe('__proto__\nconstructor');
    expect(codes(' \n\t\n')).toEqual(['LINES_EMPTY_INPUT']);
    expect(codes('a\na', { keep: 'once' })).toEqual(['LINES_REMOVED', 'LINES_NONE_LEFT']);
    expect(out('a\na\n', { keep: 'once' })).toBe('');
    for (const c of codes('a\na \na', {})) expect(DEDUPE_LINES_CODES).toContain(c);
  });

  it('gives the same lines as a plain Set on a large list', () => {
    const lines = Array.from({ length: 200_000 }, (_, i) => `row ${(i * 7919) % 50_021}`);
    const start = performance.now();
    expect(out(lines.join('\n'))).toBe([...new Set(lines)].join('\n'));
    expect(performance.now() - start).toBeLessThan(5_000);
  });
});
