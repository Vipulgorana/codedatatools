import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };
const out = (input: string) => engine(input, undefined as never, ctx).output ?? '';
const code = (input: string) => engine(input, undefined as never, ctx).diagnostics[0]?.code;

describe('dates', () => {
  it('measures and moves dates', () => {
    expect(out('2026-01-01 to 2026-03-01')).toContain('Days between: 59 days');
    // 2026-01-05 is a Monday, so the week after it holds five working days.
    expect(out('2026-01-05 to 2026-01-12')).toContain('Monday to Friday: 5 days');
    expect(out('2026-01-31 + 1 month')).toContain('Date: 2026-02-28');
    expect(out('2026-03-01 - 1 day')).toContain('Date: 2026-02-28');
    expect(code('2026-03-01 + soon')).toBe('DATE_INVALID_AMOUNT');
  });
});
