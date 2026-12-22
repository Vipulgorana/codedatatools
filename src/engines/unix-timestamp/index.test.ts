import { describe, expect, it } from 'vitest';
import { convertTimestamp, JS_DATE_MAX_MS, type UnixTimestampData } from './index';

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
      expect(d.note).toContain('Pre-epoch');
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
