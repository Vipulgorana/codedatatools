import { describe, expect, it } from 'vitest';
import { cell, engine, type JsonlData } from './index';

const ctx = { progress: () => undefined };

describe('jsonl viewer', () => {
  it('keeps good lines and names the broken one', () => {
    const data = engine('{"a":1}\n\n{"a":\n{"b":"x"}', undefined, ctx).data as JsonlData;
    expect(data.columns).toEqual(['a', 'b']);
    expect(data.invalid).toBe(1);
    expect(data.records.map((r) => r.line)).toEqual([1, 3, 4]);
    expect(cell(data.records[2]?.value, 'b')).toBe('x');
    expect(cell(data.records[2]?.value, 'toString')).toBe('');
  });
  it('needs a line', () => {
    expect(engine(' \n', undefined, ctx).diagnostics[0]?.code).toBe('JSONL_EMPTY');
  });
});
