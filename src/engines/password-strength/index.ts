import type { Engine, EngineResult } from '../../workspace/contracts';

export const STRENGTH_CODES = ['STRENGTH_EMPTY_INPUT', 'STRENGTH_TOO_LONG'] as const;
type Code = (typeof STRENGTH_CODES)[number];
export const MAX_CHARS = 256;

export interface StrengthData {
  rows: { id: string; label: string; value: string }[];
  problems: string[];
  verdict: 'Very weak' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
}

/** A short list of the passwords and words that attackers try first. It is not complete. */
const COMMON = (
  'password passw0rd qwerty letmein welcome admin iloveyou monkey dragon football baseball ' +
  'sunshine princess master shadow superman batman trustno1 starwars freedom whatever qazwsx ' +
  'login secret summer winter spring autumn hello charlie michael jordan hunter ninja mustang access'
).split(' ');
const RUNS = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function hasRun(text: string): boolean {
  for (let i = 0; i + 4 <= text.length; i++) {
    const part = text.slice(i, i + 4);
    const back = [...part].reverse().join('');
    if (RUNS.some((r) => r.includes(part) || r.includes(back))) return true;
  }
  return false;
}

function time(bits: number): string {
  // Half of all guesses on average, at ten thousand million a second (a fast hash, stolen).
  const seconds = 2 ** Math.max(bits - 1, 0) / 1e10;
  if (seconds < 1) return 'under a second';
  const units = [
    ['year', 31_557_600],
    ['day', 86_400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ] as const;
  const [name, size] = units.find(([, s]) => seconds >= s) ?? units[4];
  const n = Math.floor(seconds / size);
  if (name === 'year' && n >= 1e9) return 'more than a thousand million years';
  return `${n.toLocaleString('en-US')} ${name}${n === 1 ? '' : 's'}`;
}

/** An estimate from the length and the kinds of character, lowered for patterns it can see. */
export const engine: Engine = (input): EngineResult => {
  const fail = (code: Code, message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  if (input === '') return fail('STRENGTH_EMPTY_INPUT', 'Type a password to check it.');
  const chars = Array.from(input);
  if (chars.length > MAX_CHARS)
    return fail('STRENGTH_TOO_LONG', `Use ${MAX_CHARS} characters or fewer.`);
  const kinds = [
    [/[a-z]/, 26, 'small letters'],
    [/[A-Z]/, 26, 'capital letters'],
    [/[0-9]/, 10, 'digits'],
    [/[!-/:-@[-`{-~ ]/, 33, 'signs'],
    [/[^ -~]/, 100, 'other characters'],
  ] as const;
  const used = kinds.filter(([pattern]) => pattern.test(input));
  const pool = used.reduce((sum, [, size]) => sum + size, 0);
  let bits = chars.length * Math.log2(pool);

  const problems: string[] = [];
  const lower = input.toLowerCase();
  const plain = lower
    .replace(/[@4]/g, 'a')
    .replace(/[0]/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[$5]/g, 's');
  const word = COMMON.find((w) => lower.includes(w) || plain.includes(w));
  if (word) {
    problems.push('It contains a very common password or word.');
    // The word is one guess from a short list, not one per letter.
    bits -= (word.length - 2) * Math.log2(pool);
  }
  if (new Set(chars).size <= chars.length / 3) {
    problems.push('The same characters repeat.');
    bits = Math.min(bits, new Set(chars).size * Math.log2(pool) + Math.log2(chars.length));
  }
  if (hasRun(lower)) {
    problems.push('It contains a row of the keyboard or of the alphabet.');
    bits -= 3 * Math.log2(pool);
  }
  if (/(19|20)\d\d/.test(input)) {
    problems.push('It contains what looks like a year.');
    bits -= 2 * Math.log2(10);
  }
  if (chars.length < 12) problems.push('It is shorter than 12 characters.');
  bits = Math.max(0, Math.round(bits));
  const verdict =
    bits < 28
      ? 'Very weak'
      : bits < 45
        ? 'Weak'
        : bits < 60
          ? 'Fair'
          : bits < 80
            ? 'Strong'
            : 'Very strong';
  const rows = [
    { id: 'verdict', label: 'Strength', value: verdict },
    { id: 'bits', label: 'Estimated entropy', value: `${bits} bits` },
    { id: 'time', label: 'Time to guess a stolen fast hash', value: time(bits) },
    {
      id: 'length',
      label: 'Length',
      value: `${chars.length} character${chars.length === 1 ? '' : 's'}`,
    },
    { id: 'kinds', label: 'Uses', value: used.map(([, , name]) => name).join(', ') },
  ];
  // The output never repeats the password.
  return {
    ok: true,
    output: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    data: { rows, problems, verdict } satisfies StrengthData,
    diagnostics: [],
  };
};
