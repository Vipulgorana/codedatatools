import type { Engine, EngineResult } from '../../workspace/contracts';
import {
  addMonths,
  between,
  count,
  dayNumber,
  fromDayNumber,
  isoDate,
  parseDate,
  weekday,
} from '../calendar-shared';

export const DATE_CODES = [
  'DATE_EMPTY_INPUT',
  'DATE_INVALID_DATE',
  'DATE_INVALID_AMOUNT',
  'DATE_OUT_OF_RANGE',
] as const;
type Code = (typeof DATE_CODES)[number];

export interface DateData {
  rows: { id: string; label: string; value: string }[];
}

/** Monday to Friday days after `from`, up to and including `to`. */
function weekdays(from: number, to: number): number {
  const weeks = Math.floor((to - from) / 7);
  let n = weeks * 5;
  for (let d = from + weeks * 7 + 1; d <= to; d++) {
    const day = (((d + 4) % 7) + 7) % 7;
    if (day !== 0 && day !== 6) n++;
  }
  return n;
}

/**
 * Input: `2026-01-01 to 2026-03-15` for the time between, or `2026-01-31 + 1 month 2 days` and
 * `2026-03-01 - 90 days` to move a date.
 */
export const engine: Engine = (input): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const done = (rows: DateData['rows']): EngineResult => ({
    ok: true,
    output: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    data: { rows } satisfies DateData,
    diagnostics: [],
  });
  const text = input.trim();
  if (text === '') return fail('DATE_EMPTY_INPUT', 'Enter a date.');
  const invalid = () =>
    fail('DATE_INVALID_DATE', 'Write each date as year-month-day, such as 2026-03-15.');

  const moved = /^(\S+)\s*([+-])\s+(.+)$/.exec(text);
  if (moved && !/\sto\s/i.test(text)) {
    const start = parseDate(moved[1] ?? '');
    if (!start) return invalid();
    const amount = moved[3] ?? '';
    const parts = [...amount.matchAll(/(\d{1,6})\s*(year|month|week|day)s?/gi)];
    const rest = amount.replace(/(\d{1,6})\s*(year|month|week|day)s?|[,\s]|and/gi, '');
    if (parts.length === 0 || rest !== '')
      return fail('DATE_INVALID_AMOUNT', 'Write the amount like 90 days, or 1 year 2 months.');
    const sign = moved[2] === '-' ? -1 : 1;
    let months = 0;
    let days = 0;
    for (const [, n, unit] of parts) {
      const u = (unit ?? '').toLowerCase();
      if (u === 'year') months += Number(n) * 12;
      else if (u === 'month') months += Number(n);
      else days += Number(n) * (u === 'week' ? 7 : 1);
    }
    // Months first, then days.
    const end = fromDayNumber(dayNumber(addMonths(start, sign * months)) + sign * days);
    if (!(end.year >= 1 && end.year <= 9999))
      return fail('DATE_OUT_OF_RANGE', 'The result is outside the years 1 to 9999.');
    return done([
      { id: 'date', label: 'Date', value: isoDate(end) },
      { id: 'weekday', label: 'Day of the week', value: weekday(end) },
    ]);
  }

  const [a = '', b = ''] = text.split(/\s+to\s+/i);
  const first = parseDate(a);
  const second = parseDate(b);
  if (!first || !second) return invalid();
  const [from, to] = dayNumber(first) <= dayNumber(second) ? [first, second] : [second, first];
  const days = dayNumber(to) - dayNumber(from);
  const span = between(from, to);
  return done([
    { id: 'days', label: 'Days between', value: count(days, 'day') },
    { id: 'inclusive', label: 'Counting both dates', value: count(days + 1, 'day') },
    {
      id: 'span',
      label: 'Years, months and days',
      value: `${count(span.years, 'year')}, ${count(span.months, 'month')}, ${count(span.days, 'day')}`,
    },
    {
      id: 'weeks',
      label: 'Weeks',
      value: `${count(Math.floor(days / 7), 'week')}, ${count(days % 7, 'day')}`,
    },
    {
      id: 'weekdays',
      label: 'Monday to Friday',
      value: count(weekdays(dayNumber(from), dayNumber(to)), 'day'),
    },
  ]);
};
