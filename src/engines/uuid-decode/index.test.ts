import { describe, expect, it } from 'vitest';
import { engine, readId, readUlid } from './index';

const ctx = { progress: () => undefined };

describe('uuid and ulid decoder', () => {
  it('reads the time of a ULID', () => {
    const rows = readUlid('01ARZ3NDEKTSV4RRFFQ69G5FAV')?.rows ?? [];
    expect(rows[1]?.value).toBe('2016-07-30T23:54:10.259Z');
    expect(rows[3]?.value).toBe('01563e3a-b5d3-d676-4c61-efb99302bd5b');
    expect(readUlid('81ARZ3NDEKTSV4RRFFQ69G5FAV')).toBeUndefined();
  });
  it('reads a UUID v7 and refuses other text', () => {
    expect(readId('017f22e2-79b0-7cc3-98c4-dc0c0c07398f')?.rows[2]?.value).toBe(
      '2022-02-22T19:22:22.000Z',
    );
    expect(engine('abc', undefined, ctx).diagnostics[0]?.code).toBe('ID_UNKNOWN');
  });
});
