/** Checks that hold for every language, used by the tests of the json-to-* engines. */
import { expect, it } from 'vitest';
import type { Engine, EngineResult } from '../../workspace/contracts';

const run = <O>(engine: Engine<O | undefined>, input: unknown, options?: O): EngineResult =>
  engine(typeof input === 'string' ? input : JSON.stringify(input), options, {
    progress: () => undefined,
  });
export const code = <O>(engine: Engine<O | undefined>, input: unknown, options?: O): string => {
  const result = run(engine, input, options);
  if (!result.ok) throw new Error(result.diagnostics[0]?.message);
  return result.output ?? '';
};

// The whole output of each language was compiled and run against a document with nested lists,
// reserved words, long numbers and dates before these expectations were written (TESTING.md).
export const ORDER = {
  order_id: 4711,
  class: 'express',
  placed_at: '2025-11-03T14:30:00Z',
  items: [
    { sku: 'MUG-1', price: 12.5 },
    { sku: 'TEE-2', price: 20, gift: true },
  ],
};

export function sharedCases(engine: Engine<undefined>): void {
  it('maps, lists at the top and the wrong input', () => {
    const rates = code(engine, [{ rates: { '2025-01-02': 1.5 } }]);
    expect(rates).not.toContain('2025');
    expect(rates).toMatch(/The whole document is a/);
    expect(code(engine, { a: {} })).not.toMatch(/class A\b|struct A\b/);

    const mixed = run(engine, { a: [1, 'x'], b: null });
    expect(mixed.diagnostics.map((d) => d.code)).toEqual(['TYPES_MIXED', 'TYPES_ONLY_NULL']);
    expect(run(engine, [1, 2]).diagnostics[0]?.code).toBe('TYPES_NO_OBJECT');
    expect(run(engine, '{"a":1,}').diagnostics[0]?.code).toBe('JSON_TRAILING_COMMA');
  });

  it('names from the JSON cannot leave their quotes', () => {
    const text = code(engine, { 'a"\n$b`*/': 1, __proto__x: { y: 1 } });
    expect(text.split('\n').some((line) => line.startsWith('$b'))).toBe(false);
  });
}
