import { describe, expect, it } from 'vitest';
import { engine, localInput, type DiscordData } from './index';

const ctx = { progress: () => undefined };

const code = (input: string) => engine(input, undefined, ctx).diagnostics[0]?.code;

describe('Discord timestamp', () => {
  const seconds = (input: string) => (engine(input, undefined, ctx).data as DiscordData).seconds;
  it('reads the clock of the zone, in winter and summer', () => {
    expect(seconds('2026-01-16 20:00 Europe/Berlin')).toBe(Date.UTC(2026, 0, 16, 19) / 1000);
    expect(seconds('2026-07-08 09:30 America/New_York')).toBe(Date.UTC(2026, 6, 8, 13, 30) / 1000);
    expect(seconds('2026-01-16T19:00 UTC')).toBe(Date.UTC(2026, 0, 16, 19) / 1000);
    expect(localInput(Date.UTC(2026, 0, 16, 19), 'Asia/Kolkata')).toBe('2026-01-17T00:30');
  });
  it('writes all nine styles', () => {
    expect(engine('2026-01-16 20:00 UTC', undefined, ctx).output?.split('\n')).toHaveLength(9);
  });
  it('names skipped times, unknown zones and wrong dates', () => {
    expect(code('2026-03-29 02:30 Europe/Berlin')).toBe('DISCORD_NO_SUCH_TIME');
    expect(code('2026-01-16 20:00 Mars/Base')).toBe('DISCORD_UNKNOWN_ZONE');
    expect(code('2026-02-30 10:00')).toBe('DISCORD_INVALID_DATE');
  });
});
