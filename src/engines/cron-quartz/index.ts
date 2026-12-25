/**
 * Quartz cron expressions: 6 fields starting with seconds, or 7 with a year, and the symbols
 * ?, L, W and #. Days of the week count from 1 = Sunday, unlike standard cron. Rules:
 * https://www.quartz-scheduler.org/documentation/quartz-2.3.0/tutorials/crontrigger.html
 */
import type { EngineResult } from '../../workspace/contracts';
import {
  openCronZone,
  parseCronExpression,
  type CronParseData,
  hoursInWords,
  minutesInWords,
} from '../cron-parse';

const DAY_MS = 86_400_000;
const MIN_YEAR = 1970;
const MAX_YEAR = 2099;

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth'];

interface FieldSpec {
  id: 'second' | 'minute' | 'hour' | 'dayOfMonth' | 'month' | 'dayOfWeek' | 'year';
  name: string;
  label: string;
  min: number;
  max: number;
  /** The first name stands for `min`. */
  names?: readonly string[];
}

const SECOND = { id: 'second', name: 'second', label: 'Second (0–59)', min: 0, max: 59 } as const;
const MINUTE = { id: 'minute', name: 'minute', label: 'Minute (0–59)', min: 0, max: 59 } as const;
const HOUR = { id: 'hour', name: 'hour', label: 'Hour (0–23)', min: 0, max: 23 } as const;
const DAY_OF_MONTH = {
  id: 'dayOfMonth',
  name: 'day-of-month',
  label: 'Day of month (1–31)',
  min: 1,
  max: 31,
} as const;
const MONTH = {
  id: 'month',
  name: 'month',
  label: 'Month (1–12)',
  min: 1,
  max: 12,
  names: MONTHS,
} as const;
const DAY_OF_WEEK = {
  id: 'dayOfWeek',
  name: 'day-of-week',
  label: 'Day of week (1–7, Sunday is 1)',
  min: 1,
  max: 7,
  names: DAYS,
} as const;
const YEAR = {
  id: 'year',
  name: 'year',
  label: 'Year (1970–2099)',
  min: MIN_YEAR,
  max: MAX_YEAR,
} as const;

class QuartzError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const invalid = (message: string): never => {
  throw new QuartzError('CRON_INVALID_FIELD', message);
};

function atom(text: string, spec: FieldSpec): number {
  const named = spec.names?.indexOf(text.toUpperCase()) ?? -1;
  const value = named >= 0 ? named + spec.min : /^\d{1,4}$/.test(text) ? Number(text) : NaN;
  if (!(value >= spec.min && value <= spec.max))
    invalid(
      `"${text}" does not fit the ${spec.name} field, which goes from ${spec.min} to ${spec.max}.`,
    );
  return value;
}

/** Numbers, names, lists, ranges and steps. A range may run past the end, such as 22-2 or FRI-MON. */
function values(raw: string, spec: FieldSpec): number[] {
  const size = spec.max - spec.min + 1;
  const found = new Set<number>();
  for (const part of raw.split(',')) {
    const [base = '', stepText, ...rest] = part.split('/');
    if (rest.length > 0 || (stepText !== undefined && !/^[1-9]\d{0,3}$/.test(stepText)))
      invalid(`"${part}" is not a step that the ${spec.name} field accepts.`);
    const step = Number(stepText ?? 1);
    let from = spec.min;
    let count = size;
    if (base !== '*' && !(base === '' && stepText !== undefined)) {
      const [first = '', last, ...more] = base.split('-');
      if (more.length > 0) invalid(`"${base}" is not a range that the ${spec.name} field accepts.`);
      from = atom(first, spec);
      if (last !== undefined) {
        const to = atom(last, spec);
        if (to < from && spec.id === 'year') invalid(`The year range "${base}" runs backwards.`);
        count = ((to - from + size) % size) + 1;
      } else count = stepText === undefined ? 1 : spec.max - from + 1;
    }
    for (let i = 0; i < count; i += step) found.add(((from - spec.min + i) % size) + spec.min);
  }
  return [...found].sort((a, b) => a - b);
}

/** Which days of a month a field allows, given its length and the weekday (0 = Sunday) of the 1st. */
interface DayRule {
  days: (length: number, firstWeekday: number) => number[];
  text: string;
  values: number[];
}

const weekdayOf = (day: number, firstWeekday: number) => (firstWeekday + day - 1) % 7;

/** The nearest Monday to Friday in the same month. */
function nearestWorkday(day: number, length: number, firstWeekday: number): number {
  const weekday = weekdayOf(day, firstWeekday);
  if (weekday === 6) return day > 1 ? day - 1 : day + 2;
  if (weekday === 0) return day < length ? day + 1 : day - 2;
  return day;
}

const listed = (words: string[]): string =>
  words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

function dayOfMonthRule(raw: string): DayRule {
  const upper = raw.toUpperCase();
  const last = /^L(?:-(\d{1,2}))?(W)?$/.exec(upper);
  if (last) {
    const back = Number(last[1] ?? 0);
    if (back > 30) invalid(`"${raw}" goes back too far. Use L-1 to L-30.`);
    const which = back === 0 ? 'the last day of the month' : `day ${back} before the last day`;
    return {
      days: (length, first) => {
        const day = length - back;
        return day < 1 ? [] : [last[2] ? nearestWorkday(day, length, first) : day];
      },
      text: last[2]
        ? back === 0
          ? 'on the last weekday (Mon–Fri) of the month'
          : `on the weekday (Mon–Fri) nearest to ${which}`
        : `on ${which}`,
      values: [],
    };
  }
  const near = /^(\d{1,2})W$/.exec(upper);
  if (near) {
    const day = atom(near[1] ?? '', DAY_OF_MONTH);
    return {
      days: (length, first) => (day > length ? [] : [nearestWorkday(day, length, first)]),
      text: `on the weekday (Mon–Fri) nearest to day ${day}`,
      values: [],
    };
  }
  if (/[LW]/.test(upper)) invalid(`L and W cannot be part of a list or range ("${raw}").`);
  const allowed = values(raw, DAY_OF_MONTH);
  return {
    days: (length) => allowed.filter((d) => d <= length),
    text: raw === '*' ? '' : `on day ${listed(allowed.map(String))} of the month`,
    values: allowed,
  };
}

function dayOfWeekRule(raw: string): DayRule {
  const label = (day: number) => DAY_LABELS[day - 1] ?? '';
  const nth = /^(\w+)#(\d+)$/.exec(raw);
  if (nth) {
    const day = atom(nth[1] ?? '', DAY_OF_WEEK);
    const n = Number(nth[2]);
    if (n < 1 || n > 5) invalid(`"${raw}": the number after # must be 1 to 5.`);
    return {
      days: (length, first) => {
        const date = 1 + ((day - 1 - first + 7) % 7) + (n - 1) * 7;
        return date <= length ? [date] : [];
      },
      text: `on the ${ORDINALS[n]} ${label(day)} of the month`,
      values: [],
    };
  }
  const last = /^(\w+)L$/i.exec(raw);
  if (last) {
    const day = atom(last[1] ?? '', DAY_OF_WEEK);
    return {
      days: (length, first) => [length - ((weekdayOf(length, first) - (day - 1) + 7) % 7)],
      text: `on the last ${label(day)} of the month`,
      values: [],
    };
  }
  if (raw.includes('#')) invalid(`# cannot be part of a list or range ("${raw}").`);
  const allowed = raw.toUpperCase() === 'L' ? [7] : values(raw, DAY_OF_WEEK); // L alone: Saturday
  return {
    days: (length, first) =>
      Array.from({ length }, (_, i) => i + 1).filter((d) =>
        allowed.includes(weekdayOf(d, first) + 1),
      ),
    text: raw === '*' ? '' : `on ${listed(allowed.map(label))}`,
    values: allowed,
  };
}

const two = (n: number) => String(n).padStart(2, '0');

function describeTime(raws: readonly string[], sets: readonly number[][]): string {
  const [seconds = [], minutes = [], hours = []] = sets;
  const [, minuteRaw = ''] = raws;
  const during = hours.length === 24 ? '' : `, ${hoursInWords(hours)}`;
  const only = (list: number[]) => (list.length === 1 ? list[0] : undefined);
  const second = only(seconds);
  const minute = only(minutes);
  if (seconds.length === 60 && minutes.length === 60) return `Every second${during}`;
  if (second === undefined)
    return `At seconds ${raws[0]} of ${minutes.length === 60 ? 'every minute' : minutesInWords(minutes)}${during}`;
  const at = second === 0 ? '' : `, at second ${second}`;
  if (minutes.length === 60) return `Every minute${during}${at}`;
  const step = /^(\*|\d+)?\/(\d+)$/.exec(minuteRaw);
  if (step) {
    const from = Number(step[1] ?? 0) || 0;
    const start = from === 0 ? '' : ` from minute ${from}`;
    return `Every ${step[2]} minutes${start}${during}${at}`;
  }
  if (minute === undefined)
    return `At ${minutesInWords(minutes)}${during || ' of every hour'}${at}`;
  const clock = (h: number) => `${two(h)}:${two(minute)}${second === 0 ? '' : `:${two(second)}`}`;
  if (hours.length === 24) return `At minute ${minute} of every hour${at}`;
  return hours.length <= 6 ? `At ${listed(hours.map(clock))}` : `At minute ${minute}${during}${at}`;
}

export interface QuartzOptions {
  timeZone?: string;
  count?: number;
  nowMs?: number;
}

export function parseQuartzExpression(input: string, options: QuartzOptions = {}): EngineResult {
  try {
    return parse(input, options);
  } catch (error) {
    if (!(error instanceof QuartzError)) throw error;
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: error.code,
          message: error.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
}

function parse(input: string, options: QuartzOptions): EngineResult {
  const expression = input.trim();
  if (!expression)
    throw new QuartzError(
      'CRON_EMPTY_INPUT',
      'Enter a Quartz expression with 6 or 7 fields, such as "0 0/15 9-17 ? * MON-FRI".',
    );
  if (expression.length > 256)
    throw new QuartzError('INPUT_TOO_LARGE', 'The expression is longer than 256 characters.');
  const raws = expression.split(/\s+/);
  if (raws.length !== 6 && raws.length !== 7)
    throw new QuartzError(
      'CRON_INVALID_FIELD_COUNT',
      `Quartz needs 6 or 7 fields: second, minute, hour, day of the month, month, day of the week and, if you like, year. This has ${raws.length}.` +
        (raws.length === 5 ? ' For 5 fields, choose Standard cron.' : ''),
    );
  const [s = '', mi = '', h = '', dom = '', mo = '', dow = '', y = '*'] = raws;

  const seconds = values(s, SECOND);
  const minutes = values(mi, MINUTE);
  const hours = values(h, HOUR);
  const months = values(mo, MONTH);
  const years = values(y, YEAR);
  if ((dom === '?') === (dow === '?'))
    invalid(
      dom === '?'
        ? 'Only one of the two day fields can be ?. Put * in the other one for every day.'
        : 'Quartz needs ? in one of the two day fields, because it cannot combine them.',
    );
  const rule = dom === '?' ? dayOfWeekRule(dow) : dayOfMonthRule(dom);

  const zone = openCronZone(options.timeZone, true);
  if ('unknown' in zone)
    throw new QuartzError(
      'CRON_INVALID_TIMEZONE',
      `There is no time zone named "${zone.unknown}".`,
    );

  const count = Math.min(25, Math.max(1, Math.trunc(options.count ?? 5)));
  const now = options.nowMs ?? Date.now();
  const wallClock = (ms: number): number => {
    const p = zone.read(ms);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  };
  const runs: number[] = [];
  const start = wallClock(now);
  const startYear = new Date(start).getUTCFullYear();

  search: for (const year of years) {
    if (year < startYear) continue;
    for (const month of months) {
      const first = Date.UTC(year, month - 1, 1);
      const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
      // The day before counts too, because a clock change can move a run to the other side of now.
      if (first + length * DAY_MS < start - DAY_MS) continue;
      for (const day of rule.days(length, new Date(first).getUTCDay())) {
        const midnight = first + (day - 1) * DAY_MS;
        if (midnight + DAY_MS <= start - DAY_MS) continue;
        // The two offsets from UTC around this day. They differ only when the clocks change.
        const before = wallClock(midnight - DAY_MS) - (midnight - DAY_MS);
        const after = wallClock(midnight + 2 * DAY_MS) - (midnight + 2 * DAY_MS);
        const changes = before !== after;
        const found: number[] = [];
        for (const hour of hours) {
          const hourStart = midnight + hour * 3_600_000;
          if (hourStart + 3_600_000 - Math.min(before, after) <= now) continue;
          for (const minute of minutes)
            for (const second of seconds) {
              const wall = hourStart + minute * 60_000 + second * 1_000;
              for (const offset of changes ? [before, after] : [before]) {
                const ms = wall - offset;
                // Skips times that the clocks jump over; a repeated time is listed twice.
                if (ms > now && (!changes || wallClock(ms) === wall)) found.push(ms);
              }
              if (!changes && runs.length + found.length >= count) break;
            }
          // A repeated hour still comes before the next one, so whole hours are in order.
          if (runs.length + found.length >= count) break;
        }
        runs.push(...found.sort((a, b) => a - b));
        if (runs.length >= count) break search;
      }
    }
  }
  const nextRuns = runs.slice(0, count).map(zone.display);

  const dayField = (spec: FieldSpec, raw: string) => ({
    id: spec.id,
    label: spec.label,
    raw,
    values: raw === '?' ? [] : rule.values,
    wildcard: raw === '*' || raw === '?',
  });
  const plain = (spec: FieldSpec, raw: string, list: number[]) => ({
    id: spec.id,
    label: spec.label,
    raw,
    values: list,
    wildcard: raw === '*',
  });
  const description = [
    describeTime([s, mi, h], [seconds, minutes, hours]),
    rule.text,
    mo === '*' ? '' : `in ${listed(months.map((m) => titled(MONTHS[m - 1] ?? '')))}`,
    y === '*' ? '' : `in ${y}`,
  ]
    .filter(Boolean)
    .join(', ');
  const data: CronParseData = {
    expression,
    normalized: raws.join(' '),
    description,
    posixOrSemantics: false,
    timeZone: zone.name,
    fields: [
      plain(SECOND, s, seconds),
      plain(MINUTE, mi, minutes),
      plain(HOUR, h, hours),
      dayField(DAY_OF_MONTH, dom),
      plain(MONTH, mo, months),
      dayField(DAY_OF_WEEK, dow),
      ...(raws.length === 7 ? [plain(YEAR, y, years)] : []),
    ],
    nextRuns,
    ...(nextRuns.length < count && {
      note:
        nextRuns.length === 0
          ? `This schedule has no run left before the end of ${MAX_YEAR}.`
          : `Only ${nextRuns.length} ${nextRuns.length === 1 ? 'run is' : 'runs are'} left before the end of ${MAX_YEAR}.`,
    }),
  };
  return {
    ok: true,
    output: [`Description: ${description}`, `Timezone: ${zone.name}`, ...nextRuns].join('\n'),
    data,
    diagnostics: [],
  };
}

const titled = (word: string) => word.charAt(0) + word.slice(1).toLowerCase();

/** 5, 6 and 1 become FRI-SUN; anything that is no single run becomes a list. */
function dayNames(weekdays: readonly number[]): string {
  const start = weekdays.find((d) => !weekdays.includes((d + 6) % 7)) ?? 0;
  const isRun = weekdays.every((_, i) => weekdays.includes((start + i) % 7));
  const name = (d: number) => DAYS[d % 7] ?? '';
  return isRun && weekdays.length > 2
    ? `${name(start)}-${name(start + weekdays.length - 1)}`
    : weekdays.map(name).join(',');
}

/** The same schedule in Quartz, or null when Quartz cannot express it. */
export function standardToQuartz(expression: string): string | null {
  const parsed = parseCronExpression(expression, { timeZone: 'UTC', count: 1 });
  if (!parsed.ok) return null;
  const { fields } = parsed.data as CronParseData;
  const [minute, hour, dom, month, dow] = fields;
  if (!minute || !hour || !dom || !month || !dow) return null;
  const everyWeekday = dow.values.length === 7;
  const everyDay = dom.values.length === 31;
  if (!everyWeekday && !everyDay) return null; // both days matter
  const day = everyWeekday ? `${dom.raw} ${month.raw} ?` : `? ${month.raw} ${dayNames(dow.values)}`;
  return `0 ${minute.raw} ${hour.raw} ${day}`;
}

/** The same schedule in standard cron, or null when that has no way to say it. */
export function quartzToStandard(expression: string): string | null {
  const parsed = parseQuartzExpression(expression, { timeZone: 'UTC', count: 1 });
  if (!parsed.ok) return null;
  const { fields } = parsed.data as CronParseData;
  const [second, minute, hour, dom, month, dow, year] = fields;
  if (!second || !minute || !hour || !dom || !month || !dow) return null;
  if (second.values.join() !== '0' || (year && !year.wildcard)) return null;
  const day = [dom, dow].find((f) => f.raw !== '?');
  if (!day || day.values.length === 0) return null; // L, W or #
  const field = (f: { raw: string; values: number[] }) =>
    /^[\d*,/-]+$/.test(f.raw) && !f.raw.startsWith('/') && !wraps(f.raw) ? f.raw : f.values.join();
  const weekdays = dow.raw === '?' || dow.raw === '*' ? '*' : weekdayNumbers(dow.values);
  const days = dom.raw === '?' ? '*' : field(dom);
  return [field(minute), field(hour), days, field(month), weekdays].join(' ');
}

const wraps = (raw: string) =>
  raw.split(',').some((part) => {
    const range = /^(\d+)-(\d+)/.exec(part);
    return range !== null && Number(range[1]) > Number(range[2]);
  });

function weekdayNumbers(quartzDays: readonly number[]): string {
  const days = quartzDays.map((d) => d - 1);
  const first = days[0] ?? 0;
  const last = days.at(-1) ?? 0;
  return days.length > 2 && last - first === days.length - 1 ? `${first}-${last}` : days.join();
}
