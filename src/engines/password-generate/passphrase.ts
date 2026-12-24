import { createCryptoUint32Source, randomIntBelow, type Uint32Source } from '../random-shared';
import { PASSPHRASE_WORDS } from './words';

export interface PassphraseOptions {
  words?: number;
  count?: number;
  separator?: string;
  capitalize?: boolean;
  /** Puts a digit after one of the words, for sites that ask for one. */
  addNumber?: boolean;
}

export const PASSPHRASE_MIN_WORDS = 3;
export const PASSPHRASE_MAX_WORDS = 12;
export const PASSPHRASE_MAX_COUNT = 1_000;

export function generatePassphrases(
  options: PassphraseOptions = {},
  nextUint32: Uint32Source = createCryptoUint32Source(),
):
  | { ok: true; items: string[]; poolSize: number; entropyBits: number }
  | { ok: false; code: string; message: string } {
  const words = options.words ?? 6;
  const count = options.count ?? 5;
  if (!Number.isInteger(words) || words < PASSPHRASE_MIN_WORDS || words > PASSPHRASE_MAX_WORDS)
    return {
      ok: false,
      code: 'PASSPHRASE_INVALID_WORDS',
      message: `Words must be an integer between ${PASSPHRASE_MIN_WORDS} and ${PASSPHRASE_MAX_WORDS}.`,
    };
  if (!Number.isInteger(count) || count < 1 || count > PASSPHRASE_MAX_COUNT)
    return {
      ok: false,
      code: 'PASSWORD_INVALID_COUNT',
      message: `Count must be an integer between 1 and ${PASSPHRASE_MAX_COUNT}.`,
    };

  const items = Array.from({ length: count }, () => {
    const picked = Array.from({ length: words }, () => {
      const word = PASSPHRASE_WORDS[randomIntBelow(PASSPHRASE_WORDS.length, nextUint32)] ?? '';
      return options.capitalize ? word.charAt(0).toUpperCase() + word.slice(1) : word;
    });
    if (options.addNumber) {
      const at = randomIntBelow(words, nextUint32);
      picked[at] = `${picked[at] ?? ''}${randomIntBelow(10, nextUint32)}`;
    }
    return picked.join(options.separator ?? '-');
  });
  return {
    ok: true,
    items,
    poolSize: PASSPHRASE_WORDS.length,
    // Each word is an independent pick. The digit adds its value and its place.
    entropyBits:
      words * Math.log2(PASSPHRASE_WORDS.length) + (options.addNumber ? Math.log2(10 * words) : 0),
  };
}
