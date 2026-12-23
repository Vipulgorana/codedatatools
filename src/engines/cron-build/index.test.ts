import { describe, expect, it } from 'vitest';
import { parseCronExpression, type CronParseData } from '../cron-parse';
import {
  buildCronExpression,
  COMMON_SCHEDULES,
  DEFAULT_SCHEDULE,
  HOUR_STEPS,
  MINUTE_STEPS,
  readCronSchedule,
  type CronSchedule,
} from './index';

const build = (patch: Partial<CronSchedule>) =>
  buildCronExpression({ ...DEFAULT_SCHEDULE, ...patch });
const WEEKDAYS = [1, 2, 3, 4, 5];

describe('buildCronExpression', () => {
  it.each<[string, Partial<CronSchedule>]>([
    ['* * * * *', { repeat: 'minutes', everyMinutes: 1 }],
    ['*/15 * * * *', { repeat: 'minutes', everyMinutes: 15 }],
    [
      '*/15 9-17 * * 1-5',
      { repeat: 'minutes', everyMinutes: 15, fromHour: 9, toHour: 17, weekdays: WEEKDAYS },
    ],
    ['*/10 6 * * *', { repeat: 'minutes', everyMinutes: 10, fromHour: 6, toHour: 6 }],
    ['5 * * * *', { repeat: 'hours', minute: 5 }],
    ['0 */6 * * *', { repeat: 'hours', everyHours: 6 }],
    ['0 8-18/2 * * *', { repeat: 'hours', everyHours: 2, fromHour: 8, toHour: 18 }],
    ['0 9 * * *', { repeat: 'day' }],
    ['30 2 * * 0,6', { repeat: 'day', hour: 2, minute: 30, weekdays: [6, 0] }],
    ['0 9 * * 1', { repeat: 'day', weekdays: [1] }],
    ['0 9 15 * *', { repeat: 'month', dayOfMonth: 15 }],
    ['0 9 1 4 *', { repeat: 'month', dayOfMonth: 1, month: 4 }],
  ])('writes %s', (expected, patch) => {
    expect(build(patch)).toBe(expected);
  });

  it('runs at the chosen times when the parser reads the result', () => {
    const runs = parseCronExpression(
      build({ repeat: 'hours', everyHours: 4, fromHour: 8, toHour: 18, minute: 20 }),
      { timeZone: 'UTC', nowMs: Date.UTC(2026, 0, 5), count: 4 },
    ).data as CronParseData;
    expect(runs.nextRuns.map((r) => /\d\d:\d\d/.exec(r)?.[0])).toEqual([
      '08:20',
      '12:20',
      '16:20',
      '08:20',
    ]);
  });

  it('offers only steps that keep an even gap', () => {
    expect(MINUTE_STEPS.filter((n) => 60 % n !== 0)).toEqual([]);
    expect(HOUR_STEPS.filter((n) => 24 % n !== 0)).toEqual([]);
  });
});

describe('readCronSchedule', () => {
  it('reads back every combination that the form can produce', () => {
    const windows = [
      { fromHour: 0, toHour: 23 },
      { fromHour: 9, toHour: 17 },
      { fromHour: 0, toHour: 5 },
    ];
    const daySets = [[0, 1, 2, 3, 4, 5, 6], WEEKDAYS, [0, 6], [3], [1, 3, 5]];
    const all: CronSchedule[] = [];
    for (const weekdays of daySets) {
      for (const w of windows) {
        for (const everyMinutes of MINUTE_STEPS)
          all.push({ ...DEFAULT_SCHEDULE, ...w, weekdays, repeat: 'minutes', everyMinutes });
        for (const everyHours of HOUR_STEPS)
          all.push({ ...DEFAULT_SCHEDULE, ...w, weekdays, repeat: 'hours', everyHours, minute: 7 });
      }
      all.push({ ...DEFAULT_SCHEDULE, weekdays, hour: 23, minute: 59 });
    }
    for (const month of [0, 1, 12]) {
      for (const dayOfMonth of [1, 28])
        all.push({ ...DEFAULT_SCHEDULE, repeat: 'month', dayOfMonth, month });
    }
    for (const s of all) {
      const expression = buildCronExpression(s);
      const back = readCronSchedule(expression);
      expect(back?.repeat, expression).toBe(s.repeat);
      expect(back && buildCronExpression(back)).toBe(expression);
      expect(parseCronExpression(expression, { timeZone: 'UTC', count: 1 }).ok, expression).toBe(
        true,
      );
    }
  });

  it.each([
    '',
    '@daily',
    '*/7 * * * *',
    '0 */5 * * *',
    '0 8,20 * * *',
    '0 12 15 * 5',
    '0 0 1,15 * *',
    '0 9 * * MON-FRI',
    '0 9 * * 7',
    '0 9 * * 5-1',
    '0 17-9 * * *',
    '60 9 * * *',
    '0 24 * * *',
    '0 9 32 * *',
    '0 9 1 13 *',
    '0 0 12 * * ?',
    'not a cron line',
  ])('leaves "%s" to the text field', (expression) => {
    expect(readCronSchedule(expression)).toBeNull();
  });
});

describe('COMMON_SCHEDULES', () => {
  it('holds valid expressions without duplicates', () => {
    for (const { expression } of COMMON_SCHEDULES)
      expect(parseCronExpression(expression, { count: 1 }).ok, expression).toBe(true);
    expect(new Set(COMMON_SCHEDULES.map((s) => s.expression)).size).toBe(COMMON_SCHEDULES.length);
  });
});
