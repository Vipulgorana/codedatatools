import type { Engine, EngineResult } from '../../workspace/contracts';

export const CAESAR_CODES = [
  'CAESAR_EMPTY_INPUT',
  'CAESAR_INVALID_SHIFT',
  'CAESAR_TOO_LONG',
] as const;
type Code = (typeof CAESAR_CODES)[number];
export const MAX_CHARS = 10_000;

export interface CaesarData {
  text: string;
  /** Every shift from 1 to 25, for a text whose shift is unknown. */
  all: { shift: number; text: string }[];
}

/** Moves the letters A to Z; everything else stays. */
export function shiftText(text: string, shift: number): string {
  const by = ((shift % 26) + 26) % 26;
  return text.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(base + ((c.charCodeAt(0) - base + by) % 26));
  });
}

/** The default shift of 13 is ROT13, which undoes itself. */
export const engine: Engine<{ shift?: number; decode?: boolean } | undefined> = (
  input,
  options,
): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  if (input.trim() === '') return fail('CAESAR_EMPTY_INPUT', 'Type some text.');
  if (input.length > MAX_CHARS)
    return fail('CAESAR_TOO_LONG', `Use ${MAX_CHARS.toLocaleString('en-US')} characters or fewer.`);
  const shift = options?.shift ?? 13;
  if (!Number.isInteger(shift) || shift < 0 || shift > 25)
    return fail('CAESAR_INVALID_SHIFT', 'The shift is a whole number from 0 to 25.');
  const text = shiftText(input, options?.decode ? -shift : shift);
  const all = Array.from({ length: 25 }, (_, i) => ({
    shift: i + 1,
    text: shiftText(input.slice(0, 200), -(i + 1)),
  }));
  return { ok: true, output: text, data: { text, all } satisfies CaesarData, diagnostics: [] };
};
