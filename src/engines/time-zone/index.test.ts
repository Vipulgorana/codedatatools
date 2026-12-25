import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };
const out = (input: string) => engine(input, undefined as never, ctx).output ?? '';
const code = (input: string) => engine(input, undefined as never, ctx).diagnostics[0]?.code;

describe('time zones', () => {
  it('follows daylight saving', () => {
    expect(out('2026-07-01 12:00 Europe/London to Asia/Kolkata')).toContain(
      'Asia/Kolkata: Wed 2026-07-01 16:30 (UTC+05:30)',
    );
    expect(out('2026-01-01 12:00 Europe/London to Asia/Kolkata')).toContain('17:30');
  });
  it('says when a time is skipped or happens twice', () => {
    const note = (input: string) =>
      (engine(input, undefined, ctx).data as { note?: string }).note ?? '';
    expect(note('2026-03-29 01:30 Europe/London to UTC')).toContain('skip');
    expect(note('2026-10-25 01:30 Europe/London to UTC')).toContain('twice');
    expect(code('2026-01-01 12:00 Mars/Base to UTC')).toBe('ZONE_UNKNOWN_ZONE');
  });
});
