import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { textLocation } from '../json-shared/location';

/** International Morse code, ITU-R M.1677-1, with common additions for punctuation and accents. */
const TABLE =
  'A .- B -... C -.-. D -.. E . F ..-. G --. H .... I .. J .--- K -.- L .-.. M -- N -. O --- P .--. Q --.- R .-. ' +
  'S ... T - U ..- V ...- W .-- X -..- Y -.-- Z --.. ' +
  '0 ----- 1 .---- 2 ..--- 3 ...-- 4 ....- 5 ..... 6 -.... 7 --... 8 ---.. 9 ----. ' +
  ". .-.-.- , --..-- ? ..--.. ' .----. ! -.-.-- / -..-. ( -.--. ) -.--.- & .-... : ---... ; -.-.-. = -...- " +
  '+ .-.-. - -....- _ ..--.- " .-..-. $ ...-..- @ .--.-. ' +
  'Ä .-.- Á .--.- Ç -.-.. É ..-.. È .-..- Ñ --.-- Ö ---. Ü ..--';

export const MORSE: ReadonlyMap<string, string> = (() => {
  const parts = TABLE.split(' ');
  return new Map(
    Array.from({ length: parts.length / 2 }, (_, i) => [
      parts[2 * i] ?? '',
      parts[2 * i + 1] ?? '',
    ]),
  );
})();
const LETTERS = new Map([...MORSE].map(([letter, code]) => [code, letter]));

export type MorseDirection = 'auto' | 'encode' | 'decode';
export interface MorseOptions {
  direction?: MorseDirection;
}
export interface MorseData {
  /** The code in dots and dashes, for playing it. */
  morse: string;
  direction: 'encode' | 'decode';
  /** The translation. */
  text: string;
}
export const MORSE_CODES = [
  'MORSE_EMPTY_INPUT',
  'MORSE_UNKNOWN_CHARACTER',
  'MORSE_UNKNOWN_CODE',
  'INPUT_TOO_LARGE',
] as const;
const MAX_CHARS = 100_000;

/** The signs that people type for a dot, a dash and the space between words. */
const normalize = (text: string) =>
  text
    .replace(/[·•∙⋅]/g, '.')
    .replace(/[−–—_]/g, '-')
    .replace(/\s*[/|]\s*/g, ' / ');
export const looksLikeMorse = (text: string) =>
  /[.-]/.test(normalize(text)) && /^[.\-/\s]+$/.test(normalize(text));

export const engine: Engine<MorseOptions | undefined> = (input, options): EngineResult => {
  const at = (
    severity: Diagnostic['severity'],
    code: (typeof MORSE_CODES)[number],
    message: string,
    offset = 0,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, offset) });
  if (input.trim() === '')
    return {
      ok: false,
      diagnostics: [at('error', 'MORSE_EMPTY_INPUT', 'Enter text or Morse code.')],
    };
  if (input.length > MAX_CHARS)
    return {
      ok: false,
      diagnostics: [at('error', 'INPUT_TOO_LARGE', 'The text has more than 100,000 characters.')],
    };
  const wanted = options?.direction ?? 'auto';
  const direction = wanted === 'auto' ? (looksLikeMorse(input) ? 'decode' : 'encode') : wanted;
  const problems = new Map<string, number>();
  const diagnostics: Diagnostic[] = [];

  if (direction === 'decode') {
    let offset = 0;
    const lines = input.split('\n').map((line) => {
      const words = normalize(line)
        .trim()
        .split(/ \/ | {3,}|\t+|^\/ | \/$/)
        .filter((word) => word.trim() !== '');
      const text = words
        .map((word) =>
          word
            .trim()
            .split(/ +/)
            .map((code) => {
              const letter = LETTERS.get(code);
              if (letter === undefined && !problems.has(code)) problems.set(code, offset);
              return letter ?? '□';
            })
            .join(''),
        )
        .join(' ');
      offset += line.length + 1;
      return text;
    });
    for (const [code, place] of [...problems].slice(0, 5))
      diagnostics.push(
        at(
          'warning',
          'MORSE_UNKNOWN_CODE',
          `${code.slice(0, 20)} is not a letter in Morse code. Letters need a space between them.`,
          place,
        ),
      );
    const text = lines.join('\n');
    const data: MorseData = { morse: normalize(input), direction, text };
    return { ok: true, output: text, data, diagnostics };
  }

  let offset = 0;
  const lines = input.split('\n').map((line) => {
    const out = line
      .trim()
      .split(/\s+/)
      .map((word) => {
        const codes: string[] = [];
        for (const letter of word.normalize('NFC')) {
          const upper =
            letter === 'ß'
              ? 'SS'
              : letter.toUpperCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
          for (const c of upper) {
            // An accent that Morse has no sign for is dropped: Ô becomes O.
            const code = MORSE.get(c) ?? MORSE.get(c.normalize('NFD').charAt(0));
            if (code) codes.push(code);
            else if (!problems.has(letter))
              problems.set(letter, offset + Math.max(0, line.indexOf(letter)));
          }
        }
        return codes.join(' ');
      })
      .filter(Boolean)
      .join(' / ');
    offset += line.length + 1;
    return out;
  });
  if (problems.size > 0) {
    const [first] = problems.values();
    diagnostics.push(
      at(
        'warning',
        'MORSE_UNKNOWN_CHARACTER',
        `Morse code has no sign for ${[...problems.keys()].slice(0, 10).join(' ')}, so ${problems.size === 1 ? 'it is' : 'they are'} left out.`,
        first,
      ),
    );
  }
  const output = lines.join('\n');
  const data: MorseData = { morse: output, direction, text: output };
  return { ok: true, output, data, diagnostics };
};

/** When the tone is on, in units of one dot. A dash is 3, the gap between letters 3, between words 7. */
export function beeps(morse: string): { start: number; length: number }[] {
  const out: { start: number; length: number }[] = [];
  let time = 0;
  for (const word of morse.split(/\s*[/\n]\s*/)) {
    for (const letter of word.trim().split(/ +/)) {
      for (const sign of letter) {
        const length = sign === '-' ? 3 : 1;
        out.push({ start: time, length });
        time += length + 1;
      }
      time += 2;
    }
    time += 4;
  }
  return out;
}
