import { describe, expect, it } from 'vitest';
import { engine, convertRoman, toRoman } from './index';

const ctx = { progress: () => undefined };

const code = (input: string) => engine(input, undefined, ctx).diagnostics[0]?.code;

describe('Roman numerals', () => {
  it('goes both ways for every number', () => {
    for (let n = 1; n <= 3999; n++) {
      const back = convertRoman(toRoman(n));
      expect(back.ok && back.data.number).toBe(n);
    }
    expect(engine('1994', undefined, ctx).output?.split('\n')[0]).toBe('1994 = MCMXCIV');
  });
  it('names unusual spellings and what is no numeral', () => {
    expect(code('IIII')).toBe('ROMAN_NOT_STANDARD');
    expect(code('0')).toBe('ROMAN_OUT_OF_RANGE');
    expect(code('4000')).toBe('ROMAN_OUT_OF_RANGE');
    expect(code('hello')).toBe('ROMAN_NOT_A_NUMBER');
    expect(code('')).toBe('ROMAN_EMPTY_INPUT');
  });
});
