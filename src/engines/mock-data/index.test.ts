import { describe, expect, it } from 'vitest';
import { engine } from './index';

const ctx = { progress: () => undefined };

const sample = '{"id":7,"email":"x","city":"y","active":true,"tags":["a"]}';
const make = (count: string, seed = '1') =>
  JSON.parse(engine(sample, { count, seed }, ctx).output ?? '[]') as Record<string, unknown>[];

describe('mock-data', () => {
  it('keeps the shape and types of the sample', () => {
    const rows = make('50');
    expect(rows).toHaveLength(50);
    for (const row of rows) {
      expect(Object.keys(row)).toEqual(['id', 'email', 'city', 'active', 'tags']);
      expect(row['email']).toMatch(/@example\.com$/);
      expect(typeof row['active']).toBe('boolean');
      expect(Array.isArray(row['tags'])).toBe(true);
    }
    expect(rows.map((r) => r['id'])).toEqual(rows.map((_, i) => i + 1));
  });
  it('repeats with the same seed and changes with another', () => {
    expect(make('5')).toEqual(make('5'));
    expect(make('5', '2')).not.toEqual(make('5'));
  });
  it('refuses counts outside the range', () => {
    for (const count of ['0', '5001', 'x'])
      expect(engine(sample, { count }, ctx).diagnostics[0]?.code).toBe('MOCK_BAD_COUNT');
  });
});
