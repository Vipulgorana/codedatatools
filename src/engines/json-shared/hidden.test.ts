import { describe, expect, it } from 'vitest';
import { parseJsonAst } from './ast';
import { scanDocuments } from './lines';

const check = (input: string) => scanDocuments(input, { mode: 'validate' });
const repair = (input: string, edits: readonly { from: number; to: number; insert: string }[]) =>
  [...edits]
    .reverse()
    .reduce((text, e) => text.slice(0, e.from) + e.insert + text.slice(e.to), input);

describe('invisible characters in JSON', () => {
  it.each([
    ['{"a":1}\u200b', 'Zero width space (U+200B)', '{"a":1}'],
    ['\ufeff\ufeff{"a":1}', 'byte order mark) (U+FEFF)', '\ufeff{"a":1}'],
    ['{\u00a0"a":1}', 'No-break space (U+00A0)', '{ "a":1}'],
    ['{"a"\u200b:1}', 'Zero width space (U+200B)', '{"a":1}'],
    ['{"a":\u2060 1}', 'Word joiner (U+2060)', '{"a": 1}'],
    ['[1\u200e,2]', 'Left-to-right mark (U+200E)', '[1,2]'],
    ['[1,\u20282]', 'Line separator (U+2028)', '[1,\n2]'],
    ['[1\u{e0041}]', 'Tag character (U+E0041)', '[1]'],
    ['["a\u0003b"]', 'Control character (U+0003)', '["ab"]'],
  ])('names it and takes it out: %j', (input, name, fixed) => {
    for (const result of [check(input), parseJsonAst(input)]) {
      const problem = result.diagnostics[0];
      expect(result.ok).toBe(false);
      expect(problem?.message).toContain(name);
      const text = repair(input, problem?.fix?.edits ?? []);
      expect(text).toBe(fixed);
      expect(check(text).ok).toBe(true);
    }
  });

  it('takes out all of them at once, but none inside strings', () => {
    const input = '{\n\u00a0\u00a0"a\u200b\\"\u00a0": "x\u00a0y",\n\u00a0\u00a0"b": 2\u200b\n}';
    const problem = check(input).diagnostics[0];
    expect(problem?.message).toContain('5 such characters');
    expect(problem?.fix?.label).toBe('Fix all 5 characters');
    const text = repair(input, problem?.fix?.edits ?? []);
    expect(text).toBe('{\n  "a\u200b\\"\u00a0": "x\u00a0y",\n  "b": 2\n}');
    expect(check(text).ok).toBe(true);
  });

  it('gives the position in the input for JSON Lines', () => {
    const input = '{"a":1}\n{"a":2}\n{"a":\u200b3}';
    const problem = check(input).diagnostics[0];
    expect(problem).toMatchObject({ line: 3, column: 6, offset: 21 });
    expect(problem?.message).toMatch(/^Record 3: There is an invisible character here/);
    expect(repair(input, problem?.fix?.edits ?? [])).toBe('{"a":1}\n{"a":2}\n{"a":3}');
  });

  it('leaves visible mistakes and line breaks in strings as they were', () => {
    expect(check('{} x').diagnostics[0]?.message).toBe(
      'Expected one JSON value. More follows after the first one.',
    );
    expect(check('["a\nb"]').diagnostics[0]).toMatchObject({
      code: 'JSON_CONTROL_CHARACTER_IN_STRING',
      message: expect.stringContaining('real line break') as string,
    });
    expect(check('{"a\u200b":1}').ok).toBe(true);
  });
});
