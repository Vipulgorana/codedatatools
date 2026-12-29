import { describe, expect, it } from 'vitest';
import { engine, type BinaryTextOptions } from './index';

const run = (input: string, options?: BinaryTextOptions) =>
  engine(input, options, { progress: () => undefined });
/** Independent of the engine: Node's own UTF-8 encoder. */
const bits = (s: string, separator = ' ') =>
  [...Buffer.from(s, 'utf8')].map((b) => b.toString(2).padStart(8, '0')).join(separator);
const TEXT = 'Hi, Zoë 日本 🚀\n\t\0';

describe('binary-text', () => {
  it('translates text to UTF-8 bytes and back', () => {
    expect(run('Hi').output).toBe('01001000 01101001');
    expect(run(TEXT).output).toBe(bits(TEXT));
    expect(run(TEXT, { separator: 'none' }).output).toBe(bits(TEXT, ''));
    expect(run(bits(TEXT)).output).toBe(TEXT);
    expect(run(bits(TEXT, '')).output).toBe(TEXT);
  });

  it('round-trips across the internal chunk size', () => {
    const long = 'aé🚀'.repeat(5_000);
    expect(run(long).output).toBe(bits(long));
    expect(run(bits(long)).output).toBe(long);
  });

  it.each([
    '01001000,01101001',
    '0b01001000 0b01101001',
    '01001000\r\n01101001',
    '01001000_01101001',
  ])('reads %j', (input) => {
    expect(run(input)).toMatchObject({ ok: true, output: 'Hi', diagnostics: [] });
  });

  it('reads seven-bit ASCII with a warning', () => {
    const res = run('1001000 1101001');
    expect(res.output).toBe('Hi');
    expect(res.diagnostics.map((d) => d.code)).toEqual(['BYTES_SEVEN_BIT_GROUPS']);
  });

  it('detects the direction, and a chosen direction wins', () => {
    expect(run('101').output).toBe(bits('101'));
    expect(run('10 apples').output).toBe(bits('10 apples'));
    expect(run('01001000', { direction: 'to-binary' }).output).toBe(bits('01001000'));
    expect(run('hello', { direction: 'to-text' }).diagnostics[0]).toMatchObject({
      code: 'BYTES_INVALID_DIGIT',
      column: 1,
    });
  });

  it('points to an incomplete group', () => {
    expect(run('01001000 0110100').diagnostics[0]).toMatchObject({
      code: 'BYTES_INCOMPLETE_GROUP',
      column: 10,
    });
    expect(run('0100 1000').ok).toBe(false);
  });

  it('limits the output and rejects lone surrogates', () => {
    expect(run('a'.repeat(22_500_000)).diagnostics[0]?.code).toBe('OUTPUT_TOO_LARGE');
    expect(run('ab\uD800').diagnostics[0]).toMatchObject({
      code: 'INPUT_INVALID_UNICODE',
      column: 3,
    });
  });
});
