import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };
const out = (input: string) => engine(input, undefined as never, ctx).output ?? '';
const code = (input: string) => engine(input, undefined as never, ctx).diagnostics[0]?.code;

describe('age', () => {
  it('counts years, months and days', () => {
    expect(out('1990-05-14 to 2026-01-01')).toContain('Age: 35 years, 7 months, 18 days');
    expect(out('2004-02-29 to 2025-02-28')).toContain('Today, turning 21');
    expect(code('2026-01-01 to 2000-01-01')).toBe('AGE_BEFORE_BIRTH');
    expect(code('2001-02-29')).toBe('AGE_INVALID_DATE');
  });
});
