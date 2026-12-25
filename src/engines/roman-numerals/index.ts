import type { Engine, EngineResult } from '../../workspace/contracts';

export const ROMAN_CODES = [
  'ROMAN_EMPTY_INPUT',
  'ROMAN_OUT_OF_RANGE',
  'ROMAN_NOT_A_NUMBER',
  'ROMAN_NOT_STANDARD',
] as const;
type Code = (typeof ROMAN_CODES)[number];

const SYMBOLS: readonly (readonly [string, number])[] = [
  ['M', 1000],
  ['CM', 900],
  ['D', 500],
  ['CD', 400],
  ['C', 100],
  ['XC', 90],
  ['L', 50],
  ['XL', 40],
  ['X', 10],
  ['IX', 9],
  ['V', 5],
  ['IV', 4],
  ['I', 1],
];
const VALUES: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

export interface RomanData {
  number: number;
  roman: string;
  /** What each part stands for: "CM = 900". */
  parts: { roman: string; value: number }[];
}
export type RomanResult =
  { ok: true; data: RomanData; note?: string } | { ok: false; code: Code; message: string };

function split(n: number): RomanData['parts'] {
  const parts: RomanData['parts'] = [];
  let rest = n;
  for (const [roman, value] of SYMBOLS) {
    const times = Math.floor(rest / value);
    if (times > 0) parts.push({ roman: roman.repeat(times), value: value * times });
    rest %= value;
  }
  return parts;
}
export const toRoman = (n: number) =>
  split(n)
    .map((p) => p.roman)
    .join('');

export function convertRoman(input: string): RomanResult {
  // Unicode has its own signs such as Ⅳ, which are one character each.
  const text = input.normalize('NFKC').trim().toUpperCase();
  if (text === '')
    return { ok: false, code: 'ROMAN_EMPTY_INPUT', message: 'Enter a number or a Roman numeral.' };
  const digits = text.replace(/[\s,.']/g, '');
  if (/^-?\d+$/.test(digits)) {
    const number = Number(digits);
    if (number < 1 || number > 3999)
      return {
        ok: false,
        code: 'ROMAN_OUT_OF_RANGE',
        message:
          number === 0
            ? 'The Romans had no sign for zero.'
            : 'Roman numerals go from 1 to 3,999. Larger numbers need a line above the letters.',
      };
    return { ok: true, data: { number, roman: toRoman(number), parts: split(number) } };
  }
  const letters = text.replace(/\s+/g, '');
  if (!/^[IVXLCDM]+$/.test(letters))
    return {
      ok: false,
      code: 'ROMAN_NOT_A_NUMBER',
      message: 'Only the letters I, V, X, L, C, D and M are used in Roman numerals.',
    };
  let number = 0;
  for (let i = 0; i < letters.length; i++) {
    const value = VALUES[letters.charAt(i)] ?? 0;
    number += value < (VALUES[letters.charAt(i + 1)] ?? 0) ? -value : value;
  }
  if (number < 1 || number > 3999)
    return {
      ok: false,
      code: 'ROMAN_OUT_OF_RANGE',
      message: 'Roman numerals go from 1 to 3,999.',
    };
  const roman = toRoman(number);
  return {
    ok: true,
    data: { number, roman, parts: split(number) },
    ...(roman !== letters && {
      note: `${letters.slice(0, 30)} is not the usual way to write ${number.toLocaleString('en')}. The standard form is ${roman}.`,
    }),
  };
}

export const engine: Engine<unknown> = (input): EngineResult => {
  const result = convertRoman(input);
  const at = { line: 1, column: 1, offset: 0 };
  if (!result.ok)
    return {
      ok: false,
      diagnostics: [{ severity: 'error', code: result.code, message: result.message, ...at }],
    };
  const { number, roman, parts } = result.data;
  return {
    ok: true,
    output: `${number} = ${roman}\n${parts.map((p) => `${p.roman} = ${p.value}`).join('\n')}`,
    data: result.data,
    diagnostics: result.note
      ? [{ severity: 'warning', code: 'ROMAN_NOT_STANDARD', message: result.note, ...at }]
      : [],
  };
};
