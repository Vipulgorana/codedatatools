import type { Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { parseDocConfigInput } from '../random-shared';

export type TimestampUnitMode = 'auto' | 'seconds' | 'milliseconds' | 'microseconds' | 'date';
/** `start` and `end` move the moment to the first or last microsecond of its day in the zone. */
export type TimestampDayMode = 'exact' | 'start' | 'end';

export interface UnixTimestampOptions {
  unit?: TimestampUnitMode;
  timeZone?: string;
  day?: TimestampDayMode;
  nowMs?: number;
}

export const JS_DATE_MAX_MS = 8_640_000_000_000_000;
export const AUTO_MS_THRESHOLD = 1e11; // >= 1e11 (or <= -1e11) treated as milliseconds per TOOLS.md
export const AUTO_US_THRESHOLD = 1e14; // >= 1e14 (or <= -1e14) treated as microseconds per TOOLS.md
export const MAX_VALUE_LENGTH = 256;
export const MAX_BATCH_LINES = 1000;

export interface UnixTimestampData {
  /** Whole seconds and milliseconds, rounded down (towards the past) as in POSIX. */
  epochMs: number;
  epochSeconds: number;
  /** A string, because the range is wider than the integers a JSON number holds exactly. */
  epochMicroseconds: string;
  isoUtc: string;
  utcReadable: string;
  zonedFormatted: string;
  timeZone: string;
  relativeTime: string;
  detectedMode: 'seconds' | 'milliseconds' | 'microseconds' | 'date-string';
  note?: string;
}

export type TimestampBatchItem = { line: number; input: string } & (
  { ok: true; data: UnixTimestampData } | { ok: false; code: string; message: string }
);

export interface TimestampBatchData {
  timeZone: string;
  converted: number;
  failed: number;
  items: TimestampBatchItem[];
}

const NUMERIC_RE = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/;
/** An ISO 8601 time with more than three decimals, which `Date.parse` cannot hold. */
const ISO_FRACTION_RE = /^([-+]?\d{4,6}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}\.\d{3})(\d+)(.*)$/i;
const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

function formatRelativeFromMs(targetMs: number, nowMs: number): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, 'second');
  const diffMin = Math.round(diffSec / 60);
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute');
  const diffHour = Math.round(diffSec / 3600);
  if (Math.abs(diffHour) < 24) return rtf.format(diffHour, 'hour');
  const diffDay = Math.round(diffSec / 86400);
  if (Math.abs(diffDay) < 30) return rtf.format(diffDay, 'day');
  const diffMonth = Math.round(diffDay / 30);
  if (Math.abs(diffMonth) < 12) return rtf.format(diffMonth, 'month');
  return rtf.format(Math.round(diffDay / 365), 'year');
}

interface Zone {
  name: string;
  display: Intl.DateTimeFormat;
  parts: Intl.DateTimeFormat;
}

/** Null when the browser does not know the zone. */
function openZone(name: string): Zone | null {
  const fields = {
    timeZone: name,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  } as const;
  try {
    return {
      name,
      display: new Intl.DateTimeFormat('en-CA', { ...fields, timeZoneName: 'shortOffset' }),
      parts: new Intl.DateTimeFormat('en-US', { ...fields, calendar: 'gregory', era: 'short' }),
    };
  } catch {
    return null;
  }
}

/** The clock time in the zone, written as if it were UTC. */
function wallClockMs(ms: number, zone: Zone): number {
  const part: Record<string, string> = {};
  for (const { type, value } of zone.parts.formatToParts(ms)) part[type] = value;
  const year = Number(part['year']);
  const wall = new Date(0);
  wall.setUTCFullYear(
    part['era'] === 'BC' ? 1 - year : year,
    Number(part['month']) - 1,
    Number(part['day']),
  );
  wall.setUTCHours(Number(part['hour']), Number(part['minute']), Number(part['second']));
  return wall.getTime();
}

/**
 * First moment of a calendar day in the zone. `midnight` is that day's 00:00 written as UTC.
 * Usually this is 00:00, but clocks can skip midnight or show it twice, and zones have skipped
 * whole days. Null when the day is at the edge of the JavaScript date range.
 */
function startOfDayMs(midnight: number, zone: Zone): number | null {
  // Every offset is below 16 hours, so the day starts well inside this window.
  let before = midnight - 36 * HOUR_MS;
  let after = midnight + 36 * HOUR_MS;
  if (before < -JS_DATE_MAX_MS || after > JS_DATE_MAX_MS) return null;
  const candidates = [before, after]
    .map((ms) => midnight - (wallClockMs(ms, zone) - ms))
    .filter((ms) => wallClockMs(ms, zone) === midnight);
  if (candidates.length > 0) return Math.min(...candidates);
  // Midnight was skipped: find the first moment that belongs to this day or a later one.
  while (after - before > 1) {
    const middle = Math.floor((before + after) / 2);
    if (wallClockMs(middle, zone) >= midnight) after = middle;
    else before = middle;
  }
  return after;
}

function floorDiv(value: bigint, divisor: bigint): bigint {
  const quotient = value / divisor;
  return value % divisor < 0n ? quotient - 1n : quotient;
}

/** Exact decimal to microseconds. `decimals` is 6 for seconds, 3 for milliseconds, 0 for microseconds. */
function decimalToMicros(raw: string, decimals: number): bigint {
  const [whole = '', fraction = ''] = raw.replace(/^[-+]/, '').split('.');
  const micros = BigInt(whole + fraction.slice(0, decimals).padEnd(decimals, '0'));
  return raw.startsWith('-') ? -micros : micros;
}

const UNIT_DECIMALS = { seconds: 6, milliseconds: 3, microseconds: 0 } as const;

interface Failure {
  code: string;
  message: string;
}

const OUT_OF_RANGE: Failure = {
  code: 'TIMESTAMP_OUT_OF_RANGE',
  message:
    'Timestamp exceeds JavaScript Date representable range (±8.64e15 ms; ±271,821 years around 1970).',
};

function convertValue(
  raw: string,
  unitMode: TimestampUnitMode,
  day: TimestampDayMode,
  zone: Zone,
  nowMs: number,
): { data: UnixTimestampData } | { failure: Failure } {
  if (raw.length > MAX_VALUE_LENGTH) {
    return {
      failure: {
        code: 'INPUT_TOO_LARGE',
        message: `Timestamp/date input must be ${MAX_VALUE_LENGTH} characters or fewer.`,
      },
    };
  }

  let micros: bigint;
  let detectedMode: UnixTimestampData['detectedMode'];

  if (unitMode !== 'date' && NUMERIC_RE.test(raw)) {
    const size = Math.abs(Number(raw));
    detectedMode =
      unitMode !== 'auto'
        ? unitMode
        : size >= AUTO_US_THRESHOLD
          ? 'microseconds'
          : size >= AUTO_MS_THRESHOLD
            ? 'milliseconds'
            : 'seconds';
    micros = decimalToMicros(raw, UNIT_DECIMALS[detectedMode]);
  } else if (unitMode !== 'auto' && unitMode !== 'date') {
    return {
      failure: {
        code: 'TIMESTAMP_INVALID_FORMAT',
        message: `Expected numeric ${unitMode} value, got "${raw}". Switch Unit to Auto or Date string to parse dates.`,
      },
    };
  } else {
    const long = ISO_FRACTION_RE.exec(raw);
    const parsed = Date.parse(long ? `${long[1]}${long[3]}` : raw);
    if (Number.isNaN(parsed)) {
      return {
        failure: {
          code: 'TIMESTAMP_INVALID_FORMAT',
          message: `Unrecognized date or timestamp "${raw}". Examples: 1700000000, 1700000000000, or 2026-12-18T12:00:00Z.`,
        },
      };
    }
    micros = BigInt(parsed) * 1000n + BigInt((long?.[2] ?? '').slice(0, 3).padEnd(3, '0'));
    detectedMode = 'date-string';
  }

  const maxMicros = BigInt(JS_DATE_MAX_MS) * 1000n;
  if (micros > maxMicros || micros < -maxMicros) return { failure: OUT_OF_RANGE };

  if (day !== 'exact') {
    const ms = Number(floorDiv(micros, 1000n));
    // A date without a time names a day in the chosen zone, not a moment in UTC.
    const wall =
      detectedMode === 'date-string' && ISO_DATE_ONLY_RE.test(raw) ? ms : wallClockMs(ms, zone);
    const midnight = Math.floor(wall / DAY_MS) * DAY_MS;
    const boundary = startOfDayMs(day === 'start' ? midnight : midnight + DAY_MS, zone);
    if (boundary === null) return { failure: OUT_OF_RANGE };
    micros = BigInt(boundary) * 1000n - (day === 'end' ? 1n : 0n);
  }

  const epochMs = Number(floorDiv(micros, 1000n));
  const epochSeconds = Math.floor(epochMs / 1000);
  const subMs = Number(micros - BigInt(epochMs) * 1000n);
  const date = new Date(epochMs);
  const iso = date.toISOString();

  let note: string | undefined;
  if (epochSeconds > 2_147_483_647) {
    note =
      'Exceeds signed 32-bit Unix time_t max (2038-01-19T03:14:07Z); valid in 64-bit timestamps and JS Date.';
  } else if (epochMs < 0) {
    note = 'Pre-epoch negative timestamp (before 1970-01-01T00:00:00Z).';
  }

  return {
    data: {
      epochMs,
      epochSeconds,
      epochMicroseconds: String(micros),
      isoUtc: subMs === 0 ? iso : iso.replace('Z', `${String(subMs).padStart(3, '0')}Z`),
      utcReadable: date.toUTCString(),
      zonedFormatted: zone.display.format(date),
      timeZone: zone.name,
      relativeTime: formatRelativeFromMs(epochMs, nowMs),
      detectedMode,
      ...(note ? { note } : {}),
    },
  };
}

function fail({ code, message }: Failure): EngineResult {
  return {
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  };
}

function resolveZone(timeZone: string | undefined): { zone: Zone } | { failure: Failure } {
  const name =
    timeZone && timeZone !== 'local'
      ? timeZone
      : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const zone = openZone(name);
  return zone
    ? { zone }
    : {
        failure: {
          code: 'TIMESTAMP_INVALID_TIMEZONE',
          message: `Unknown IANA timezone "${name}".`,
        },
      };
}

const EMPTY_INPUT: Failure = {
  code: 'TIMESTAMP_EMPTY_INPUT',
  message: 'Enter a Unix timestamp or an ISO 8601 date string.',
};

export function convertTimestamp(
  input: string,
  options: UnixTimestampOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const raw = input.trim();
  if (raw.length === 0) return fail(EMPTY_INPUT);
  const resolved = resolveZone(options.timeZone);
  if ('failure' in resolved) return fail(resolved.failure);

  const result = convertValue(
    raw,
    options.unit ?? 'auto',
    options.day ?? 'exact',
    resolved.zone,
    options.nowMs ?? Date.now(),
  );
  if ('failure' in result) return fail(result.failure);

  const { data } = result;
  ctx?.progress(1, 1);
  return {
    ok: true,
    output: [
      `ISO 8601 (UTC): ${data.isoUtc}`,
      `RFC 2822 (UTC): ${data.utcReadable}`,
      `Target zone (${data.timeZone}): ${data.zonedFormatted}`,
      `Unix seconds: ${data.epochSeconds}`,
      `Unix milliseconds: ${data.epochMs}`,
      `Unix microseconds: ${data.epochMicroseconds}`,
      `Relative: ${data.relativeTime}`,
    ].join('\n'),
    data,
    diagnostics: [],
  };
}

export function batchColumns(timeZone: string): string[] {
  return [
    'Input',
    'Read as',
    'ISO 8601 (UTC)',
    `Zoned (${timeZone})`,
    'Unix seconds',
    'Unix milliseconds',
    'Unix microseconds',
  ];
}

/** Cells after the input, in the order of `batchColumns`. */
export function batchCells(data: UnixTimestampData): string[] {
  return [
    data.detectedMode,
    data.isoUtc,
    data.zonedFormatted,
    String(data.epochSeconds),
    String(data.epochMs),
    data.epochMicroseconds,
  ];
}

/**
 * Converts one value per line. Blank lines are skipped. A line that cannot be read is reported in
 * its place and does not stop the others; the result fails only when no line can be read.
 */
export function convertTimestampBatch(
  input: string,
  options: UnixTimestampOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const lines: { line: number; input: string }[] = [];
  const offsets = new Map<number, number>();
  let offset = 0;
  for (const [index, text] of input.split('\n').entries()) {
    const value = text.trim();
    if (value !== '') {
      lines.push({ line: index + 1, input: value });
      offsets.set(index + 1, offset);
    }
    offset += text.length + 1;
  }
  if (lines.length === 0) return fail(EMPTY_INPUT);
  if (lines.length > MAX_BATCH_LINES) {
    return fail({
      code: 'TIMESTAMP_TOO_MANY_LINES',
      message: `Convert up to ${MAX_BATCH_LINES.toLocaleString('en-US')} lines at a time. This input has ${lines.length.toLocaleString('en-US')}.`,
    });
  }
  const resolved = resolveZone(options.timeZone);
  if ('failure' in resolved) return fail(resolved.failure);

  const nowMs = options.nowMs ?? Date.now();
  const items = lines.map((entry): TimestampBatchItem => {
    const result = convertValue(
      entry.input,
      options.unit ?? 'auto',
      options.day ?? 'exact',
      resolved.zone,
      nowMs,
    );
    return 'failure' in result
      ? { ...entry, ok: false, ...result.failure }
      : { ...entry, ok: true, data: result.data };
  });
  const failures = items.filter((item) => !item.ok);
  const diagnostics = failures.map((item) => ({
    severity: 'error' as const,
    code: item.code,
    message: `Line ${item.line}: ${item.message}`,
    line: item.line,
    column: 1,
    offset: offsets.get(item.line) ?? 0,
  }));
  if (failures.length === items.length) return { ok: false, diagnostics };

  const data: TimestampBatchData = {
    timeZone: resolved.zone.name,
    converted: items.length - failures.length,
    failed: failures.length,
    items,
  };
  ctx?.progress(1, 1);
  return {
    ok: true,
    output: [
      batchColumns(data.timeZone),
      ...items.map((item) => [item.input, ...(item.ok ? batchCells(item.data) : [item.message])]),
    ]
      .map((cells) => cells.join('\t'))
      .join('\n'),
    data,
    diagnostics,
  };
}

/** One value gives a detailed result, several lines give a table. */
export function isBatchInput(input: string): boolean {
  return input.trim().includes('\n');
}

export const engine: Engine<UnixTimestampOptions | undefined> = (input, options, ctx) => {
  if (!options && (input.startsWith('{') || input.includes('value='))) {
    const cfg = parseDocConfigInput(input);
    const val = cfg['value'] ?? input;
    return convertTimestamp(
      val,
      {
        ...(cfg['unit'] ? { unit: cfg['unit'] as TimestampUnitMode } : {}),
        ...(cfg['timeZone'] ? { timeZone: cfg['timeZone'] } : {}),
        ...(cfg['day'] ? { day: cfg['day'] as TimestampDayMode } : {}),
      },
      ctx,
    );
  }
  const convert = isBatchInput(input) ? convertTimestampBatch : convertTimestamp;
  return convert(input, options ?? {}, ctx);
};
