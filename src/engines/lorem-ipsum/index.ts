/** Placeholder text from the words of the traditional "Lorem ipsum" passage. */
import type { Engine } from '../../workspace/contracts';
import {
  createCryptoUint32Source,
  parseDocConfigInput,
  randomIntBelow,
  type Uint32Source,
} from '../random-shared';

export const LOREM_CODES = ['LOREM_INVALID_COUNT', 'LOREM_INVALID_UNIT'] as const;

/** The passage as printers use it, a shortened and altered piece of Cicero from 45 BC. */
export const PASSAGE =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.';

const WORDS = [...new Set(PASSAGE.toLowerCase().match(/[a-z]+/g))];
const OPENING = ['lorem', 'ipsum', 'dolor', 'sit', 'amet'];

/** Largest count for each unit. */
export const LOREM_MAX = { paragraphs: 100, sentences: 500, words: 10_000 } as const;
export type LoremUnit = keyof typeof LOREM_MAX;

export interface LoremOptions {
  unit: string;
  count: number;
  startWithLorem: boolean;
  html: boolean;
}

export type LoremResult =
  | { ok: true; items: string[]; words: number; characters: number }
  | { ok: false; code: (typeof LOREM_CODES)[number]; message: string };

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export function generateLorem(
  options: LoremOptions,
  next: Uint32Source = createCryptoUint32Source(),
): LoremResult {
  const { count, startWithLorem, html } = options;
  if (!Object.hasOwn(LOREM_MAX, options.unit))
    return {
      ok: false,
      code: 'LOREM_INVALID_UNIT',
      message: 'Choose paragraphs, sentences or words.',
    };
  const unit = options.unit as LoremUnit;
  const max = LOREM_MAX[unit];
  if (!Number.isInteger(count) || count < 1 || count > max)
    return {
      ok: false,
      code: 'LOREM_INVALID_COUNT',
      message: `Enter a whole number from 1 to ${max.toLocaleString('en-US')} for ${unit}.`,
    };

  const between = (low: number, high: number) => low + randomIntBelow(high - low + 1, next);
  let previous = '';
  const word = () => {
    let picked: string;
    do picked = WORDS[randomIntBelow(WORDS.length, next)] ?? 'lorem';
    while (picked === previous); // "dolor dolor" looks like a typing mistake
    previous = picked;
    return picked;
  };
  let opening = startWithLorem;
  /** `length` words, with the traditional start if it has not been used yet. */
  const run = (length: number) => {
    const start = opening ? OPENING.slice(0, length) : [];
    opening = false;
    previous = start.at(-1) ?? previous;
    return [...start, ...Array.from({ length: length - start.length }, word)];
  };
  const sentence = (length = between(6, 14)) => {
    const words = run(length);
    // One comma in longer sentences, never near an end and never inside the familiar start.
    const comma = length >= 9 ? between(5, length - 4) : 0;
    return `${capital(words.map((w, i) => (i + 1 === comma ? `${w},` : w)).join(' '))}.`;
  };

  let items: string[];
  if (unit === 'paragraphs')
    items = Array.from({ length: count }, () =>
      Array.from({ length: between(3, 6) }, () => sentence()).join(' '),
    );
  else if (unit === 'sentences') items = Array.from({ length: count }, () => sentence());
  else items = [capital(run(count).join(' '))];

  const plain = items.join(' ');
  return {
    ok: true,
    items: html ? items.map((text) => `<p>${text}</p>`) : items,
    words: plain.split(' ').length,
    characters: plain.length,
  };
}

/** The same numbers every time, so that the examples do not change with each build. */
function steadySource(): Uint32Source {
  let state = 0x2f6e2b1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return ((state ^ (state >>> 15)) * 0x10001) >>> 0;
  };
}

export const engine: Engine<unknown> = (input) => {
  const config = parseDocConfigInput(input);
  const result = generateLorem(
    {
      unit: config['unit'] ?? 'paragraphs',
      count: Number(config['count'] ?? 1),
      startWithLorem: config['start'] !== 'random',
      html: config['format'] === 'html',
    },
    steadySource(),
  );
  if (!result.ok)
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
  return { ok: true, output: result.items.join('\n\n'), data: result, diagnostics: [] };
};
