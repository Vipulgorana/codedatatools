import type { Engine, EngineResult } from '../../workspace/contracts';
import {
  addMonths,
  between,
  count,
  dayNumber,
  isoDate,
  parseDate,
  weekday,
} from '../calendar-shared';

export const AGE_CODES = ['AGE_EMPTY_INPUT', 'AGE_INVALID_DATE', 'AGE_BEFORE_BIRTH'] as const;
type Code = (typeof AGE_CODES)[number];

export interface AgeData {
  rows: { id: string; label: string; value: string }[];
}

/** Input: `1990-05-14`, or `1990-05-14 to 2026-01-01` for the age on a chosen day. */
export const engine: Engine<{ asOf?: string } | undefined> = (input, options): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const [first = '', second] = input.trim().split(/\s+to\s+/i);
  if (first === '') return fail('AGE_EMPTY_INPUT', 'Enter a date of birth.');
  const now = new Date();
  const today = isoDate({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
  const born = parseDate(first);
  const on = parseDate(second || options?.asOf || today);
  if (!born || !on)
    return fail('AGE_INVALID_DATE', 'Write each date as year-month-day, such as 1990-05-14.');
  const days = dayNumber(on) - dayNumber(born);
  if (days < 0) return fail('AGE_BEFORE_BIRTH', 'The second date is before the date of birth.');
  const age = between(born, on);
  let turning = age.years;
  // A birthday on 29 February falls on 28 February in other years.
  if (dayNumber(addMonths(born, turning * 12)) < dayNumber(on)) turning++;
  const next = addMonths(born, turning * 12);
  const left = dayNumber(next) - dayNumber(on);
  const rows = [
    {
      id: 'age',
      label: 'Age',
      value: `${count(age.years, 'year')}, ${count(age.months, 'month')}, ${count(age.days, 'day')}`,
    },
    { id: 'months', label: 'In months', value: count(age.years * 12 + age.months, 'month') },
    {
      id: 'weeks',
      label: 'In weeks',
      value: `${count(Math.floor(days / 7), 'week')}, ${count(days % 7, 'day')}`,
    },
    { id: 'days', label: 'In days', value: count(days, 'day') },
    { id: 'born', label: 'Born on a', value: weekday(born) },
    {
      id: 'next',
      label: 'Next birthday',
      value:
        left === 0
          ? `Today, turning ${turning}`
          : `${isoDate(next)} (${weekday(next)}), in ${count(left, 'day')}, turning ${turning}`,
    },
  ];
  return {
    ok: true,
    output: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    data: { rows } satisfies AgeData,
    diagnostics: [],
  };
};
