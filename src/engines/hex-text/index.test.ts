import { describe, expect, it } from 'vitest';
import { engine, type HexTextOptions } from './index';

const run = (input: string, options?: HexTextOptions) =>
  engine(input, options, { progress: () => undefined });
const TEXT = 'Zoë 日本 🚀 \uFEFFx';
const hex = Buffer.from(TEXT, 'utf8').toString('hex');

describe('hex-text', () => {
  it('converts both ways, matching Buffer', () => {
    expect(run(hex).output).toBe(TEXT);
    expect(run(hex.toUpperCase()).output).toBe(TEXT);
    expect(run(TEXT, { direction: 'to-hex', separator: 'none' }).output).toBe(hex);
    expect(run('Hi', { direction: 'to-hex' }).output).toBe('48 69');
    expect(run('o~', { direction: 'to-hex', uppercase: true }).output).toBe('6F 7E');
  });

  it.each([
    '48 69',
    '48:69',
    '48-69',
    '0x48, 0x69',
    '0x480x69',
    '0x4869',
    '\\x48\\x69',
    '48\u00a069\n',
    '|48|69|',
  ])('reads %j', (input) => {
    expect(run(input)).toMatchObject({ ok: true, output: 'Hi', diagnostics: [] });
  });

  it('points to the first wrong character, short group and invalid byte', () => {
    expect(run('48 6G').diagnostics[0]).toMatchObject({ code: 'BYTES_INVALID_DIGIT', column: 5 });
    expect(run('48 🚀').diagnostics[0]?.message).toContain('"🚀"');
    expect(run('48\n6 9').diagnostics[0]).toMatchObject({
      code: 'BYTES_INCOMPLETE_GROUP',
      line: 2,
      column: 1,
    });
    // C3 starts a two-byte character, but 28 cannot continue it.
    expect(run('0x48 69c3 28').diagnostics[0]).toMatchObject({
      code: 'BYTES_INVALID_UTF8',
      column: 8,
    });
    expect(run(' , ').diagnostics[0]?.code).toBe('BYTES_NO_DIGITS');
  });

  it('can replace invalid bytes instead', () => {
    const res = run('48 ff 69', { invalid: 'replace' });
    expect(res.output).toBe('H\uFFFDi');
    expect(res.diagnostics[0]).toMatchObject({ code: 'BYTES_REPLACED', column: 4 });
  });
});
