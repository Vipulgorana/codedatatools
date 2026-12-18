import type { Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import {
  createCryptoUint32Source,
  estimatePoolEntropyBits,
  parseDocConfigInput,
  randomIntBelow,
  shuffleInPlace,
  type Uint32Source,
} from '../random-shared';

export interface PasswordOptions {
  length?: number;
  count?: number;
  uppercase?: boolean;
  lowercase?: boolean;
  digits?: boolean;
  symbols?: boolean;
  excludeAmbiguous?: boolean;
  requireEachClass?: boolean;
}

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_MAX_COUNT = 1_000;

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}|;:,.<>?';
const AMBIGUOUS = new Set(['0', 'O', 'o', '1', 'l', 'I', '|']);

function filterAmbiguous(chars: string, exclude: boolean): string[] {
  const arr = Array.from(chars);
  return exclude ? arr.filter((c) => !AMBIGUOUS.has(c)) : arr;
}

export function generatePasswords(
  options: PasswordOptions = {},
  nextUint32: Uint32Source = createCryptoUint32Source(),
):
  | { ok: true; items: string[]; poolSize: number; entropyBits: number }
  | { ok: false; code: string; message: string } {
  const length = options.length ?? 16;
  const count = options.count ?? 5;
  const useUpper = options.uppercase !== false;
  const useLower = options.lowercase !== false;
  const useDigits = options.digits !== false;
  const useSymbols = options.symbols !== false;
  const excludeAmbiguous = options.excludeAmbiguous === true;
  const requireEach = options.requireEachClass !== false;

  if (!Number.isInteger(length) || length < PASSWORD_MIN_LENGTH || length > PASSWORD_MAX_LENGTH) {
    return {
      ok: false,
      code: 'PASSWORD_INVALID_LENGTH',
      message: `Length must be an integer between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH}.`,
    };
  }
  if (!Number.isInteger(count) || count < 1 || count > PASSWORD_MAX_COUNT) {
    return {
      ok: false,
      code: 'PASSWORD_INVALID_COUNT',
      message: `Count must be an integer between 1 and ${PASSWORD_MAX_COUNT}.`,
    };
  }

  const activeClasses: string[][] = [];
  if (useUpper) activeClasses.push(filterAmbiguous(UPPER, excludeAmbiguous));
  if (useLower) activeClasses.push(filterAmbiguous(LOWER, excludeAmbiguous));
  if (useDigits) activeClasses.push(filterAmbiguous(DIGITS, excludeAmbiguous));
  if (useSymbols) activeClasses.push(filterAmbiguous(SYMBOLS, excludeAmbiguous));

  const pool = activeClasses.flat();
  if (pool.length === 0) {
    return {
      ok: false,
      code: 'EMPTY_CHARSET',
      message: 'Enable at least one character class (uppercase, lowercase, digits, or symbols).',
    };
  }

  const items: string[] = [];
  for (let n = 0; n < count; n++) {
    const chars: string[] = [];
    if (requireEach) {
      for (const cls of activeClasses) {
        if (cls.length > 0 && chars.length < length) {
          const picked = cls[randomIntBelow(cls.length, nextUint32)];
          if (picked !== undefined) chars.push(picked);
        }
      }
    }
    while (chars.length < length) {
      const picked = pool[randomIntBelow(pool.length, nextUint32)];
      if (picked !== undefined) chars.push(picked);
    }
    shuffleInPlace(chars, nextUint32);
    items.push(chars.join(''));
  }

  return {
    ok: true,
    items,
    poolSize: pool.length,
    entropyBits: estimatePoolEntropyBits(length, pool.length),
  };
}

export const engine: Engine<PasswordOptions | undefined> = (
  input: string,
  options?: PasswordOptions,
  ctx?: EngineContext,
): EngineResult => {
  const docCfg = parseDocConfigInput(input);
  const resolved: PasswordOptions = {
    length: options?.length ?? (docCfg['length'] ? Number(docCfg['length']) : 16),
    count: options?.count ?? (docCfg['count'] ? Number(docCfg['count']) : 5),
    uppercase: options?.uppercase ?? docCfg['uppercase'] !== 'false',
    lowercase: options?.lowercase ?? docCfg['lowercase'] !== 'false',
    digits: options?.digits ?? docCfg['digits'] !== 'false',
    symbols: options?.symbols ?? docCfg['symbols'] !== 'false',
    excludeAmbiguous: options?.excludeAmbiguous ?? docCfg['excludeAmbiguous'] === 'true',
    requireEachClass: options?.requireEachClass ?? docCfg['requireEachClass'] !== 'false',
  };
  const result = generatePasswords(resolved);
  ctx?.progress(1, 1);
  if (!result.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: result.code,
          message: result.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  return {
    ok: true,
    output: result.items.join('\n'),
    data: {
      items: result.items,
      poolSize: result.poolSize,
      entropyBits: result.entropyBits,
    },
    diagnostics: [],
  };
};
