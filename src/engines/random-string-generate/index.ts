import type { Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import {
  createCryptoUint32Source,
  estimatePoolEntropyBits,
  parseDocConfigInput,
  randomIntBelow,
  type Uint32Source,
} from '../random-shared';

export type CharsetPreset =
  'alphanumeric' | 'hex' | 'hex-upper' | 'base64url' | 'lowercase' | 'digits' | 'custom';

export interface RandomStringOptions {
  preset?: CharsetPreset | undefined;
  customCharset?: string | undefined;
  length?: number | undefined;
  count?: number | undefined;
}

export const RANDOM_STRING_MIN_LENGTH = 1;
export const RANDOM_STRING_MAX_LENGTH = 512;
export const RANDOM_STRING_MAX_COUNT = 1_000;

const PRESET_MAP: Record<Exclude<CharsetPreset, 'custom'>, string> = {
  alphanumeric: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  hex: '0123456789abcdef',
  'hex-upper': '0123456789ABCDEF',
  base64url: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
};

export function generateRandomStrings(
  options: RandomStringOptions = {},
  nextUint32: Uint32Source = createCryptoUint32Source(),
):
  | { ok: true; items: string[]; poolSize: number; entropyBits: number; lowEntropyWarning: boolean }
  | { ok: false; code: string; message: string } {
  const preset: CharsetPreset = options.preset ?? 'alphanumeric';
  const length = options.length ?? 32;
  const count = options.count ?? 5;

  if (
    !Number.isInteger(length) ||
    length < RANDOM_STRING_MIN_LENGTH ||
    length > RANDOM_STRING_MAX_LENGTH
  ) {
    return {
      ok: false,
      code: 'RANDOM_STRING_INVALID_LENGTH',
      message: `Length must be an integer between ${RANDOM_STRING_MIN_LENGTH} and ${RANDOM_STRING_MAX_LENGTH}.`,
    };
  }
  if (!Number.isInteger(count) || count < 1 || count > RANDOM_STRING_MAX_COUNT) {
    return {
      ok: false,
      code: 'RANDOM_STRING_INVALID_COUNT',
      message: `Count must be an integer between 1 and ${RANDOM_STRING_MAX_COUNT}.`,
    };
  }

  const rawCharset =
    preset === 'custom'
      ? (options.customCharset ?? '')
      : (PRESET_MAP[preset] ?? PRESET_MAP.alphanumeric);
  // Deduplicate code points so repeated characters in custom input cannot bias weights
  const pool = Array.from(new Set(Array.from(rawCharset)));
  if (pool.length === 0) {
    return {
      ok: false,
      code: 'EMPTY_CHARSET',
      message: 'Custom character set cannot be empty.',
    };
  }

  const items: string[] = [];
  for (let n = 0; n < count; n++) {
    let str = '';
    for (let i = 0; i < length; i++) {
      str += pool[randomIntBelow(pool.length, nextUint32)] ?? '';
    }
    items.push(str);
  }

  const entropyBits = estimatePoolEntropyBits(length, pool.length);
  return {
    ok: true,
    items,
    poolSize: pool.length,
    entropyBits,
    lowEntropyWarning: entropyBits < 128,
  };
}

export const engine: Engine<RandomStringOptions | undefined> = (
  input: string,
  options?: RandomStringOptions,
  ctx?: EngineContext,
): EngineResult => {
  const docCfg = parseDocConfigInput(input);
  const presetRaw =
    options?.preset ?? (docCfg['preset'] as CharsetPreset | undefined) ?? 'alphanumeric';
  const resolved: RandomStringOptions = {
    preset: presetRaw,
    customCharset: options?.customCharset ?? docCfg['customCharset'],
    length: options?.length ?? (docCfg['length'] ? Number(docCfg['length']) : 32),
    count: options?.count ?? (docCfg['count'] ? Number(docCfg['count']) : 5),
  };
  const result = generateRandomStrings(resolved);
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
      lowEntropyWarning: result.lowEntropyWarning,
    },
    diagnostics: [],
  };
};
