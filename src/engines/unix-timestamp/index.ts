import type { Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { parseDocConfigInput } from '../random-shared';

export type TimestampUnitMode = 'auto' | 'seconds' | 'milliseconds' | 'date';

export interface UnixTimestampOptions {
  unit?: TimestampUnitMode;
  timeZone?: string;
  nowMs?: number;
}

export const JS_DATE_MAX_MS = 8_640_000_000_000_000;
export const AUTO_MS_THRESHOLD = 1e11; // >= 1e11 (or <= -1e11) treated as milliseconds per TOOLS.md

export interface UnixTimestampData {
  epochMs: number;
  epochSeconds: number;
  isoUtc: string;
  utcReadable: string;
  zonedFormatted: string;
  timeZone: string;
  relativeTime: string;
  detectedMode: 'seconds' | 'milliseconds' | 'date-string';
  note?: string;
}

const NUMERIC_RE = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/;

function formatRelativeFromMs(targetMs: number, nowMs: number): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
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

function formatZoned(date: Date, timeZone: string): { ok: true; text: string } | { ok: false } {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'shortOffset',
    });
    return { ok: true, text: fmt.format(date) };
  } catch {
    return { ok: false };
  }
}

export function convertTimestamp(
  input: string,
  options: UnixTimestampOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const raw = input.trim();
  if (raw.length === 0) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'TIMESTAMP_EMPTY_INPUT',
          message: 'Enter a Unix timestamp (seconds/milliseconds) or ISO 8601 date string.',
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
          message: 'Timestamp/date input must be 256 characters or fewer.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const unitMode: TimestampUnitMode = options.unit ?? 'auto';
  const timeZone =
    options.timeZone && options.timeZone !== 'local'
      ? options.timeZone
      : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const nowMs = options.nowMs ?? Date.now();

  let epochMs: number;
  let detectedMode: 'seconds' | 'milliseconds' | 'date-string';

  if (unitMode !== 'date' && NUMERIC_RE.test(raw)) {
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'TIMESTAMP_OUT_OF_RANGE',
            message: 'Numeric timestamp overflows finite IEEE-754 range.',
            line: 1,
            column: 1,
            offset: 0,
          },
        ],
      };
    }
    const asMs =
      unitMode === 'milliseconds'
        ? true
        : unitMode === 'seconds'
          ? false
          : Math.abs(num) >= AUTO_MS_THRESHOLD;
    detectedMode = asMs ? 'milliseconds' : 'seconds';
    epochMs = asMs ? Math.trunc(num) : Math.round(num * 1000);
  } else if (unitMode === 'seconds' || unitMode === 'milliseconds') {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'TIMESTAMP_INVALID_FORMAT',
          message: `Expected numeric ${unitMode} value, got "${raw}". Switch Unit to Auto or Date string to parse dates.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  } else {
    const parsed = Date.parse(raw);
    if (Number.isNaN(parsed)) {
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'TIMESTAMP_INVALID_FORMAT',
            message: `Unrecognized date or timestamp "${raw}". Examples: 1700000000, 1700000000000, or 2026-12-18T12:00:00Z.`,
            line: 1,
            column: 1,
            offset: 0,
          },
        ],
      };
    }
    epochMs = parsed;
    detectedMode = 'date-string';
  }

  if (Math.abs(epochMs) > JS_DATE_MAX_MS) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'TIMESTAMP_OUT_OF_RANGE',
          message: `Timestamp exceeds JavaScript Date representable range (±8.64e15 ms; ±271,821 years around 1970).`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const d = new Date(epochMs);
  const zoned = formatZoned(d, timeZone);
  if (!zoned.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'TIMESTAMP_INVALID_TIMEZONE',
          message: `Unknown IANA timezone "${timeZone}".`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const epochSeconds = Math.trunc(epochMs / 1000);
  const isoUtc = d.toISOString();
  const utcReadable = d.toUTCString();
  const relativeTime = formatRelativeFromMs(epochMs, nowMs);

  let note: string | undefined;
  if (epochSeconds > 2_147_483_647) {
    note =
      'Exceeds signed 32-bit Unix time_t max (2038-01-19T03:14:07Z); valid in 64-bit timestamps and JS Date.';
  } else if (epochMs < 0) {
    note = 'Pre-epoch negative timestamp (before 1970-01-01T00:00:00Z).';
  }

  const data: UnixTimestampData = {
    epochMs,
    epochSeconds,
    isoUtc,
    utcReadable,
    zonedFormatted: zoned.text,
    timeZone,
    relativeTime,
    detectedMode,
    ...(note ? { note } : {}),
  };

  ctx?.progress(1, 1);
  return {
    ok: true,
    output: [
      `ISO 8601 (UTC): ${isoUtc}`,
      `RFC 2822 (UTC): ${utcReadable}`,
      `Target zone (${timeZone}): ${zoned.text}`,
      `Unix seconds: ${epochSeconds}`,
      `Unix milliseconds: ${epochMs}`,
      `Relative: ${relativeTime}`,
    ].join('\n'),
    data,
    diagnostics: [],
  };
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
      },
      ctx,
    );
  }
  return convertTimestamp(input, options ?? {}, ctx);
};
