import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };
const out = (input: string) => engine(input, undefined as never, ctx).output ?? '';
const code = (input: string) => engine(input, undefined as never, ctx).diagnostics[0]?.code;

describe('integer calculator', () => {
  it('calculates in several bases with C precedence', () => {
    expect(out('0xFF + 0b1')).toContain('Decimal: 256');
    expect(out('2 + 3 * 4 << 1')).toContain('Decimal: 28');
    expect(engine('b1 + 1', { base: 16 }, ctx).output).toContain('Hexadecimal: 0xB2');
    expect(out('-7 / 2')).toContain('Decimal: -3');
    expect(code('1 / 0')).toBe('CALC_DIVIDE_BY_ZERO');
    expect(code('1 2')).toBe('CALC_SYNTAX');
    expect(code('1 << 5000')).toBe('CALC_TOO_LARGE');
  });
});
