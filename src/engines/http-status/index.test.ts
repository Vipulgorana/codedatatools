import { describe, expect, it } from 'vitest';
import { engine, searchStatuses, STATUSES } from './index';

const ctx = { progress: () => undefined };

const code = (input: string) => engine(input, undefined, ctx).diagnostics[0]?.code;

describe('HTTP status codes', () => {
  it('has each code once', () => {
    expect(new Set(STATUSES.map((r) => r.code)).size).toBe(STATUSES.length);
  });
  it('finds by number, family and word', () => {
    expect(searchStatuses('502')[0]?.name).toBe('Bad Gateway');
    expect(searchStatuses('3xx').every((r) => r.code >= 300 && r.code < 400)).toBe(true);
    expect(searchStatuses('timeout').map((r) => r.code)).toContain(504);
    expect(code('nothing like this')).toBe('STATUS_NOT_FOUND');
  });
});
