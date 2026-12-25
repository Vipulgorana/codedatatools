import type { Engine, EngineResult } from '../../workspace/contracts';
import { parseDate, dayNumber } from '../calendar-shared';

export const ZONE_CODES = ['ZONE_EMPTY_INPUT', 'ZONE_INVALID_TIME', 'ZONE_UNKNOWN_ZONE'] as const;
type Code = (typeof ZONE_CODES)[number];

export interface TimeZoneData {
  rows: { id: string; label: string; value: string }[];
  note?: string;
}

function formatter(timeZone: string): Intl.DateTimeFormat | null {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    });
  } catch {
    return null;
  }
}

function read(format: Intl.DateTimeFormat, ms: number) {
  const parts = Object.fromEntries(format.formatToParts(ms).map((p) => [p.type, p.value]));
  const wall = Date.UTC(
    Number(parts['year']),
    Number(parts['month']) - 1,
    Number(parts['day']),
    Number(parts['hour']),
    Number(parts['minute']),
  );
  return {
    wall,
    text: `${parts['weekday']} ${parts['year']}-${parts['month']}-${parts['day']} ${parts['hour']}:${parts['minute']}`,
  };
}

const offsetText = (ms: number) => {
  const minutes = Math.round(ms / 60_000);
  const abs = Math.abs(minutes);
  return `UTC${minutes < 0 ? '-' : '+'}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
};

/**
 * Input: `2026-06-01 15:00 Europe/London to Asia/Kolkata, America/New_York`.
 * A time that a clock skips or repeats is reported in `note`.
 */
export const engine: Engine = (input): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const text = input.trim();
  if (text === '') return fail('ZONE_EMPTY_INPUT', 'Enter a date and time.');
  const match = /^(\S+?)[ T]+(\d{1,2}):(\d{2})\s+(\S+)\s+to\s+(.+)$/i.exec(text);
  const date = match ? parseDate(match[1] ?? '') : null;
  const hour = Number(match?.[2]);
  const minute = Number(match?.[3]);
  if (!match || !date || hour > 23 || minute > 59)
    return fail('ZONE_INVALID_TIME', 'Write the time as 2026-06-01 15:00.');
  const names = [
    match[4] ?? '',
    ...(match[5] ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  ];
  const formats = names.map((name) => formatter(name));
  const bad = formats.findIndex((f) => !f);
  if (bad >= 0 || names.length > 20)
    return fail(
      'ZONE_UNKNOWN_ZONE',
      `${(names[bad] ?? 'This list').slice(0, 40)} is not a time zone.`,
    );
  const source = formats[0] as Intl.DateTimeFormat;
  const wall = dayNumber(date) * 86_400_000 + hour * 3_600_000 + minute * 60_000;
  const offsetAt = (ms: number) => read(source, ms).wall - ms;
  // The offsets on both sides of a change give every instant that can show this time.
  const found = [...new Set([offsetAt(wall - 86_400_000), offsetAt(wall + 86_400_000)])]
    .map((offset) => wall - offset)
    .filter((ms) => read(source, ms).wall === wall)
    .sort((a, b) => a - b);
  let note: string | undefined;
  let instant = found[0];
  if (instant === undefined) {
    instant = wall - offsetAt(wall - 86_400_000);
    note = `Clocks in ${names[0]} skip this time. The result uses ${read(source, instant).text.slice(-5)}.`;
  } else if (found.length > 1) {
    note = `This time happens twice in ${names[0]}. The result uses the first one.`;
  }
  const rows = names.map((name, i) => {
    const there = read(formats[i] as Intl.DateTimeFormat, instant);
    return {
      id: `zone-${i}`,
      label: name,
      value: `${there.text} (${offsetText(there.wall - instant)})`,
    };
  });
  rows.push({
    id: 'utc',
    label: 'UTC',
    value: new Date(instant).toISOString().replace('.000Z', 'Z'),
  });
  return {
    ok: true,
    output: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    data: { rows, ...(note ? { note } : {}) } satisfies TimeZoneData,
    diagnostics: [],
  };
};
