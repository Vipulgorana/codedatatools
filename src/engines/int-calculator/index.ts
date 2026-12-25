import type { Engine, EngineResult } from '../../workspace/contracts';

export const CALC_CODES = [
  'CALC_EMPTY_INPUT',
  'CALC_SYNTAX',
  'CALC_DIVIDE_BY_ZERO',
  'CALC_TOO_LARGE',
] as const;
type Code = (typeof CALC_CODES)[number];

export interface CalcData {
  rows: { id: string; label: string; value: string }[];
}

class CalcError extends Error {
  constructor(
    readonly code: Code,
    message: string,
    readonly at: number,
  ) {
    super(message);
  }
}

const LIMIT = 1n << 1024n;
const PREFIX: Record<number, string> = { 2: '0b', 8: '0o', 10: '', 16: '0x' };
/** Lowest precedence first, as in C. */
const LEVELS = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];

function evaluate(text: string, base: number): bigint {
  const tokens: { text: string; at: number }[] = [];
  const pattern = /\s*(<<|>>|[()+\-*/%&|^~]|[0-9a-z_]+)/giy;
  let end = 0;
  for (let m = pattern.exec(text); m; m = pattern.exec(text)) {
    const found = m[1] ?? '';
    tokens.push({ text: found, at: m.index + m[0].length - found.length });
    end = pattern.lastIndex;
  }
  if (text.slice(end).trim() !== '')
    throw new CalcError('CALC_SYNTAX', 'This character does not belong in a calculation.', end);
  let next = 0;
  const check = (v: bigint, at: number) => {
    if (v >= LIMIT || v <= -LIMIT)
      throw new CalcError('CALC_TOO_LARGE', 'The number is larger than 1,024 bits.', at);
    return v;
  };

  function value(depth: number): bigint {
    const token = tokens[next++];
    if (!token || depth > 100)
      throw new CalcError('CALC_SYNTAX', 'A number is missing.', token?.at ?? text.length);
    if (token.text === '-') return -value(depth + 1);
    if (token.text === '~') return ~value(depth + 1);
    if (token.text === '(') {
      const inner = level(0, depth + 1);
      if (tokens[next++]?.text !== ')')
        throw new CalcError('CALC_SYNTAX', 'A closing parenthesis is missing.', token.at);
      return inner;
    }
    const written = token.text.replaceAll('_', '').toLowerCase();
    // In base 16, 0b1 is the hex number B1, so only 0x is read as a prefix there.
    const prefixed = base === 16 ? /^0(x)/.exec(written) : /^0([xbo])/.exec(written);
    const radix = prefixed ? { x: 16, b: 2, o: 8 }[prefixed[1] as 'x' | 'b' | 'o'] : base;
    const digits = prefixed ? written.slice(2) : written;
    const allowed = '0123456789abcdef'.slice(0, radix);
    if (digits === '' || [...digits].some((d) => !allowed.includes(d)))
      throw new CalcError(
        'CALC_SYNTAX',
        `${token.text.slice(0, 30)} is not a number in base ${radix}.`,
        token.at,
      );
    if (digits.length > 1024)
      throw new CalcError('CALC_TOO_LARGE', 'The number is larger than 1,024 bits.', token.at);
    let n = 0n;
    for (const d of digits) n = n * BigInt(radix) + BigInt(allowed.indexOf(d));
    return check(n, token.at);
  }

  function level(index: number, depth: number): bigint {
    const operators = LEVELS[index];
    if (!operators) return value(depth);
    let left = level(index + 1, depth);
    while (operators.includes(tokens[next]?.text ?? '')) {
      const { text: op, at } = tokens[next++] ?? { text: '', at: 0 };
      const right = level(index + 1, depth);
      if ((op === '/' || op === '%') && right === 0n)
        throw new CalcError('CALC_DIVIDE_BY_ZERO', 'A number cannot be divided by zero.', at);
      if ((op === '<<' || op === '>>') && (right < 0n || right > 1024n))
        throw new CalcError('CALC_TOO_LARGE', 'Shift by 0 to 1,024 bits.', at);
      if (op === '|') left |= right;
      else if (op === '^') left ^= right;
      else if (op === '&') left &= right;
      else if (op === '<<') left <<= right;
      else if (op === '>>') left >>= right;
      else if (op === '+') left += right;
      else if (op === '-') left -= right;
      else if (op === '*') left *= right;
      else if (op === '/') left /= right;
      else left %= right;
      check(left, at);
    }
    return left;
  }

  const result = level(0, 0);
  const extra = tokens[next];
  if (extra) throw new CalcError('CALC_SYNTAX', 'An operator is missing here.', extra.at);
  return result;
}

const write = (n: bigint, radix: number) =>
  `${n < 0n ? '-' : ''}${PREFIX[radix]}${(n < 0n ? -n : n).toString(radix).toUpperCase()}`;

/** Input: a calculation such as `0xFF + 0b101`. `base` is for numbers without a prefix. */
export const engine: Engine<{ base?: number } | undefined> = (input, options): EngineResult => {
  const fail = (code: Code, message: string, offset = 0): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: offset + 1, offset }],
  });
  if (input.trim() === '')
    return fail('CALC_EMPTY_INPUT', 'Enter a calculation, such as 0xFF + 1.');
  if (input.length > 4096) return fail('CALC_TOO_LARGE', 'The calculation is too long.');
  let result: bigint;
  try {
    result = evaluate(input, options?.base ?? 10);
  } catch (error) {
    if (error instanceof CalcError) return fail(error.code, error.message, error.at);
    throw error;
  }
  const rows = [
    { id: 'hex', label: 'Hexadecimal', value: write(result, 16) },
    { id: 'decimal', label: 'Decimal', value: write(result, 10) },
    { id: 'octal', label: 'Octal', value: write(result, 8) },
    { id: 'binary', label: 'Binary', value: write(result, 2) },
  ];
  return {
    ok: true,
    output: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    data: { rows } satisfies CalcData,
    diagnostics: [],
  };
};
