import { describe, expect, it } from 'vitest';
import { engine, type InvisibleOptions } from './index';

const ctx = { progress: () => undefined };
const clean = (text: string, options?: InvisibleOptions) => engine(text, options, ctx);

describe('hidden characters', () => {
  it.each([
    ['a\u00a0b\u2003c', 'a b c'],
    ['a\u200bb\ufeff\u00ad\u202e\u2060', 'ab'],
    ['a\u2028b\u2029', 'a\nb\n'],
    ['a\u0000\u009fb\tc\r\n', 'ab\tc\r\n'],
    ['x\u{e0041}\u{e0042}y', 'xy'],
    ['a\ufe0fb\u200dc', 'abc'],
  ])('%j becomes %j', (input, output) => expect(clean(input).output).toBe(output));

  it.each([
    '👩\u200d💻',
    '❤\ufe0f',
    '1\ufe0f\u20e3',
    '🧑🏽\u200d⚕\ufe0f',
    '🏳\ufe0f\u200d🌈',
    '👨\u200d👩\u200d👧',
    '🏴\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}',
    'می\u200cخواهم',
    'क्\u200dष',
  ])('leaves %s alone', (text) => {
    const result = clean(text);
    expect(result.output).toBe(text);
    expect(result.diagnostics.map((d) => d.code)).toEqual(['HIDDEN_NONE', 'HIDDEN_KEPT']);
  });

  it('counts each kind and names its first place', () => {
    const { diagnostics } = clean('ab\n\u200bc\u200b\u00a0');
    expect(diagnostics.map((d) => [d.message, d.line, d.column])).toEqual([
      ['Zero width space, U+200B: 2 times, first here.', 2, 1],
      ['No-break space, U+00A0: once.', 2, 4],
    ]);
  });

  it('marks them, and straightens quotes only when asked', () => {
    expect(clean('“a”\u200b', { show: 'marked' }).output).toBe('“a”[U+200B]');
    expect(clean('“it’s” – 1…', { plainPunctuation: true }).output).toBe('"it\'s" - 1...');
  });
});
