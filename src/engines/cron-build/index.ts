/**
 * Schedule builder for the Cron page: turns form choices into a 5-field expression and reads an
 * expression back into the same choices when the form can show it. Parsing, descriptions and run
 * times stay in cron-parse.
 */
export type RepeatUnit = 'minutes' | 'hours' | 'day' | 'month';

export interface CronSchedule {
  repeat: RepeatUnit;
  everyMinutes: number;
  everyHours: number;
  /** First and last hour in which a minutes or hours schedule may run, both included. */
  fromHour: number;
  toHour: number;
  hour: number;
  minute: number;
  /** 0 = Sunday. Applies to every unit except month. All seven means no restriction. */
  weekdays: readonly number[];
  dayOfMonth: number;
  /** 0 = every month. */
  month: number;
}

/** Only steps that divide the hour or day evenly, so that the gap between runs stays the same. */
export const MINUTE_STEPS = [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30] as const;
export const HOUR_STEPS = [1, 2, 3, 4, 6, 8, 12] as const;

export const DEFAULT_SCHEDULE: CronSchedule = {
  repeat: 'day',
  everyMinutes: 15,
  everyHours: 1,
  fromHour: 0,
  toHour: 23,
  hour: 9,
  minute: 0,
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  dayOfMonth: 1,
  month: 0,
};

/** Also shown as a table on the page; tests/unit/cron-page.test.ts keeps the two equal. */
export const COMMON_SCHEDULES = [
  { expression: '* * * * *', label: 'Every minute' },
  { expression: '*/5 * * * *', label: 'Every 5 minutes' },
  { expression: '*/15 * * * *', label: 'Every 15 minutes' },
  { expression: '*/30 * * * *', label: 'Every 30 minutes' },
  { expression: '0 * * * *', label: 'Every hour, on the hour' },
  { expression: '0 */6 * * *', label: 'Every 6 hours, from midnight' },
  { expression: '0 9-17 * * 1-5', label: 'Hourly from 09:00 to 17:00, Monday to Friday' },
  { expression: '0 0 * * *', label: 'Every day at midnight' },
  { expression: '30 2 * * *', label: 'Every day at 02:30' },
  { expression: '0 8,20 * * *', label: 'Every day at 08:00 and 20:00' },
  { expression: '0 9 * * 1-5', label: 'Monday to Friday at 09:00' },
  { expression: '0 10 * * 0,6', label: 'Saturday and Sunday at 10:00' },
  { expression: '0 9 * * 1', label: 'Every Monday at 09:00' },
  { expression: '0 0 1 * *', label: 'First day of the month at midnight' },
  { expression: '0 12 1,15 * *', label: '1st and 15th of the month at 12:00' },
  { expression: '0 0 1 1,4,7,10 *', label: 'First day of each quarter at midnight' },
  { expression: '0 0 1 1 *', label: 'Once a year, on 1 January at midnight' },
] as const;

function weekdayField(days: readonly number[]): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  const first = sorted[0];
  const last = sorted.at(-1);
  if (first === undefined || last === undefined || sorted.length === 7) return '*';
  const isRun = sorted.length > 2 && last - first === sorted.length - 1;
  return isRun ? `${first}-${last}` : sorted.join(',');
}

function hourWindow(s: CronSchedule): string {
  if (s.fromHour === 0 && s.toHour === 23) return '*';
  return s.fromHour === s.toHour ? `${s.fromHour}` : `${s.fromHour}-${s.toHour}`;
}

export function buildCronExpression(s: CronSchedule): string {
  const days = weekdayField(s.weekdays);
  switch (s.repeat) {
    case 'minutes':
      return `${s.everyMinutes === 1 ? '*' : `*/${s.everyMinutes}`} ${hourWindow(s)} * * ${days}`;
    case 'hours': {
      const window = hourWindow(s);
      const stepped = s.everyHours > 1 && s.fromHour !== s.toHour;
      return `${s.minute} ${window}${stepped ? `/${s.everyHours}` : ''} * * ${days}`;
    }
    case 'day':
      return `${s.minute} ${s.hour} * * ${days}`;
    case 'month':
      return `${s.minute} ${s.hour} ${s.dayOfMonth} ${s.month === 0 ? '*' : s.month} *`;
  }
}

function readWeekdays(field: string): number[] {
  if (field === '*') return [...DEFAULT_SCHEDULE.weekdays];
  const range = /^([0-6])-([0-6])$/.exec(field);
  if (!range) return field.split(',').map(Number);
  const from = Number(range[1]);
  return Array.from({ length: Math.max(0, Number(range[2]) - from + 1) }, (_, i) => from + i);
}

/**
 * The form choices that produce exactly this expression, or null when the form cannot show it.
 * Each candidate is built again and compared, so a loose match can never misreport a schedule.
 */
export function readCronSchedule(expression: string): CronSchedule | null {
  const normalized = expression.trim().replace(/\s+/g, ' ');
  const [minute = '', hour = '', dayOfMonth = '', month = '', weekday = ''] = normalized.split(' ');
  const base = { ...DEFAULT_SCHEDULE, weekdays: readWeekdays(weekday) };
  const step = /^\*(?:\/(\d+))?$/.exec(minute);
  const hours = /^(?:\*|(\d+)-(\d+))(?:\/(\d+))?$/.exec(hour);

  let candidate: CronSchedule;
  if (step) {
    candidate = { ...base, repeat: 'minutes', everyMinutes: Number(step[1] ?? 1) };
    if (!(MINUTE_STEPS as readonly number[]).includes(candidate.everyMinutes)) return null;
    if (hours?.[1]) {
      candidate = { ...candidate, fromHour: Number(hours[1]), toHour: Number(hours[2]) };
    } else if (hour !== '*') {
      candidate = { ...candidate, fromHour: Number(hour), toHour: Number(hour) };
    }
  } else if (hours) {
    candidate = {
      ...base,
      repeat: 'hours',
      minute: Number(minute),
      everyHours: Number(hours[3] ?? 1),
      fromHour: Number(hours[1] ?? 0),
      toHour: Number(hours[2] ?? 23),
    };
    if (!(HOUR_STEPS as readonly number[]).includes(candidate.everyHours)) return null;
  } else if (dayOfMonth === '*') {
    candidate = { ...base, repeat: 'day', minute: Number(minute), hour: Number(hour) };
  } else {
    candidate = {
      ...base,
      repeat: 'month',
      minute: Number(minute),
      hour: Number(hour),
      dayOfMonth: Number(dayOfMonth),
      month: month === '*' ? 0 : Number(month),
    };
  }

  const inRange =
    candidate.minute <= 59 &&
    candidate.hour <= 23 &&
    candidate.fromHour <= candidate.toHour &&
    candidate.toHour <= 23 &&
    candidate.dayOfMonth >= 1 &&
    candidate.dayOfMonth <= 31 &&
    candidate.month <= 12 &&
    candidate.weekdays.every((d) => d >= 0 && d <= 6);
  return inRange && buildCronExpression(candidate) === normalized ? candidate : null;
}
