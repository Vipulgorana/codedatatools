import { describe, expect, it } from 'vitest';
import { BLANK_CHARACTERS, engine as blank } from './index';

const ctx = { progress: () => undefined };

describe('blank characters', () => {
  it('says which ones a form would cut off', () => {
    const cut = BLANK_CHARACTERS.filter(
      ({ code }) => blank(String.fromCodePoint(code), undefined, ctx).diagnostics.length > 0,
    ).map((c) => c.name);
    expect(cut).toEqual(['No-break space', 'Em space', 'Thin space']);
  });

  it('describes a text', () => {
    expect(blank('Mia\u200bB', undefined, ctx).output).toBe(
      '5 characters, 7 bytes in UTF-8\n1 × Zero width space (U+200B)\n4 that you can see',
    );
    expect(blank('', undefined, ctx).diagnostics[0]?.code).toBe('BLANK_EMPTY_INPUT');
  });
});
