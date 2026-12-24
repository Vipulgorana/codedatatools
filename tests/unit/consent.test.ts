import { describe, expect, it } from 'vitest';
import {
  GA_MEASUREMENT_ID,
  NO_ANALYTICS_TOOL_IDS,
  isMeasurementId,
  mustAskFirst,
} from '../../src/analytics/config';
import {
  CONSENT_DAYS,
  CONSENT_KEY,
  readConsent,
  reportedLocation,
  reportedReferrer,
  writeConsent,
} from '../../src/lib/consent';
import { registry } from '../../src/registry';

const NOW = 1_766_400_000_000;
const DAY = 86_400_000;
function memory(value?: string) {
  const data = new Map<string, string>(value === undefined ? [] : [[CONSENT_KEY, value]]);
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe('analytics consent (ADR-066)', () => {
  it('lets a yes expire and keeps a no', () => {
    const end = NOW + CONSENT_DAYS * DAY;
    for (const answer of [true, false]) {
      const store = memory();
      expect(readConsent(store, NOW)).toBeUndefined();
      expect(writeConsent(store, answer, NOW)).toBe(true);
      expect(readConsent(store, NOW)).toBe(answer);
      expect(readConsent(store, end - 1)).toBe(answer);
      expect(readConsent(store, end)).toBe(answer ? undefined : false);
    }
  });

  it('asks first in Europe, the UK and Switzerland, and when the country is unclear', () => {
    const trace = (loc: string) => `fl=1\nip=203.0.113.1\ncolo=FRA\nloc=${loc}\ntls=TLSv1.3\n`;
    for (const loc of ['DE', 'FR', 'IE', 'NO', 'IS', 'LI', 'GB', 'CH', 'RE', 'XX', 'T1', ''])
      expect(mustAskFirst(trace(loc)), loc).toBe(true);
    for (const loc of ['IN', 'US', 'BR', 'JP', 'TR'])
      expect(mustAskFirst(trace(loc)), loc).toBe(false);
    expect(mustAskFirst('<html>loc=US</html>')).toBe(true);
    expect(mustAskFirst('')).toBe(true);
  });

  it.each([
    'true',
    'null',
    '{',
    '[]',
    '{"v":1,"analytics":"true","t":1}',
    '{"v":2,"analytics":true,"t":1766400000000}',
    '{"v":1,"analytics":true}',
    `{"v":1,"analytics":true,"t":${NOW + DAY}}`,
  ])('never reads %s as consent', (value) => {
    expect(readConsent(memory(value), NOW)).toBeUndefined();
  });

  it('treats blocked storage as no answer and reports a failed save', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => undefined,
    };
    expect(readConsent(blocked, NOW)).toBeUndefined();
    expect(readConsent(undefined, NOW)).toBeUndefined();
    expect(writeConsent(blocked, true, NOW)).toBe(false);
    expect(writeConsent(undefined, true, NOW)).toBe(false);
  });

  it('reports the canonical address with campaign labels and nothing else', () => {
    const page = 'https://codedatatools.com/json-formatter';
    expect(reportedLocation(page, '')).toBe(page);
    expect(reportedLocation(page, '?q=secret&input={"a":1}&utm_term=x')).toBe(page);
    expect(reportedLocation(page, '?utm_source=producthunt&utm_medium=social&q=1')).toBe(
      `${page}?utm_source=producthunt&utm_medium=social`,
    );
    expect(reportedLocation(page, '?utm_source=me@example.com&utm_campaign=a%20b')).toBe(page);
  });

  it('reports only the host of another site, and no query of this one', () => {
    const own = 'https://codedatatools.com';
    expect(reportedReferrer('https://www.google.com/search?q=private', own)).toBe(
      'https://www.google.com/',
    );
    expect(reportedReferrer(`${own}/tools?q=private#x`, own)).toBe(`${own}/tools`);
    for (const none of ['', 'about:blank', 'android-app://com.example/'])
      expect(reportedReferrer(none, own)).toBe('');
  });

  it('accepts a real measurement ID only', () => {
    expect(isMeasurementId('G-AB12CD34EF')).toBe(true);
    for (const id of ['G-XXXXXXXXXX', '', 'UA-1234-1', 'g-ab12cd34ef', "G-AB12CD34EF'"])
      expect(isMeasurementId(id)).toBe(false);
    expect(GA_MEASUREMENT_ID).toMatch(/^G-[A-Z0-9]{10}$/);
  });

  it('names existing tools, with HTML Viewer among them (ADR-050)', () => {
    const ids = registry.tools.map((t) => t.id);
    for (const id of NO_ANALYTICS_TOOL_IDS) expect(ids).toContain(id);
    expect(NO_ANALYTICS_TOOL_IDS).toContain('html-viewer');
  });
});
