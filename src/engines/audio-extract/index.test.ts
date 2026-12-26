import { describe, expect, it } from 'vitest';
import { engine, wavSize } from '.';

const ctx = { progress: () => undefined };

describe('audio extract', () => {
  it('gives the size of the WAV file', () => {
    expect(wavSize(1, 2, 44100)).toBe(176_444);
    expect(engine('length=1:00', undefined, ctx)).toMatchObject({ ok: true });
    expect(engine('length=', undefined, ctx)).toMatchObject({ ok: false });
  });
});
