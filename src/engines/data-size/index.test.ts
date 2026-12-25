import { describe, expect, it } from 'vitest';
import { engine, type DataSizeData } from './index';

const ctx = { progress: () => undefined };

const code = (input: string) => engine(input, undefined, ctx).diagnostics[0]?.code;

const value = (input: string, id: string, unit?: string) =>
  (engine(input, unit ? { unit } : undefined, ctx).data as DataSizeData).rows.find(
    (row) => row.id === id,
  )?.value;

describe('data size', () => {
  it('counts in thousands and in 1024s', () => {
    expect(value('1 TB', 'GiB')).toBe('931.322574 GiB');
    expect(value('1', 'B', 'KiB')).toBe('1,024 B');
    expect(value('4.7 GB', 'B')).toBe('4,700,000,000 B');
  });
  it('refuses what is no size', () => {
    expect(code('')).toBe('SIZE_EMPTY_INPUT');
    expect(code('abc def')).toBe('SIZE_INVALID_VALUE');
    expect(code('3 parsec')).toBe('SIZE_UNKNOWN_UNIT');
  });
});
