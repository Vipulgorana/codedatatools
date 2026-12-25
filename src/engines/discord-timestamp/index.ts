import type { Engine, EngineResult } from '../../workspace/contracts';

export const DISCORD_CODES = [
  'DISCORD_INVALID_DATE',
  'DISCORD_UNKNOWN_ZONE',
  'DISCORD_NO_SUCH_TIME',
] as const;

export const STYLES = [
  { id: 'R', label: 'Relative' },
  { id: 'F', label: 'Date and time with weekday' },
  { id: 'f', label: 'Date and time' },
  { id: 'D', label: 'Long date' },
  { id: 'd', label: 'Short date' },
  { id: 't', label: 'Time' },
  { id: 'T', label: 'Time with seconds' },
  { id: 's', label: 'Short date and time' },
  { id: 'S', label: 'Short date and time with seconds' },
] as const;
type Style = (typeof STYLES)[number]['id'];

export interface DiscordOptions {
  timeZone?: string;
  /** For the relative text. */
  now?: number;
  locale?: string;
}
export interface DiscordData {
  seconds: number;
  rows: { id: Style; label: string; code: string; preview: string }[];
}

const FORMATS: Record<Exclude<Style, 'R'>, Intl.DateTimeFormatOptions> = {
  F: {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  },
  f: { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' },
  D: { day: 'numeric', month: 'long', year: 'numeric' },
  d: { day: '2-digit', month: '2-digit', year: 'numeric' },
  t: { hour: 'numeric', minute: '2-digit' },
  T: { hour: 'numeric', minute: '2-digit', second: '2-digit' },
  s: { day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit' },
  S: {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  },
};

function relative(seconds: number, locale: string): string {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  for (const [unit, size] of [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['day', 86_400],
    ['hour', 3600],
    ['minute', 60],
  ] as const)
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  return format.format(Math.round(seconds), 'second');
}

/** The clock time in a zone at a moment, as if it were UTC. */
function wallTime(epochMs: number, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
      .formatToParts(epochMs)
      .map((part) => [part.type, Number(part.value)]),
  );
  return Date.UTC(
    parts['year'] ?? 0,
    (parts['month'] ?? 1) - 1,
    parts['day'],
    parts['hour'],
    parts['minute'],
    parts['second'],
  );
}

/** The date and time for a date field in the given zone: 2025-12-31T23:59. */
export const localInput = (epochMs: number, timeZone: string): string =>
  new Date(wallTime(epochMs, timeZone)).toISOString().slice(0, 16);

/** Input: "2025-12-31 23:59", and in the examples of the page a time zone behind it. */
export const engine: Engine<DiscordOptions | undefined> = (input, options): EngineResult => {
  const at = { line: 1, column: 1, offset: 0 };
  const fail = (code: (typeof DISCORD_CODES)[number], message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, ...at }],
  });
  const match = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d))?(?: (\S+))?$/.exec(
    input.trim(),
  );
  const [year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0] = (match ?? [])
    .slice(1, 7)
    .map((v) => Number(v ?? 0));
  const wall = Date.UTC(year, month - 1, day, hour, minute, second);
  const check = new Date(wall);
  if (
    !match ||
    year < 1000 ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute
  )
    return fail('DISCORD_INVALID_DATE', 'Choose a date and a time.');
  const timeZone = match[7] ?? options?.timeZone ?? 'UTC';
  let epochMs: number;
  try {
    // Twice, because the first guess can lie on the other side of a clock change.
    epochMs = wall - (wallTime(wall, timeZone) - wall);
    epochMs += wall - wallTime(epochMs, timeZone);
  } catch {
    return fail('DISCORD_UNKNOWN_ZONE', `${timeZone.slice(0, 40)} is not a time zone.`);
  }
  const skipped = wallTime(epochMs, timeZone) !== wall;
  const seconds = Math.floor(epochMs / 1000);
  const locale = options?.locale ?? 'en-GB';
  const now = options?.now ?? epochMs;
  const rows = STYLES.map(({ id, label }) => ({
    id,
    label,
    code: `<t:${seconds}:${id}>`,
    preview:
      id === 'R'
        ? relative((epochMs - now) / 1000, locale)
        : new Intl.DateTimeFormat(locale, { ...FORMATS[id], timeZone }).format(epochMs),
  }));
  const data: DiscordData = { seconds, rows };
  return {
    ok: true,
    output: rows.map((r) => (options ? `${r.code}  ${r.preview}` : r.code)).join('\n'),
    data,
    diagnostics: skipped
      ? [
          {
            severity: 'warning',
            code: 'DISCORD_NO_SUCH_TIME',
            message:
              'The clocks go forward at this moment, so this time does not exist on that day. The code uses a time one hour away.',
            ...at,
          },
        ]
      : [],
  };
};
