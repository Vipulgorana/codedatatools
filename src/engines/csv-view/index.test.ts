import { describe, expect, it } from 'vitest';
import { compareCells, engine, type CsvViewData } from './index';

const ctx = { progress: () => undefined };

describe('csv view', () => {
  it('keeps cells as written', () => {
    const { rows, columns } = engine('id;note\n007;"a;b"\n', undefined, ctx).data as CsvViewData;
    expect(rows).toEqual([
      ['id', 'note'],
      ['007', 'a;b'],
    ]);
    expect(columns).toBe(2);
  });
  it('sorts numbers by value, then text, then empty cells', () => {
    expect(['10', '', 'b', '9', 'a'].sort(compareCells)).toEqual(['9', '10', 'a', 'b', '']);
  });
});
