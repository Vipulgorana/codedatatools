import { describe, expect, it } from 'vitest';
import { convertNumber, engine, type NumberBaseData, type NumberBaseOptions } from './index';

function values(input: string, options?: NumberBaseOptions): Record<string, string> {
  const res = convertNumber(input, options);
  if (!res.ok) throw new Error(res.diagnostics[0]?.message);
  return Object.fromEntries((res.data as NumberBaseData).rows.map((r) => [r.id, r.value]));
}
const notes = (input: string, options?: NumberBaseOptions) =>
  (convertNumber(input, options).data as NumberBaseData).notes;
const error = (input: string, options?: NumberBaseOptions) =>
  convertNumber(input, options).diagnostics[0];

// 2^200 + 12345678901234567890, converted with Python integers.
const BIG: Record<number, string> = {
  2: '100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001010101101010100101010011000110011101011000111110000101011010010',
  8: '4000000000000000000000000000000000000000000001255245230635307605322',
  10: '1606938044258990275541962092341162602522215339461694069869266',
  16: '10000000000000000000000000000000000AB54A98CEB1F0AD2',
  32: '1000000000000000000000000000AML59HJLHU2MI',
  36: 'BNKLG118COMHA6GQURY14067GUTQXBQTZJQBCNM',
};

describe('number-base', () => {
  it.each(Object.keys(BIG))('keeps every digit of a 201-bit number read in base %s', (from) => {
    const input = BIG[Number(from)] ?? '';
    for (const to of ['32', '36'])
      expect(values(input, { from, to })).toEqual({
        base2: BIG[2],
        base8: BIG[8],
        base10: BIG[10],
        base16: BIG[16],
        [`base${to}`]: BIG[Number(to)],
      });
  });

  it('returns the original number through every base', () => {
    for (let base = 2; base <= 36; base++) {
      for (const n of ['0', '1', '35', '9007199254740993', '18446744073709551615']) {
        const there = values(n, { from: '10', to: String(base) })[`base${base}`] ?? '';
        expect(there).toBe(BigInt(n).toString(base).toUpperCase());
        expect(values(there.toLowerCase(), { from: String(base) })['base10']).toBe(n);
      }
    }
  });

  it('converts fractions exactly, or cuts them and says so', () => {
    expect(values('0.625')).toMatchObject({ base2: '0.101', base8: '0.5', base16: '0.A' });
    expect(values('-10.01', { from: '2' })).toMatchObject({ base10: '-2.25', base16: '-2.4' });
    expect(values('.1', { from: '3', to: '9' })).toMatchObject({
      base10: `0.${'3'.repeat(64)}…`,
      base9: '0.3',
    });
    // Python fractions: 1/10 in base 2, 8 and 16.
    expect(values('0.1')).toMatchObject({
      base10: '0.1',
      base2: '0.0001100110011001100110011001100110011001100110011001100110011001…',
      base8: '0.0631463146314631463146314631463146314631463146314631463146314631…',
      base16: '0.1999999999999999999999999999999999999999999999999999999999999999…',
    });
    expect(notes('0.1').join(' ')).toContain(
      'never ends in binary, octal, hexadecimal, base 36, so it is cut after 64 digits',
    );
    expect(notes('0.5').join(' ')).not.toContain('never ends');
    expect(values('5.')['base10']).toBe('5');
    expect(values('1.500')['base10']).toBe('1.5');
  });

  it.each([
    ['255', 10, '255'],
    ['0xff', 16, '255'],
    ['0XFF', 16, '255'],
    ['-0b1010', 2, '-10'],
    ['0o755', 8, '493'],
    ['DEAD BEEF', 16, '3735928559'],
    ['c0de', 16, '49374'],
    ['1010', 10, '1010'],
    ['0755', 10, '755'],
    ['\u221242', 10, '-42'],
    [' + 7\n', 10, '7'],
    ['1_000_000', 10, '1000000'],
    ['1,234,567.5', 10, '1234567.5'],
    ['-0', 10, '0'],
  ])('detects how %j is written', (input, base, decimal) => {
    const res = convertNumber(input);
    expect((res.data as NumberBaseData).inputBase).toBe(base);
    expect(values(input)['base10']).toBe(decimal);
  });

  it('skips a prefix only when it belongs to the chosen base', () => {
    expect(values('0x1F', { from: '16' })['base10']).toBe('31');
    expect(values('0b1', { from: '16' })['base10']).toBe('177');
    expect(error('0x1F', { from: '10' })).toMatchObject({ code: 'BASE_INVALID_DIGIT', column: 2 });
  });

  it('hints at binary and octal when digits are read as decimal', () => {
    expect(notes('1010').join(' ')).toContain('set Input base to Binary');
    expect(notes('0755').join(' ')).toContain('set Input base to Octal');
    expect(notes('1010', { from: '10' })).toEqual(['Read as decimal.']);
  });

  it('shows two’s complement for a fixed width', () => {
    expect(values('-42', { bits: '8' })).toMatchObject({
      base2: '-101010',
      bitsBinary: '11010110',
      bitsHex: 'D6',
      bitsSigned: '-42',
      bitsUnsigned: '214',
    });
    expect(values('0xFFFFFFFF', { bits: '32' })['bitsSigned']).toBe('-1');
    expect(values('-1', { bits: '128' })['bitsHex']).toBe('F'.repeat(32));
    expect(values('5', { bits: '16' })['bitsBinary']).toBe('0000000000000101');
    for (const fits of ['-128', '255'])
      expect(values(fits, { bits: '8' })).toHaveProperty('bitsHex');
    for (const tooBig of ['-129', '256']) {
      expect(values(tooBig, { bits: '8' })).not.toHaveProperty('bitsHex');
      expect(notes(tooBig, { bits: '8' })).toContain(
        'This number does not fit in 8 bits, which hold -128 to 255.',
      );
    }
    expect(values('1.5', { bits: '8' })).not.toHaveProperty('bitsHex');
  });

  it('groups digits outward from the point', () => {
    expect(values('1234567.0625', { group: true })).toMatchObject({
      base10: '1 234 567.062 5',
      base2: '1 0010 1101 0110 1000 0111.0001',
      base16: '12 D687.1',
    });
    expect(values('-1', { group: true, bits: '16' })).toMatchObject({
      bitsBinary: '1111 1111 1111 1111',
      bitsUnsigned: '65 535',
    });
  });

  it.each([
    ['', 'BASE_EMPTY_INPUT', 1],
    ['0b102', 'BASE_INVALID_DIGIT', 5],
    ['12z4', 'BASE_INVALID_DIGIT', 3],
    ['🚀', 'BASE_INVALID_DIGIT', 1],
    ['1.2.3', 'BASE_INVALID_NUMBER', 4],
    ['1,5', 'BASE_INVALID_NUMBER', 2],
    ['10-3', 'BASE_INVALID_NUMBER', 3],
    ['0x', 'BASE_INVALID_NUMBER', 1],
    ['.', 'BASE_INVALID_NUMBER', 1],
    ['1'.repeat(4097), 'INPUT_TOO_LARGE', 1],
  ])('rejects %j', (input, code, column) => {
    expect(error(input)).toMatchObject({ code, column });
  });

  it('names the wrong digit and the digits that are allowed', () => {
    expect(error('1012', { from: '2' })?.message).toBe(
      '"2" at position 4 is not a digit in base 2, which uses 0 to 1.',
    );
    expect(error('G', { from: '16' })?.message).toContain('0 to 9 and A to F');
    expect(error('1', { from: '37' })?.code).toBe('BASE_UNSUPPORTED');
  });

  it('converts the longest input in every shape', () => {
    for (const input of ['Z'.repeat(4096), `.${'Z'.repeat(4095)}`])
      expect(convertNumber(input, { from: '36' }).ok).toBe(true);
    const longest = values(`0.${'0'.repeat(4093)}1`, { from: '2' });
    expect(longest['base10']).toHaveLength(4096);
    expect(longest['base10']).toMatch(/[1-9].*5$/);
  });

  it('reads the options written in documentation examples', () => {
    const ctx = { progress: () => undefined };
    expect(engine('value=-42 bits=8', undefined, ctx).output).toContain('8-bit hex: D6');
    expect(engine('0x1F4', undefined, ctx).output).toContain('Decimal: 500');
  });
});
