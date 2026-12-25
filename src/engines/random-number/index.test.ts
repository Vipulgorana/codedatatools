import { describe, expect, it } from 'vitest';
import { engine, type RandomNumberData } from './index';

const ctx = { progress: () => undefined };
const code = (input: string) => engine(input, undefined as never, ctx).diagnostics[0]?.code;

describe('random numbers', () => {
  it('stays in the range and repeats nothing when asked', () => {
    const { numbers } = engine('-5 to 4 count 10 unique', undefined, ctx).data as RandomNumberData;
    expect([...numbers].sort((a, b) => a - b)).toEqual([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4]);
    expect(code('1 to 3 count 4 unique')).toBe('RANDOM_INVALID_COUNT');
    expect(code('9 to 1')).toBe('RANDOM_INVALID_RANGE');
  });
});
