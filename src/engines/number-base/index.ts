/**
 * Positional number conversion between bases 2 and 36. Every value is an exact BigInt fraction, so
 * no digit passes through a floating-point number.
 */
import type { Engine, EngineResult } from '../../workspace/contracts';
import { parseDocConfigInput } from '../random-shared';

export const MIN_BASE = 2;
export const MAX_BASE = 36;
export const MAX_INPUT_CHARS = 4096;
/** Digits after the point that are shown when a fraction never ends in the target base. */
export const REPEATING_DIGITS = 64;
export const BIT_WIDTHS = [8, 16, 32, 64, 128] as const;

export const NUMBER_BASE_CODES = [
  'BASE_EMPTY_INPUT',
  'BASE_INVALID_DIGIT',
  'BASE_INVALID_NUMBER',
  'BASE_UNSUPPORTED',
  'INPUT_TOO_LARGE',
] as const;

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PREFIXES: Record<string, number> = { '0x': 16, '0o': 8, '0b': 2 };
const NAMED: Record<number, string> = { 2: 'Binary', 8: 'Octal', 10: 'Decimal', 16: 'Hexadecimal' };

export interface NumberBaseOptions {
  /** 'auto' or a base from 2 to 36. */
  from?: string;
  /** One more base to show besides 2, 8, 10 and 16. */
  to?: string;
  /** '0' or one of BIT_WIDTHS. */
  bits?: string;
  group?: boolean;
}

export interface NumberBaseRow {
  id: string;
  label: string;
  value: string;
}

export interface NumberBaseData {
  inputBase: number;
  rows: NumberBaseRow[];
  notes: string[];
}

interface Rational {
  negative: boolean;
  numerator: bigint;
  denominator: bigint;
}

export function baseName(base: number): string {
  return NAMED[base] ?? `Base ${base}`;
}

function failure(
  code: (typeof NUMBER_BASE_CODES)[number],
  message: string,
  raw = '',
  offset = 0,
): EngineResult {
  const column = Array.from(raw.slice(0, offset)).length + 1;
  return {
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column, offset }],
  };
}

const digitValue = (char: string) => (char.length === 1 ? DIGITS.indexOf(char.toUpperCase()) : -1);

/** Digits per chunk whose value stays below 2^53 in every base. */
const CHUNK = 10;

function parseDigits(digits: string, base: number): bigint {
  let value = 0n;
  for (let i = 0; i < digits.length; i += CHUNK) {
    const chunk = digits.slice(i, i + CHUNK);
    value = value * BigInt(base) ** BigInt(chunk.length) + BigInt(Number.parseInt(chunk, base));
  }
  return value;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Digits of `numerator / denominator` (below 1) after the point, and whether they are all of them. */
function fractionDigits(
  numerator: bigint,
  denominator: bigint,
  base: number,
): { digits: string; exact: boolean } {
  if (numerator === 0n) return { digits: '', exact: true };
  // The fraction ends in this base only if the base contains every prime of the denominator.
  let rest = denominator;
  let length = 0;
  for (;;) {
    const common = gcd(base, Number(rest % BigInt(base)));
    if (common === 1 || rest === 1n) break;
    rest /= BigInt(common);
    length++;
  }
  const exact = rest === 1n;
  if (!exact) length = REPEATING_DIGITS;
  const scaled = (numerator * BigInt(base) ** BigInt(length)) / denominator;
  return { digits: scaled.toString(base).toUpperCase().padStart(length, '0'), exact };
}

function groupDigits(digits: string, size: number, fromLeft: boolean): string {
  const first = fromLeft ? size : digits.length % size || size;
  const parts = [digits.slice(0, first)];
  for (let i = first; i < digits.length; i += size) parts.push(digits.slice(i, i + size));
  return parts.join(' ');
}

const groupSize = (base: number) => (base === 2 || base === 16 ? 4 : 3);

function formatValue(
  value: Rational,
  base: number,
  group: boolean,
): { text: string; exact: boolean } {
  const whole = (value.numerator / value.denominator).toString(base).toUpperCase();
  const { digits, exact } = fractionDigits(
    value.numerator % value.denominator,
    value.denominator,
    base,
  );
  const size = groupSize(base);
  const text =
    (value.negative ? '-' : '') +
    (group ? groupDigits(whole, size, false) : whole) +
    (digits && `.${group ? groupDigits(digits, size, true) : digits}`) +
    (exact ? '' : '…');
  return { text, exact };
}

/** Divides out the primes of `base` that numerator and denominator (a power of `base`) share. */
function reduce(numerator: bigint, denominator: bigint, base: number): [bigint, bigint] {
  for (let prime = 2, left = base; left > 1; prime++) {
    if (left % prime) continue;
    while (left % prime === 0) left /= prime;
    const p = BigInt(prime);
    while (numerator % p === 0n && denominator % p === 0n) {
      numerator /= p;
      denominator /= p;
    }
  }
  return [numerator, denominator];
}

function parseBase(text: string | undefined): number | null {
  const base = Number(text);
  return Number.isInteger(base) && base >= MIN_BASE && base <= MAX_BASE ? base : null;
}

interface Parsed {
  value: Rational;
  base: number;
  notes: string[];
}

function parseNumber(raw: string, from: string): Parsed | EngineResult {
  const invalid = (message: string, offset: number) =>
    failure('BASE_INVALID_NUMBER', message, raw, offset);

  let pos = raw.length - raw.trimStart().length;
  const end = raw.trimEnd().length;
  let negative = false;
  if (/[-+\u2212]/.test(raw.charAt(pos))) {
    negative = raw.charAt(pos) !== '+';
    pos++;
    while (pos < end && /\s/.test(raw.charAt(pos))) pos++;
  }

  const body = raw.slice(pos, end);
  const prefixBase = PREFIXES[body.slice(0, 2).toLowerCase()];
  const notes: string[] = [];
  let base: number;
  if (from !== 'auto') {
    const chosen = parseBase(from);
    if (chosen === null)
      return failure('BASE_UNSUPPORTED', `Choose a base from ${MIN_BASE} to ${MAX_BASE}.`);
    base = chosen;
  } else if (prefixBase) {
    base = prefixBase;
  } else if (/[a-f]/i.test(body) && /^[\da-f\s_.]+$/i.test(body)) {
    base = 16;
  } else {
    base = 10;
    if (/^[01\s_]{2,}$/.test(body))
      notes.push('For a binary number, set Input base to Binary or start it with 0b.');
    else if (/^0[0-7]+$/.test(body))
      notes.push('For an octal number, set Input base to Octal or start it with 0o.');
  }
  // Only the prefix of the chosen base: in hex, 0b1 is the number B1.
  if (prefixBase === base) pos += 2;

  // Commas count as separators only where they group thousands, so 1,5 is never read as 15.
  const commas = base === 10 && /^\d{1,3}(,\d{3})+(\.\d*)?$/.test(raw.slice(pos, end));
  let digits = '';
  let point = -1;
  for (; pos < end; pos++) {
    const char = String.fromCodePoint(raw.codePointAt(pos) ?? 0);
    if (/[\s_]/.test(char) || (char === ',' && commas)) continue;
    if (char === '.') {
      if (point >= 0) return invalid('A number can have only one point.', pos);
      point = digits.length;
      continue;
    }
    if (char === ',')
      return invalid(
        'This comma does not separate thousands. Use a point for decimals, and enter one number at a time.',
        pos,
      );
    if (/[-+\u2212]/.test(char)) return invalid('A sign can only stand before the number.', pos);
    const value = digitValue(char);
    if (value < 0 || value >= base) {
      const column = Array.from(raw.slice(0, pos)).length + 1;
      const last = DIGITS.charAt(base - 1);
      const allowed = base <= 10 ? `0 to ${last}` : `0 to 9 and A${base > 11 ? ` to ${last}` : ''}`;
      return failure(
        'BASE_INVALID_DIGIT',
        `"${char}" at position ${column} is not a digit in base ${base}, which uses ${allowed}.`,
        raw,
        pos,
      );
    }
    digits += char;
  }
  if (!digits) return invalid('There are no digits to convert.', 0);

  const places = point < 0 ? 0 : digits.length - point;
  const [numerator, denominator] = reduce(
    parseDigits(digits, base),
    BigInt(base) ** BigInt(places),
    base,
  );
  return { value: { negative: negative && numerator > 0n, numerator, denominator }, base, notes };
}

function fixedWidthRows(value: Rational, bits: number, group: boolean, notes: string[]) {
  if (value.denominator !== 1n) {
    notes.push('A fixed width holds whole numbers only, so it is not shown for this fraction.');
    return [];
  }
  const n = value.negative ? -value.numerator : value.numerator;
  const min = -(1n << BigInt(bits - 1));
  const max = (1n << BigInt(bits)) - 1n;
  if (n < min || n > max) {
    notes.push(`This number does not fit in ${bits} bits, which hold ${min} to ${max}.`);
    return [];
  }
  const stored = BigInt.asUintN(bits, n);
  const padded = (base: number, length: number) => {
    const text = stored.toString(base).toUpperCase().padStart(length, '0');
    return group ? groupDigits(text, groupSize(base), false) : text;
  };
  const decimal = (whole: bigint) =>
    formatValue(
      { negative: whole < 0n, numerator: whole < 0n ? -whole : whole, denominator: 1n },
      10,
      group,
    ).text;
  return [
    { id: 'bitsBinary', label: `${bits}-bit binary`, value: padded(2, bits) },
    { id: 'bitsHex', label: `${bits}-bit hex`, value: padded(16, bits / 4) },
    { id: 'bitsSigned', label: `${bits}-bit signed`, value: decimal(BigInt.asIntN(bits, stored)) },
    { id: 'bitsUnsigned', label: `${bits}-bit unsigned`, value: decimal(stored) },
  ];
}

export function convertNumber(raw: string, options: NumberBaseOptions = {}): EngineResult {
  if (!raw.trim()) return failure('BASE_EMPTY_INPUT', 'Enter a number to convert.');
  if (raw.length > MAX_INPUT_CHARS)
    return failure(
      'INPUT_TOO_LARGE',
      `The number is longer than ${MAX_INPUT_CHARS.toLocaleString('en-US')} characters.`,
    );
  const extra = parseBase(options.to ?? '36');
  if (extra === null)
    return failure('BASE_UNSUPPORTED', `Choose a base from ${MIN_BASE} to ${MAX_BASE}.`);
  const parsed = parseNumber(raw, options.from ?? 'auto');
  if ('ok' in parsed) return parsed;

  const group = options.group ?? false;
  const notes = [`Read as ${baseName(parsed.base).toLowerCase()}.`, ...parsed.notes];
  const cut: string[] = [];
  const rows: NumberBaseRow[] = [...new Set([10, 2, 8, 16, extra])].map((base) => {
    const { text, exact } = formatValue(parsed.value, base, group);
    if (!exact) cut.push(baseName(base).toLowerCase());
    return { id: `base${base}`, label: baseName(base), value: text };
  });
  if (cut.length)
    notes.push(
      `The fraction never ends in ${cut.join(', ')}, so it is cut after ${REPEATING_DIGITS} digits and marked with ….`,
    );
  const bits = Number(options.bits ?? 0);
  if ((BIT_WIDTHS as readonly number[]).includes(bits))
    rows.push(...fixedWidthRows(parsed.value, bits, group, notes));

  const data: NumberBaseData = { inputBase: parsed.base, rows, notes };
  return {
    ok: true,
    output: rows.map((row) => `${row.label}: ${row.value}`).join('\n'),
    data,
    diagnostics: [],
  };
}

export const engine: Engine<NumberBaseOptions | undefined> = (input, options) => {
  if (!options && input.startsWith('value=')) {
    const { value = '', from, to, bits, group } = parseDocConfigInput(input);
    return convertNumber(value, {
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(bits ? { bits } : {}),
      group: group === 'true',
    });
  }
  return convertNumber(input, options);
};
