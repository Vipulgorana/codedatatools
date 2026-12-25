import { describe, expect, it } from 'vitest';
import { engine, type StrengthData } from './index';

const ctx = { progress: () => undefined };
const check = (text: string) => engine(text, undefined, ctx).data as StrengthData;

describe('password strength', () => {
  it('rates common and patterned passwords low', () => {
    expect(check('P@ssw0rd').verdict).toBe('Very weak');
    expect(check('qwerty2024').verdict).toBe('Very weak');
    expect(check('aaaaaaaaaaaa').verdict).toBe('Very weak');
  });
  it('rates a long random one high and never repeats it', () => {
    const password = 'vT9#qLm2!xZp7&Ke';
    expect(check(password).verdict).toBe('Very strong');
    expect(engine(password, undefined, ctx).output).not.toContain(password);
  });
});
