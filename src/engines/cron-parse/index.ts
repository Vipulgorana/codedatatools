import type { EngineContext, EngineResult } from '../../workspace/contracts';

export interface CronOptions {
  timeZone?: string;
  count?: number;
  nowMs?: number;
}

export interface CronFieldBreakdown {
  id: 'second' | 'minute' | 'hour' | 'dayOfMonth' | 'month' | 'dayOfWeek' | 'year';
  label: string;
  raw: string;
  values: number[];
  wildcard: boolean;
}

export interface CronParseData {
  expression: string;
  normalized: string;
  description: string;
  posixOrSemantics: boolean;
  timeZone: string;
  fields: CronFieldBreakdown[];
  nextRuns: string[];
  note?: string;
}

const SHORTCUTS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

const MONTH_NAMES: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const DOW_NAMES: Record<string, number> = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
};

const DAYS_IN_MONTH_MAX: Record<number, number> = {
  1: 31,
  2: 29,
  3: 31,
  4: 30,
  5: 31,
  6: 30,
  7: 31,
  8: 31,
  9: 30,
  10: 31,
  11: 30,
  12: 31,
};

function parseFieldAtom(
  atom: string,
  min: number,
  max: number,
  names?: Record<string, number>,
  normalize7To0 = false,
): number | null {
  const lower = atom.toLowerCase();
  let val: number;
  if (names && lower in names) {
    val = names[lower] ?? -1;
  } else if (/^\d+$/.test(atom)) {
    val = Number.parseInt(atom, 10);
  } else {
    return null;
  }
  if (normalize7To0 && val === 7) val = 0;
  if (val < min || val > max) return null;
  return val;
}

function parseCronField(
  raw: string,
  min: number,
  max: number,
  label: string,
  names?: Record<string, number>,
  isDow = false,
):
  { ok: true; values: number[]; wildcard: boolean } | { ok: false; code: string; message: string } {
  // Explicitly reject Quartz tokens (`?`, `L`, `W`, `#`) rather than silently misinterpreting
  // Names are removed first: JUL and WED contain the letters L and W.
  const withoutNames = names
    ? raw.replace(/[a-z]+/gi, (word) => (word.toLowerCase() in names ? '' : word))
    : raw;
  if (/[?LW#]/i.test(withoutNames)) {
    return {
      ok: false,
      code: 'CRON_UNSUPPORTED_DIALECT',
      message: `"${raw}" in the ${label} field: standard cron has no ?, L, W or #. Choose Quartz under Syntax for these.`,
    };
  }

  const wildcard = raw === '*';
  const set = new Set<number>();

  for (const part of raw.split(',')) {
    if (!part) {
      return {
        ok: false,
        code: 'CRON_INVALID_FIELD',
        message: `The list "${raw}" in the ${label} field has a comma with nothing next to it.`,
      };
    }

    const slashParts = part.split('/');
    if (slashParts.length > 2) {
      return {
        ok: false,
        code: 'CRON_INVALID_FIELD',
        message: `"${part}" in the ${label} field has more than one /.`,
      };
    }
    const base = slashParts[0] ?? '';
    let step = 1;
    if (slashParts.length === 2) {
      const stepStr = slashParts[1] ?? '';
      if (!/^\d+$/.test(stepStr)) {
        return {
          ok: false,
          code: 'CRON_INVALID_FIELD',
          message: `"${stepStr}" is not a step for the ${label} field. Put a whole number after the /.`,
        };
      }
      step = Number.parseInt(stepStr, 10);
      if (step < 1) {
        return {
          ok: false,
          code: 'CRON_INVALID_FIELD',
          message: `The step in the ${label} field must be 1 or more.`,
        };
      }
    }

    let rangeStart = min;
    let rangeEnd = isDow ? 6 : max;

    if (base === '*') {
      // keep full range
    } else if (base.includes('-')) {
      const bounds = base.split('-');
      if (bounds.length !== 2 || !bounds[0] || !bounds[1]) {
        return {
          ok: false,
          code: 'CRON_INVALID_FIELD',
          message: `"${base}" is not a range that the ${label} field accepts.`,
        };
      }
      let a = parseFieldAtom(bounds[0], min, max, names, isDow);
      let b = parseFieldAtom(bounds[1], min, max, names, isDow);
      if (a === null || b === null) {
        return {
          ok: false,
          code: 'CRON_INVALID_FIELD',
          message: `"${base}" does not fit the ${label} field, which goes from ${min} to ${max}.`,
        };
      }
      // Sunday may end a range as 7 (5-7) or by name (FRI-SUN); 0-7 is the whole week.
      if (isDow && (bounds[1] === '7' || (a > 0 && b === 0 && bounds[1] !== '0'))) {
        b = 7;
        if (bounds[0] === '7') a = 7;
      }
      if (a > b) {
        return {
          ok: false,
          code: 'CRON_INVALID_FIELD',
          message: `The range "${base}" in the ${label} field runs backwards. Write it as two parts with a comma.`,
        };
      }
      rangeStart = a;
      rangeEnd = b;
    } else {
      const single = parseFieldAtom(base, min, max, names, isDow);
      if (single === null) {
        return {
          ok: false,
          code: 'CRON_INVALID_FIELD',
          message: `"${base}" does not fit the ${label} field, which goes from ${min} to ${max}.`,
        };
      }
      rangeStart = single;
      rangeEnd = slashParts.length === 2 ? (isDow ? 6 : max) : single;
    }

    for (let v = rangeStart; v <= rangeEnd; v += step) {
      set.add(isDow ? v % 7 : v);
    }
  }

  return { ok: true, values: [...set].sort((a, b) => a - b), wildcard };
}

const clock = (hour: number, minute: number) =>
  `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

function listInWords(items: readonly (string | number)[]): string {
  return items.length < 2
    ? String(items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}

/** "from 09:00 to 17:59", "from 09:00 to 09:59 and 14:00 to 14:59" or a list of hours. */
export function hoursInWords(hours: readonly number[]): string {
  const ranges: [number, number][] = [];
  for (const hour of hours) {
    const last = ranges.at(-1);
    if (last && hour === last[1] + 1) last[1] = hour;
    else ranges.push([hour, hour]);
  }
  if (ranges.length > 2) return `in the hours ${listInWords(hours)}`;
  return `from ${ranges.map(([from, to]) => `${clock(from, 0)} to ${clock(to, 59)}`).join(' and ')}`;
}

export function minutesInWords(minutes: readonly number[]): string {
  return `minute${minutes.length === 1 ? '' : 's'} ${listInWords(minutes)}`;
}

/** "day 1", "days 1 and 15" or "days 1, 3, 5, 7, …". */
function daysInWords(days: readonly number[]): string {
  if (days.length > 6) return `days ${days.slice(0, 4).join(', ')}, …`;
  return `day${days.length === 1 ? '' : 's'} ${listInWords(days)}`;
}

function describeSchedule(fields: readonly CronFieldBreakdown[], posixOr: boolean): string {
  const [minF, hourF, domF, monF, dowF] = fields;
  if (!minF || !hourF || !domF || !monF || !dowF) return '';

  const monthNames = [
    '',
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const dowNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const timeStr = (() => {
    if (minF.wildcard && hourF.wildcard) return 'Every minute';
    if (minF.raw.startsWith('*/')) {
      return hourF.wildcard
        ? `Every ${minF.raw.slice(2)} minutes`
        : `Every ${minF.raw.slice(2)} minutes, ${hoursInWords(hourF.values)}`;
    }
    if (minF.values.length === 1 && hourF.wildcard) {
      return `At ${minutesInWords(minF.values)} of every hour`;
    }
    if (minF.values.length === 1 && hourF.values.length === 1) {
      return `At ${String(hourF.values[0]).padStart(2, '0')}:${String(minF.values[0]).padStart(2, '0')}`;
    }
    return `At ${minutesInWords(minF.values)}, ${hoursInWords(hourF.values)}`;
  })();

  const dayStr = (() => {
    if (domF.wildcard && dowF.wildcard) return '';
    if (!domF.wildcard && dowF.wildcard) return `on ${daysInWords(domF.values)} of the month`;
    if (domF.wildcard && !dowF.wildcard) {
      const label = dowF.values.map((d) => dowNames[d] ?? String(d)).join(', ');
      return `on ${label}`;
    }
    const label = dowF.values.map((d) => dowNames[d] ?? String(d)).join(', ');
    return posixOr
      ? `on ${daysInWords(domF.values)} of the month and also on ${label}`
      : `on ${daysInWords(domF.values)} of the month if it is ${label}`;
  })();

  const monthStr = monF.wildcard
    ? ''
    : `in ${monF.values.map((m) => monthNames[m] ?? String(m)).join(', ')}`;

  return [timeStr, dayStr, monthStr].filter(Boolean).join(', ');
}

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
}

const WEEKDAY_SHORT: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function readZonedParts(fmt: Intl.DateTimeFormat, ms: number): ZonedParts {
  const parts = fmt.formatToParts(new Date(ms));
  let year = 0;
  let month = 1;
  let day = 1;
  let hour = 0;
  let minute = 0;
  let second = 0;
  let weekday = 0;
  for (const p of parts) {
    if (p.type === 'year') year = Number.parseInt(p.value, 10);
    else if (p.type === 'month') month = Number.parseInt(p.value, 10);
    else if (p.type === 'day') day = Number.parseInt(p.value, 10);
    else if (p.type === 'hour') hour = Number.parseInt(p.value, 10) % 24;
    else if (p.type === 'minute') minute = Number.parseInt(p.value, 10);
    else if (p.type === 'second') second = Number.parseInt(p.value, 10);
    else if (p.type === 'weekday') weekday = WEEKDAY_SHORT[p.value] ?? 0;
  }
  return { year, month, day, hour, minute, second, weekday };
}

export interface CronZone {
  name: string;
  read: (ms: number) => ZonedParts;
  display: (ms: number) => string;
}

/** `unknown` holds the name when the browser does not know the zone. */
export function openCronZone(
  wanted: string | undefined,
  withSeconds: boolean,
): CronZone | { unknown: string } {
  const timeZone =
    wanted && wanted !== 'local'
      ? wanted
      : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hourCycle: 'h23',
    });
    const display = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      ...(withSeconds && { second: '2-digit' }),
      hourCycle: 'h23',
      timeZoneName: 'shortOffset',
    });
    return {
      name: timeZone,
      read: (ms) => readZonedParts(parts, ms),
      display: (ms) => display.format(ms),
    };
  } catch {
    return { unknown: timeZone };
  }
}

export function parseCronExpression(
  input: string,
  options: CronOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const raw = input.trim();
  if (raw.length === 0) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'CRON_EMPTY_INPUT',
          message:
            'Enter a cron expression with 5 fields, such as "*/15 9-17 * * 1-5", or a shortcut such as "@daily".',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  if (raw.length > 256) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: 'The expression is longer than 256 characters.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const normalized = SHORTCUTS[raw.toLowerCase()] ?? raw.replace(/\s+/g, ' ');
  if (normalized.startsWith('@')) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'CRON_UNSUPPORTED_DIALECT',
          message: `"${raw}" is not a known shortcut. Use @yearly, @annually, @monthly, @weekly, @daily, @midnight or @hourly.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const parts = normalized.split(' ');
  if (parts.length === 6 || parts.length === 7) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'CRON_UNSUPPORTED_DIALECT',
          message: `This has ${parts.length} fields, so it probably has seconds or a year. Choose Quartz under Syntax for these. Standard cron has 5: minute, hour, day of the month, month, day of the week.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  if (parts.length !== 5) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'CRON_INVALID_FIELD_COUNT',
          message: `Standard cron needs 5 fields with spaces between them: minute, hour, day of the month, month, day of the week. This has ${parts.length}.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const [mRaw = '', hRaw = '', domRaw = '', monRaw = '', dowRaw = ''] = parts;
  const fMin = parseCronField(mRaw, 0, 59, 'minute');
  if (!fMin.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: fMin.code,
          message: fMin.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  const fHour = parseCronField(hRaw, 0, 23, 'hour');
  if (!fHour.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: fHour.code,
          message: fHour.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  const fDom = parseCronField(domRaw, 1, 31, 'day-of-month');
  if (!fDom.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: fDom.code,
          message: fDom.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  const fMon = parseCronField(monRaw, 1, 12, 'month', MONTH_NAMES);
  if (!fMon.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: fMon.code,
          message: fMon.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  const fDow = parseCronField(dowRaw, 0, 7, 'day-of-week', DOW_NAMES, true);
  if (!fDow.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: fDow.code,
          message: fDow.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  // Classic cron (Vixie, cronie): a day has to match both fields when either starts with `*`, which
  // includes `*/2`. Only when both are restricted does a match on one of them suffice.
  const posixOr = !domRaw.startsWith('*') && !dowRaw.startsWith('*');

  // Verify calendar feasibility when the day of month has to match (e.g. `0 0 31 2 *`)
  if (!posixOr) {
    const possible = fMon.values.some((m) =>
      fDom.values.some((d) => d <= (DAYS_IN_MONTH_MAX[m] ?? 31)),
    );
    if (!possible) {
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'CRON_IMPOSSIBLE_SCHEDULE',
            message: `There is no day ${domRaw} in month ${monRaw}, so this never runs.`,
            line: 1,
            column: 1,
            offset: 0,
          },
        ],
      };
    }
  }

  const count = Math.min(25, Math.max(1, Math.trunc(options.count ?? 5)));
  const zone = openCronZone(options.timeZone, false);
  if ('unknown' in zone) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'CRON_INVALID_TIMEZONE',
          message: `There is no time zone named "${zone.unknown}".`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  const timeZone = zone.name;

  const minSet = new Set(fMin.values);
  const hourSet = new Set(fHour.values);
  const domSet = new Set(fDom.values);
  const monSet = new Set(fMon.values);
  const dowSet = new Set(fDow.values);

  const fields: CronFieldBreakdown[] = [
    {
      id: 'minute',
      label: 'Minute (0–59)',
      raw: mRaw,
      values: fMin.values,
      wildcard: fMin.wildcard,
    },
    { id: 'hour', label: 'Hour (0–23)', raw: hRaw, values: fHour.values, wildcard: fHour.wildcard },
    {
      id: 'dayOfMonth',
      label: 'Day of month (1–31)',
      raw: domRaw,
      values: fDom.values,
      wildcard: fDom.wildcard,
    },
    {
      id: 'month',
      label: 'Month (1–12)',
      raw: monRaw,
      values: fMon.values,
      wildcard: fMon.wildcard,
    },
    {
      id: 'dayOfWeek',
      label: 'Day of week (0–6, Sunday is 0)',
      raw: dowRaw,
      values: fDow.values,
      wildcard: fDow.wildcard,
    },
  ];

  const baseMs = options.nowMs ?? Date.now();
  // Start strictly at next whole minute boundary
  let cursorMs = Math.floor(baseMs / 60_000) * 60_000 + 60_000;
  const maxCursorMs = cursorMs + 8 * 366 * 86_400_000;
  const nextRuns: string[] = [];

  while (nextRuns.length < count && cursorMs <= maxCursorMs) {
    const z = zone.read(cursorMs);

    if (!monSet.has(z.month)) {
      const stepMins = z.minute > 0 ? 60 - z.minute : z.day < 28 ? 6 * 60 : 60;
      cursorMs += stepMins * 60_000;
      continue;
    }

    const dayMatches = posixOr
      ? domSet.has(z.day) || dowSet.has(z.weekday)
      : domSet.has(z.day) && dowSet.has(z.weekday);

    if (!dayMatches) {
      const stepMins = z.hour < 22 ? 60 - z.minute : 15 - (z.minute % 15);
      cursorMs += stepMins * 60_000;
      continue;
    }

    if (!hourSet.has(z.hour)) {
      const stepMins = 15 - (z.minute % 15);
      cursorMs += stepMins * 60_000;
      continue;
    }

    if (minSet.has(z.minute)) {
      nextRuns.push(zone.display(cursorMs));
    }
    cursorMs += 60_000;
  }

  const description = describeSchedule(fields, posixOr);
  const note =
    nextRuns.length < count
      ? `Only ${nextRuns.length} ${nextRuns.length === 1 ? 'run' : 'runs'} in the next 8 years.`
      : posixOr
        ? 'It runs when either the day of the month or the day of the week matches, not only when both do.'
        : !fDom.wildcard && !fDow.wildcard
          ? 'Both day fields must match, because one of them starts with *. Some schedulers, such as Kubernetes, run on either.'
          : undefined;

  const data: CronParseData = {
    expression: raw,
    normalized,
    description,
    posixOrSemantics: posixOr,
    timeZone,
    fields,
    nextRuns,
    ...(note ? { note } : {}),
  };

  ctx?.progress(1, 1);
  return {
    ok: true,
    output: [`Description: ${description}`, `Timezone: ${timeZone}`, ...nextRuns].join('\n'),
    data,
    diagnostics: [],
  };
}
