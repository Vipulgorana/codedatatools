import { describe, expect, it } from 'vitest';
import { engine, beeps } from './index';

const ctx = { progress: () => undefined };

const code = (input: string) => engine(input, undefined, ctx).diagnostics[0]?.code;

const out = (input: string) => engine(input, undefined, ctx).output;

describe('Morse code', () => {
  it('writes and reads', () => {
    expect(out('SOS now')).toBe('... --- ... / -. --- .--');
    expect(out('... --- ... / -. --- .--')).toBe('SOS NOW');
    expect(out('··· ——— ···')).toBe('SOS');
    expect(out('é ô')).toBe('..-.. / ---');
  });
  it('names what has no sign', () => {
    expect(code('SOS ☂')).toBe('MORSE_UNKNOWN_CHARACTER');
    expect(code('.-.-.-.-')).toBe('MORSE_UNKNOWN_CODE');
    expect(code('  ')).toBe('MORSE_EMPTY_INPUT');
    expect(code('a'.repeat(100_001))).toBe('INPUT_TOO_LARGE');
  });
  it('times the tones', () => {
    expect(beeps('.- / .')).toEqual([
      { start: 0, length: 1 },
      { start: 2, length: 3 },
      { start: 12, length: 1 },
    ]);
  });
});
