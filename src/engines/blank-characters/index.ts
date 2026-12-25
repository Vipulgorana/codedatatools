import type { Engine, EngineResult } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';
import { codePointLabel, hiddenKind } from '../invisible-shared/characters';

export interface BlankCharacter {
  code: number;
  name: string;
  /** Has a width of its own, so text around it moves apart. */
  wide: boolean;
  use: string;
}

/** The ones worth copying, the most useful first. */
export const BLANK_CHARACTERS: readonly BlankCharacter[] = [
  { code: 0x3164, name: 'Hangul filler', wide: true, use: 'Blank names and messages' },
  { code: 0x2800, name: 'Braille blank', wide: true, use: 'Blank lines in a bio or caption' },
  {
    code: 0x200b,
    name: 'Zero width space',
    wide: false,
    use: 'A place where a long word may break',
  },
  { code: 0x2060, name: 'Word joiner', wide: false, use: 'Stops a line break, takes no room' },
  { code: 0x00a0, name: 'No-break space', wide: true, use: 'Keeps two words on one line' },
  { code: 0x2003, name: 'Em space', wide: true, use: 'A space as wide as the font is high' },
  { code: 0x2009, name: 'Thin space', wide: true, use: 'A narrow gap, as in 10 kg' },
];

export const BLANK_MAX_COUNT = 1000;
export const BLANK_CODES = ['BLANK_EMPTY_INPUT', 'BLANK_TRIMMED'] as const;

/** `trim` in the languages behind most sites. It decides whether a form sees an empty field. */
export const survivesTrim = (text: string) => text.trim() !== '';

/** Says what a text holds that looks empty. */
export const engine: Engine<undefined> = (input): EngineResult => {
  if (input === '')
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'BLANK_EMPTY_INPUT',
          message: 'There is nothing here, not even a hidden character.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  const counts = new Map<number, number>();
  let visible = 0;
  let total = 0;
  for (const c of input) {
    total++;
    const code = c.codePointAt(0) ?? 0;
    if (code > 32 && !hiddenKind(code)) visible++;
    else counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  const name = (code: number) =>
    code === 32
      ? 'Space'
      : code === 9
        ? 'Tab'
        : code === 10
          ? 'Line feed'
          : code === 13
            ? 'Carriage return'
            : (hiddenKind(code)?.name ?? '');
  const lines = [
    `${total.toLocaleString('en')} ${total === 1 ? 'character' : 'characters'}, ${utf8ByteLength(input).toLocaleString('en')} bytes in UTF-8`,
    ...[...counts].map(([code, n]) => `${n} × ${name(code)} (${codePointLabel(code)})`),
    ...(visible ? [`${visible.toLocaleString('en')} that you can see`] : []),
  ];
  return {
    ok: true,
    output: lines.join('\n'),
    diagnostics:
      visible || survivesTrim(input)
        ? []
        : [
            {
              severity: 'warning',
              code: 'BLANK_TRIMMED',
              message:
                'Most sites cut this from the ends of a text, so a field with only this counts as empty.',
              line: 1,
              column: 1,
              offset: 0,
            },
          ],
  };
};
