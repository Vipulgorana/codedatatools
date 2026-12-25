import { describe, expect, it } from 'vitest';
import {
  convertTimestamp,
  convertTimestampBatch,
  engine,
  JS_DATE_MAX_MS,
  MAX_BATCH_LINES,
  type TimestampBatchData,
  type UnixTimestampData,
  type UnixTimestampOptions,
} from './index';

function convert(input: string, options: UnixTimestampOptions = {}): UnixTimestampData {
  const res = convertTimestamp(input, { timeZone: 'UTC', ...options });
  if (!res.ok) throw new Error(res.diagnostics[0]?.message);
  return res.data as UnixTimestampData;
}

describe('Unix Timestamp Converter', () => {
  it('applies the >= 1e11 auto-detection rule for seconds vs milliseconds and converts date strings', () => {
    const secRes = convertTimestamp('1700000000', { nowMs: 1_700_000_060_000 });
    expect(secRes.ok).toBe(true);
    if (secRes.ok) {
      const d = secRes.data as UnixTimestampData;
      expect(d.detectedMode).toBe('seconds');
      expect(d.epochSeconds).toBe(1_700_000_000);
      expect(d.epochMs).toBe(1_700_000_000_000);
      expect(d.isoUtc).toBe('2023-11-14T22:13:20.000Z');
      expect(d.relativeTime).toBe('1 minute ago');
    }

    const msRes = convertTimestamp('1700000000123');
    expect(msRes.ok).toBe(true);
    if (msRes.ok) {
      const d = msRes.data as UnixTimestampData;
      expect(d.detectedMode).toBe('milliseconds');
      expect(d.epochMs).toBe(1_700_000_000_123);
      expect(d.isoUtc).toBe('2023-11-14T22:13:20.123Z');
    }

    const isoRes = convertTimestamp('2026-12-18T12:00:00Z');
    expect(isoRes.ok).toBe(true);
    if (isoRes.ok) {
      const d = isoRes.data as UnixTimestampData;
      expect(d.detectedMode).toBe('date-string');
      expect(d.epochSeconds).toBe(1_797_595_200);
    }
  });

  it('handles DST transitions accurately across IANA time zones', () => {
    // Before US DST spring-forward (2026-03-08 06:59Z -> EST GMT-5) vs after (07:01Z -> EDT GMT-4)
    const beforeDst = convertTimestamp('2026-03-08T06:30:00Z', { timeZone: 'America/New_York' });
    const afterDst = convertTimestamp('2026-03-08T07:30:00Z', { timeZone: 'America/New_York' });
    expect(beforeDst.ok).toBe(true);
    expect(afterDst.ok).toBe(true);
    if (beforeDst.ok && afterDst.ok) {
      expect((beforeDst.data as UnixTimestampData).zonedFormatted).toContain('01:30:00');
      expect((beforeDst.data as UnixTimestampData).zonedFormatted).toContain('-5');
      expect((afterDst.data as UnixTimestampData).zonedFormatted).toContain('03:30:00');
      expect((afterDst.data as UnixTimestampData).zonedFormatted).toContain('-4');
    }
  });

  it('handles negative pre-1970, post-2038 timestamps, JS Date bounds, and invalid inputs cleanly', () => {
    const pre = convertTimestamp('-86400');
    expect(pre.ok).toBe(true);
    if (pre.ok) {
      const d = pre.data as UnixTimestampData;
      expect(d.isoUtc).toBe('1969-12-31T00:00:00.000Z');
      expect(d.note).toContain('before 1970');
    }

    const post2038 = convertTimestamp('2500000000');
    expect(post2038.ok).toBe(true);
    if (post2038.ok) {
      expect((post2038.data as UnixTimestampData).note).toContain('32-bit');
    }

    const outOfRange = convertTimestamp(String(JS_DATE_MAX_MS + 1), { unit: 'milliseconds' });
    expect(outOfRange.ok).toBe(false);
    if (!outOfRange.ok) expect(outOfRange.diagnostics[0]?.code).toBe('TIMESTAMP_OUT_OF_RANGE');

    const bad = convertTimestamp('not-a-valid-date');
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.diagnostics[0]?.code).toBe('TIMESTAMP_INVALID_FORMAT');
  });
});

describe('microseconds', () => {
  it('reads numbers from 1e14 as microseconds and keeps every digit', () => {
    const d = convert('1700000000123456');
    expect(d.detectedMode).toBe('microseconds');
    expect(d.isoUtc).toBe('2023-11-14T22:13:20.123456Z');
    expect(d.epochSeconds).toBe(1_700_000_000);
    expect(d.epochMs).toBe(1_700_000_000_123);
    expect(d.epochMicroseconds).toBe('1700000000123456');
  });

  it.each([
    ['99999999999', 'seconds'],
    ['100000000000', 'milliseconds'],
    ['99999999999999', 'milliseconds'],
    ['100000000000000', 'microseconds'],
    ['-100000000000000', 'microseconds'],
  ])('reads %s as %s', (input, mode) => {
    expect(convert(input).detectedMode).toBe(mode);
  });

  it('follows the chosen unit instead of the size', () => {
    expect(convert('1', { unit: 'microseconds' }).isoUtc).toBe('1970-01-01T00:00:00.000001Z');
    expect(convert('100000000000000', { unit: 'milliseconds' }).isoUtc).toBe(
      '5138-11-16T09:46:40.000Z',
    );
  });

  it('keeps decimals of seconds, milliseconds and ISO dates without floating point error', () => {
    expect(convert('1700000000.123456').epochMicroseconds).toBe('1700000000123456');
    expect(convert('1700000000123.456').epochMicroseconds).toBe('1700000000123456');
    expect(convert('.5').epochMicroseconds).toBe('500000');
    expect(convert('2023-11-14T22:13:20.123456Z').epochMicroseconds).toBe('1700000000123456');
    expect(convert('2023-11-15T03:43:20.1234567+05:30').epochMicroseconds).toBe('1700000000123456');
  });

  it('rounds down before 1970, so every unit names the same second as the date', () => {
    const d = convert('-1', { unit: 'microseconds' });
    expect(d.isoUtc).toBe('1969-12-31T23:59:59.999999Z');
    expect([d.epochSeconds, d.epochMs, d.epochMicroseconds]).toEqual([-1, -1, '-1']);
  });

  it('checks the range exactly', () => {
    expect(convert('8640000000000000000', { unit: 'microseconds' }).epochMs).toBe(JS_DATE_MAX_MS);
    const over = convertTimestamp('8640000000000000001', { unit: 'microseconds' });
    expect(over.diagnostics[0]?.code).toBe('TIMESTAMP_OUT_OF_RANGE');
  });
});

describe('start and end of day', () => {
  // First and last second of each date, found by scanning it with Python's zoneinfo.
  it.each([
    ['23-hour day', 'America/New_York', '2026-03-08', 1_772_946_000, 1_773_028_799],
    ['25-hour day', 'America/New_York', '2026-11-01', 1_793_505_600, 1_793_595_599],
    ['midnight skipped', 'America/Sao_Paulo', '2018-11-04', 1_541_300_400, 1_541_383_199],
    ['midnight twice', 'America/Havana', '2024-11-03', 1_730_606_400, 1_730_696_399],
    ['change at 00:01', 'America/St_Johns', '2010-11-07', 1_289_097_000, 1_289_186_999],
    ['half-hour offset', 'Asia/Kolkata', '2026-01-15', 1_768_415_400, 1_768_501_799],
    ['next day skipped', 'Pacific/Apia', '2011-12-29', 1_325_152_800, 1_325_239_199],
    ['offset with seconds', 'Africa/Monrovia', '1960-01-01', -315_616_530, -315_530_131],
  ])('%s: %s %s', (_name, timeZone, date, start, end) => {
    expect(convert(date, { timeZone, day: 'start' }).epochMicroseconds).toBe(`${start}000000`);
    expect(convert(date, { timeZone, day: 'end' }).epochMicroseconds).toBe(
      String((BigInt(end) + 1n) * 1_000_000n - 1n),
    );
    // A moment inside the day gives the same boundaries as the date itself.
    const noon = String(start + 12 * 3600);
    expect(convert(noon, { timeZone, day: 'start', unit: 'seconds' }).epochSeconds).toBe(start);
    expect(convert(noon, { timeZone, day: 'end', unit: 'seconds' }).epochSeconds).toBe(end);
  });

  it('uses the day in the chosen zone, not in UTC', () => {
    // 22:13 UTC on 14 November is already 15 November in Tokyo.
    const d = convert('1700000000', { timeZone: 'Asia/Tokyo', day: 'start' });
    expect(d.isoUtc).toBe('2023-11-14T15:00:00.000Z');
  });

  it('handles years before the common era and refuses days beyond the date range', () => {
    const early = convert('-62198755200', { day: 'start' });
    expect(early.isoUtc).toBe('-000001-01-01T00:00:00.000Z');
    const edge = convertTimestamp(String(JS_DATE_MAX_MS), {
      unit: 'milliseconds',
      day: 'end',
      timeZone: 'UTC',
    });
    expect(edge.diagnostics[0]?.code).toBe('TIMESTAMP_OUT_OF_RANGE');
  });
});

describe('several lines', () => {
  it('converts each line by itself and reports bad lines in place', () => {
    const input = '1700000000\r\n\n 1700000000123 \nnot a date\n2026-12-18T12:00:00Z\n';
    const res = convertTimestampBatch(input, { timeZone: 'UTC' });
    expect(res.ok).toBe(true);
    const data = res.data as TimestampBatchData;
    expect([data.converted, data.failed]).toEqual([3, 1]);
    expect(data.items.map((i) => [i.line, i.input, i.ok ? i.data.epochSeconds : i.code])).toEqual([
      [1, '1700000000', 1_700_000_000],
      [3, '1700000000123', 1_700_000_000],
      [4, 'not a date', 'TIMESTAMP_INVALID_FORMAT'],
      [5, '2026-12-18T12:00:00Z', 1_797_595_200],
    ]);
    expect(res.diagnostics).toHaveLength(1);
    expect(res.diagnostics[0]).toMatchObject({ line: 4, offset: input.indexOf('not a date') });
  });

  it('fails when no line can be read, and limits the number of lines', () => {
    expect(convertTimestampBatch('a\nb').ok).toBe(false);
    expect(convertTimestampBatch('\n \n').diagnostics[0]?.code).toBe('TIMESTAMP_EMPTY_INPUT');
    const full = Array.from({ length: MAX_BATCH_LINES }, (_, i) => String(i)).join('\n');
    expect(convertTimestampBatch(full).ok).toBe(true);
    expect(convertTimestampBatch(`${full}\n1`).diagnostics[0]?.code).toBe(
      'TIMESTAMP_TOO_MANY_LINES',
    );
  });

  it('is chosen by the engine when the input has more than one line', () => {
    const ctx = { progress: () => undefined };
    expect(engine('0\n1', { timeZone: 'UTC' }, ctx).output?.split('\n')).toHaveLength(3);
    expect(engine('0\n', { timeZone: 'UTC' }, ctx).output).toContain('Unix seconds: 0');
  });
});
