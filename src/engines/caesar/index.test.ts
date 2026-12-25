import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

describe('caesar cipher', () => {
  it('shifts letters only, and ROT13 undoes itself', () => {
    expect(engine('Hello, World!', undefined, ctx).output).toBe('Uryyb, Jbeyq!');
    expect(engine('Uryyb', undefined, ctx).output).toBe('Hello');
    expect(engine('abc xyz', { shift: 3 }, ctx).output).toBe('def abc');
    expect(engine('def', { shift: 3, decode: true }, ctx).output).toBe('abc');
    expect(engine('a', { shift: 26 }, ctx).diagnostics[0]?.code).toBe('CAESAR_INVALID_SHIFT');
  });
});
