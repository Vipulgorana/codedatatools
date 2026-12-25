import type { Engine, EngineResult } from '../../workspace/contracts';
import { createCryptoUint32Source, randomIntBelow } from '../random-shared';

export const RANDOM_CODES = [
  'RANDOM_EMPTY_INPUT',
  'RANDOM_INVALID_RANGE',
  'RANDOM_INVALID_COUNT',
] as const;
type Code = (typeof RANDOM_CODES)[number];

export interface RandomNumberData {
  numbers: number[];
}

/** Both ends are within this, so a range always fits into 2^32 values. */
export const MAX_BOUND = 2_000_000_000;

/** Input: `1 to 100`, optionally followed by `count 5` and `unique`. */
export const engine: Engine<{ count?: number; unique?: boolean } | undefined> = (
  input,
  options,
): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const text = input.trim();
  if (text === '') return fail('RANDOM_EMPTY_INPUT', 'Enter a range, such as 1 to 100.');
  const match = /^(-?\d+)\s+to\s+(-?\d+)(?:\s+count\s+(\d+))?(\s+unique)?$/i.exec(text);
  const low = Number(match?.[1]);
  const high = Number(match?.[2]);
  if (!match || !(low <= high) || Math.abs(low) > MAX_BOUND || Math.abs(high) > MAX_BOUND)
    return fail(
      'RANDOM_INVALID_RANGE',
      'Use whole numbers from -2,000,000,000 to 2,000,000,000, with the smaller one first.',
    );
  const amount = match[3] ? Number(match[3]) : (options?.count ?? 1);
  const unique = Boolean(match[4]) || Boolean(options?.unique);
  const size = high - low + 1;
  if (!Number.isInteger(amount) || amount < 1 || amount > 1000)
    return fail('RANDOM_INVALID_COUNT', 'Ask for 1 to 1,000 numbers.');
  if (unique && amount > size)
    return fail(
      'RANDOM_INVALID_COUNT',
      `The range holds only ${size.toLocaleString('en-US')} different numbers.`,
    );
  const next = createCryptoUint32Source();
  const numbers: number[] = [];
  if (unique) {
    // Fisher-Yates over a range that is only written down where it was touched.
    const moved = new Map<number, number>();
    for (let i = 0; i < amount; i++) {
      const j = i + randomIntBelow(size - i, next);
      numbers.push(low + (moved.get(j) ?? j));
      moved.set(j, moved.get(i) ?? i);
    }
  } else {
    for (let i = 0; i < amount; i++) numbers.push(low + randomIntBelow(size, next));
  }
  return {
    ok: true,
    output: numbers.join('\n'),
    data: { numbers } satisfies RandomNumberData,
    diagnostics: [],
  };
};
