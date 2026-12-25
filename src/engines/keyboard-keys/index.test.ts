import { describe, expect, it } from 'vitest';
import { engine, ROWS } from './index';

const ctx = { progress: () => undefined };

describe('keyboard keys', () => {
  it('names each key once', () => {
    const codes = ROWS.flat().map((k) => k.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(engine('keya', undefined, ctx).output).toBe('KeyA: A');
    expect(engine('Nope', undefined, ctx).diagnostics[0]?.code).toBe('KEY_UNKNOWN');
  });
});
