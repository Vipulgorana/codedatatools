import { describe, expect, it } from 'vitest';
import { parseCronExpression, type CronParseData } from './index';

describe('Cron Expression Parser (5-field POSIX)', () => {
  it('describes expressions, parses named months/days and shortcuts, and applies POSIX DOM-or-DOW union', () => {
    const weekdays = parseCronExpression('*/15 9-17 * jan mon-fri', {
      timeZone: 'UTC',
      nowMs: Date.UTC(2026, 0, 1, 0, 0, 0),
      count: 3,
    });
    expect(weekdays.ok).toBe(true);
    if (weekdays.ok) {
      const d = weekdays.data as CronParseData;
      expect(d.posixOrSemantics).toBe(false);
      expect(d.description).toContain('Every 15 minutes');
      expect(d.nextRuns[0]).toContain('09:00');
      expect(d.nextRuns[1]).toContain('09:15');
    }

    // Both DOM (15) and DOW (5 = Friday) restricted -> POSIX union (15th OR Friday)
    const unionRes = parseCronExpression('0 12 15 * 5', {
      timeZone: 'UTC',
      nowMs: Date.UTC(2026, 4, 1, 0, 0, 0), // May 1, 2026 is Friday; May 8 Friday; May 15 Friday; May 22 Friday
      count: 3,
    });
    expect(unionRes.ok).toBe(true);
    if (unionRes.ok) {
      const d = unionRes.data as CronParseData;
      expect(d.posixOrSemantics).toBe(true);
      expect(d.note).toContain('either the day of the month');
      expect(d.nextRuns).toHaveLength(3);
    }

    const daily = parseCronExpression('@daily', { timeZone: 'UTC', count: 2 });
    expect(daily.ok).toBe(true);
    if (daily.ok) expect((daily.data as CronParseData).normalized).toBe('0 0 * * *');
  });

  it('handles DST transitions accurately: skips nonexistent spring-forward hour and preserves fall-back hour', () => {
    // 2026-03-08 America/New_York skips 02:00..02:59 local time
    const spring = parseCronExpression('30 2 * * *', {
      timeZone: 'America/New_York',
      nowMs: Date.UTC(2026, 2, 7, 12, 0, 0), // March 7 afternoon -> next run is March 9 (skips March 8 02:30!)
      count: 2,
    });
    expect(spring.ok).toBe(true);
    if (spring.ok) {
      const d = spring.data as CronParseData;
      expect(d.nextRuns[0]).toContain('2026-03-09');
      expect(d.nextRuns[0]).not.toContain('2026-03-08');
    }

    // 2026-11-01 America/New_York repeats 01:00..01:59 local time (EDT then EST)
    const fallBack = parseCronExpression('30 1 * * *', {
      timeZone: 'America/New_York',
      nowMs: Date.UTC(2026, 10, 1, 4, 0, 0), // 00:00 EDT on Nov 1
      count: 2,
    });
    expect(fallBack.ok).toBe(true);
    if (fallBack.ok) {
      const d = fallBack.data as CronParseData;
      expect(d.nextRuns[0]).toContain('2026-11-01');
      expect(d.nextRuns[1]).toContain('2026-11-01');
    }
  });

  it('requires both day fields when one starts with *, as Vixie cron and cronie do', () => {
    const runs = (expression: string) => {
      const res = parseCronExpression(expression, {
        timeZone: 'UTC',
        nowMs: Date.UTC(2026, 0, 1),
        count: 4,
      });
      const d = res.data as CronParseData;
      return {
        or: d.posixOrSemantics,
        days: d.nextRuns.map((r) => /\d{4}-(\d\d-\d\d)/.exec(r)?.[1]),
      };
    };
    // Mondays in January and February 2026: 5, 12, 19, 26 and 2, 9, 16, 23.
    expect(runs('0 0 */2 * 1')).toEqual({ or: false, days: ['01-05', '01-19', '02-09', '02-23'] });
    expect(runs('0 0 1-31/2 * 1').or).toBe(true);
    // Sunday, Tuesday, Thursday or Saturday, and the first of the month.
    expect(runs('0 0 1 * */2')).toEqual({ or: false, days: ['02-01', '03-01', '08-01', '09-01'] });

    const never = parseCronExpression('0 0 31 2 */2');
    expect(never.diagnostics[0]?.code).toBe('CRON_IMPOSSIBLE_SCHEDULE');
  });

  it('rejects Quartz syntax (?, L, W, #, 6-7 fields) and impossible dates clearly', () => {
    for (const bad of ['0 0 * * ?', '0 0 L * *', '0 0 15W * *', '0 0 * * MON#1', '0 0 12 * * ?']) {
      const r = parseCronExpression(bad);
      expect(r.ok, bad).toBe(false);
      if (!r.ok) expect(r.diagnostics[0]?.code).toBe('CRON_UNSUPPORTED_DIALECT');
    }

    const feb31 = parseCronExpression('0 0 31 2 *');
    expect(feb31.ok).toBe(false);
    if (!feb31.ok) expect(feb31.diagnostics[0]?.code).toBe('CRON_IMPOSSIBLE_SCHEDULE');
  });

  it('accepts names containing L or W and Sunday-ending ranges while still rejecting Quartz tokens', () => {
    const days = (expr: string, index: number) => {
      const res = parseCronExpression(expr, { timeZone: 'UTC', count: 1 });
      return res.ok ? (res.data as CronParseData).fields[index]?.values : res.diagnostics[0]?.code;
    };
    expect(days('0 0 1 JUL *', 3)).toEqual([7]);
    expect(days('0 0 * * MON-WED', 4)).toEqual([1, 2, 3]);
    expect(days('0 0 * * 5-7', 4)).toEqual([0, 5, 6]);
    expect(days('0 0 * * FRI-SUN', 4)).toEqual([0, 5, 6]);
    expect(days('0 0 * * 0-7', 4)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(days('0 0 * * SUN-SUN', 4)).toEqual([0]);
    expect(days('0 0 * * 7-7', 4)).toEqual([0]);
    expect(days('0 0 * * 5-2', 4)).toBe('CRON_INVALID_FIELD');
    for (const expr of ['0 0 L * *', '0 0 15W * *', '0 0 * * 5L', '0 0 * * FRIL', '0 0 * * 5#2'])
      expect(days(expr, 4), expr).toBe('CRON_UNSUPPORTED_DIALECT');
  });
});
