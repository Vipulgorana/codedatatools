import { describe, expect, it } from 'vitest';
import { encodeWav, engine, readTime } from './index';

const ctx = { progress: () => undefined };

describe('audio cutter', () => {
  it('writes a WAV header and the chosen samples', () => {
    const wav = encodeWav([Float32Array.from([0, 0.5, 1, -1])], 8000, 1, 3);
    expect(String.fromCharCode(...wav.subarray(0, 4))).toBe('RIFF');
    expect(wav).toHaveLength(48);
    expect(new DataView(wav.buffer).getInt16(46, true)).toBe(32767);
  });
  it('reads times', () => {
    expect(readTime('1:05.5')).toBe(65.5);
    expect(readTime('a')).toBeNull();
    expect(engine('start=0:05\nend=0:12.5', undefined, ctx).output).toBe('0:07.5 long');
    expect(engine('start=9\nend=1', undefined, ctx).diagnostics[0]?.code).toBe(
      'AUDIOCUT_BAD_RANGE',
    );
  });
});
