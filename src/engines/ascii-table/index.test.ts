import { describe, expect, it } from 'vitest';
import { engine, ASCII, searchAscii } from './index';

const ctx = { progress: () => undefined };

const code = (input: string) => engine(input, undefined, ctx).diagnostics[0]?.code;

describe('ASCII table', () => {
  it('has all 128 codes', () => {
    expect(ASCII).toHaveLength(128);
    expect(ASCII[65]).toMatchObject({ hex: '41', octal: '101', binary: '01000001', char: 'A' });
  });
  it('finds by sign, number, escape and name', () => {
    expect(searchAscii('A')[0]?.code).toBe(65);
    expect(searchAscii('7')[0]?.code).toBe(55);
    expect(searchAscii('0x41').map((r) => r.code)).toEqual([65]);
    expect(searchAscii('\\n')[0]?.code).toBe(10);
    expect(searchAscii('tab').map((r) => r.code)).toEqual([9, 11]);
    expect(code('é')).toBe('ASCII_NOTHING_FOUND');
  });
});
