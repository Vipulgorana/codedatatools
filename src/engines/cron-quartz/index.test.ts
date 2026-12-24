import { describe, expect, it } from 'vitest';
import { parseCronExpression, type CronParseData } from '../cron-parse';
import { parseQuartzExpression, quartzToStandard, standardToQuartz } from './index';

const NOW = Date.UTC(2026, 11, 24, 12, 0, 0); // a Thursday

function read(expression: string, count = 4, timeZone = 'UTC', nowMs = NOW): CronParseData {
  const result = parseQuartzExpression(expression, { timeZone, count, nowMs });
  if (!result.ok) throw new Error(result.diagnostics[0]?.message);
  return result.data as CronParseData;
}
/** `2026-12-25 12:00:00` for each run. */
const runs = (...args: Parameters<typeof read>): string[] =>
  read(...args).nextRuns.map((r) =>
    r
      .replace(/^\w+\.?, /, '')
      .replace(/,? (GMT|UTC).*$/, '')
      .replace(', ', ' '),
  );
const days = (expression: string, count = 4): string[] =>
  runs(expression, count).map((r) => r.slice(0, 10));
const problem = (expression: string) => parseQuartzExpression(expression).diagnostics[0];

describe('Quartz cron', () => {
  it('starts with seconds and counts weekdays from 1 = Sunday', () => {
    expect(runs('30 0 9 ? * 6', 2)).toEqual(['2026-12-25 09:00:30', '2027-01-01 09:00:30']); // Fridays
    expect(days('0 0 9 ? * FRI', 2)).toEqual(['2026-12-25', '2027-01-01']);
    expect(runs('0/20 * * * * ?', 4)).toEqual([
      '2026-12-24 12:00:20',
      '2026-12-24 12:00:40',
      '2026-12-24 12:01:00',
      '2026-12-24 12:01:20',
    ]);
  });

  it('reads L, L-n, LW and nW for days of the month', () => {
    expect(days('0 0 0 L * ?')).toEqual(['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31']);
    expect(days('0 0 0 L-3 * ?', 3)).toEqual(['2026-12-28', '2027-01-28', '2027-02-25']);
    // 31 January 2027 and 28 February 2027 are Sundays.
    expect(days('0 0 0 LW * ?', 3)).toEqual(['2026-12-31', '2027-01-29', '2027-02-26']);
    // Friday 15 January; Monday 15 February; 1 May 2027 is a Saturday and stays in its month.
    expect(days('0 0 0 15W * ?', 2)).toEqual(['2027-01-15', '2027-02-15']);
    expect(days('0 0 0 1W 5 ?', 1)).toEqual(['2027-05-03']);
    expect(days('0 0 0 31W 1 ?', 1)).toEqual(['2027-01-29']);
  });

  it('reads the last and the nth weekday of the month', () => {
    expect(days('0 15 10 ? * 6L', 3)).toEqual(['2026-12-25', '2027-01-29', '2027-02-26']);
    expect(days('0 15 10 ? * FRI#3', 2)).toEqual(['2027-01-15', '2027-02-19']);
    expect(days('0 0 0 ? * 1#5', 2)).toEqual(['2027-01-31', '2027-05-30']);
    expect(days('0 0 0 ? * L', 2)).toEqual(['2026-12-26', '2027-01-02']); // Saturdays
  });

  it('allows ranges over the end, a start without a star, and years', () => {
    expect(runs('0 0 22-2 * * ?', 6).map((r) => r.slice(11, 13))).toEqual([
      '22',
      '23',
      '00',
      '01',
      '02',
      '22',
    ]);
    expect(days('0 0 0 ? * FRI-MON', 4)).toEqual([
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
    ]);
    expect(runs('0 /30 13 * * ?', 2)).toEqual(['2026-12-24 13:00:00', '2026-12-24 13:30:00']);
    expect(days('0 0 0 1 1 ? 2030/20')).toEqual([
      '2030-01-01',
      '2050-01-01',
      '2070-01-01',
      '2090-01-01',
    ]);
    expect(read('0 0 0 1 1 ? 2020').note).toMatch(/no run left/);
    expect(read('0 0 0 30 2 ?').note).toMatch(/no run left/);
  });

  it('skips a time that the clocks jump over and lists a repeated one twice', () => {
    const spring = Date.UTC(2026, 2, 7, 12);
    expect(runs('0 30 2 * * ?', 2, 'America/New_York', spring)).toEqual([
      '2026-03-09 02:30:00',
      '2026-03-10 02:30:00',
    ]);
    const autumn = Date.UTC(2026, 9, 31, 12);
    expect(read('0 30 1 * * ?', 3, 'America/New_York', autumn).nextRuns).toEqual([
      expect.stringMatching(/2026-11-01.*01:30:00.*-4/),
      expect.stringMatching(/2026-11-01.*01:30:00.*-5/),
      expect.stringMatching(/2026-11-02.*01:30:00.*-5/),
    ]);
  });

  it.each([
    ['0 0 12 * * ?', 'At 12:00'],
    ['0 0/5 14,18 * * ?', 'Every 5 minutes, from 14:00 to 14:59 and 18:00 to 18:59'],
    ['0 15 10 L * ?', 'At 10:15, on the last day of the month'],
    ['0 15 10 LW * ?', 'At 10:15, on the last weekday (Mon–Fri) of the month'],
    ['0 15 10 ? * 6#3', 'At 10:15, on the third Friday of the month'],
    [
      '0 0 8,20 ? * MON-FRI',
      'At 08:00 and 20:00, on Monday, Tuesday, Wednesday, Thursday and Friday',
    ],
    ['* * * ? JAN *', 'Every second, in Jan'],
    ['0 0 0 1 1 ? 2030-2032', 'At 00:00, on day 1 of the month, in Jan, in 2030-2032'],
  ])('describes %s', (expression, text) => {
    expect(read(expression).description).toBe(text);
  });

  it.each([
    ['0 0 12 * *', 'CRON_INVALID_FIELD_COUNT', /has 5.*Standard cron/],
    ['0 0 12 * * *', 'CRON_INVALID_FIELD', /needs \?/],
    ['0 0 12 ? * ?', 'CRON_INVALID_FIELD', /Only one/],
    ['0 0 24 * * ?', 'CRON_INVALID_FIELD', /hour field, which goes from 0 to 23/],
    ['0 0 12 ? * 0', 'CRON_INVALID_FIELD', /from 1 to 7/],
    ['0 0 12 ? * 6#6', 'CRON_INVALID_FIELD', /1 to 5/],
    ['0 0 12 1,L * ?', 'CRON_INVALID_FIELD', /list or range/],
    ['0 0/0 12 * * ?', 'CRON_INVALID_FIELD', /step/],
    ['', 'CRON_EMPTY_INPUT', /6 or 7/],
  ])('refuses %j', (expression, code, message) => {
    expect(problem(expression)).toMatchObject({ code });
    expect(problem(expression)?.message).toMatch(message);
  });

  it.each([
    ['*/15 9-17 * * 1-5', '0 */15 9-17 ? * MON-FRI'],
    ['0 0 1 * *', '0 0 0 1 * ?'],
    ['30 2 * * *', '0 30 2 * * ?'],
    ['0 10 * * 0,6', '0 0 10 ? * SUN,SAT'],
    ['0 10 * * 5-7', '0 0 10 ? * FRI-SUN'],
  ])('turns %s into %s and back, with the same runs', (standard, quartz) => {
    expect(standardToQuartz(standard)).toBe(quartz);
    const back = quartzToStandard(quartz) ?? '';
    for (const timeZone of ['UTC', 'America/New_York', 'Asia/Kolkata']) {
      const options = { timeZone, count: 25, nowMs: Date.UTC(2026, 9, 20) };
      const list = (r: { data?: unknown }) => (r.data as CronParseData).nextRuns;
      const expected = list(parseCronExpression(standard, options));
      expect(list(parseCronExpression(back, options))).toEqual(expected);
      expect(
        list(parseQuartzExpression(quartz, options)).map((r) => r.replace(/(:\d\d):00/, '$1')),
      ).toEqual(expected);
    }
  });

  it('says when one syntax cannot express the other', () => {
    expect(standardToQuartz('0 12 15 * 5')).toBeNull();
    for (const only of ['30 0 0 * * ?', '0 0 0 L * ?', '0 0 0 ? * 6#3', '0 0 0 1 1 ? 2030'])
      expect(quartzToStandard(only), only).toBeNull();
  });
});
