import type { Engine, EngineResult } from '../../workspace/contracts';
import { contrastRatio, parseColor, type Color } from '../color';

type Rgb = Color['rgb'];
export interface ContrastOptions {
  background?: string;
}
export const CONTRAST_LEVELS = [
  { id: 'aa', label: 'Normal text, AA', needed: 4.5 },
  { id: 'aaa', label: 'Normal text, AAA', needed: 7 },
  { id: 'aa-large', label: 'Large text, AA', needed: 3 },
  { id: 'aaa-large', label: 'Large text, AAA', needed: 4.5 },
  { id: 'ui', label: 'Icons and borders of controls, AA', needed: 3 },
] as const;
export interface ContrastData {
  ratio: number;
  /** Cut to two decimals and never rounded up: 4.499 is not 4.5. */
  ratioText: string;
  text: string;
  background: string;
  levels: { id: string; label: string; needed: number; pass: boolean }[];
  /** The nearest colors that reach 4.5, when the pair does not. */
  fixes: { change: 'text' | 'background'; hex: string; ratioText: string }[];
}
export const CONTRAST_CODES = [
  'CONTRAST_TEXT_COLOR',
  'CONTRAST_BACKGROUND_COLOR',
  'CONTRAST_TRANSPARENT',
] as const;

const hex = (rgb: Rgb) =>
  `#${rgb
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
export const cut = (ratio: number) => String(Math.floor(ratio * 100 + 1e-9) / 100);
const mix = (top: Color, below: Rgb): Rgb =>
  top.rgb.map((c, i) => c * top.alpha + (below[i] ?? 1) * (1 - top.alpha)) as Rgb;

/** Moves a color towards black or white until it reaches the ratio. The smaller change wins. */
function repair(color: Rgb, other: Rgb, needed: number): { next: Rgb; share: number } | null {
  const options = (
    [
      [0, 0, 0],
      [1, 1, 1],
    ] as Rgb[]
  ).flatMap((end) => {
    if (contrastRatio(end, other) < needed) return [];
    for (let step = 1; step <= 256; step++) {
      const share = step / 256;
      const next = color.map(
        (c, i) => Math.round((c + ((end[i] ?? 0) - c) * share) * 255) / 255,
      ) as Rgb;
      if (contrastRatio(next, other) >= needed) return [{ next, share }];
    }
    return [];
  });
  options.sort((a, b) => a.share - b.share);
  return options[0] ?? null;
}

export function checkContrast(textInput: string, backgroundInput: string): EngineResult {
  const fail = (code: (typeof CONTRAST_CODES)[number], message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const text = parseColor(textInput.trim());
  if ('code' in text) return fail('CONTRAST_TEXT_COLOR', `Text color: ${text.message}`);
  const background = parseColor(backgroundInput.trim());
  if ('code' in background)
    return fail('CONTRAST_BACKGROUND_COLOR', `Background: ${background.message}`);
  // What lies under a transparent background is unknown; a white page is the usual case.
  const below = mix(background, [1, 1, 1]);
  const above = mix(text, below);
  const ratio = contrastRatio(above, below);
  const found =
    ratio >= 4.5
      ? []
      : [
          { change: 'text' as const, result: repair(above, below, 4.5), other: below },
          { change: 'background' as const, result: repair(below, above, 4.5), other: above },
        ].flatMap(({ change, result, other }) =>
          result
            ? [
                {
                  share: result.share,
                  change,
                  hex: hex(result.next),
                  ratioText: cut(contrastRatio(result.next, other)),
                },
              ]
            : [],
        );
  // A white page that would have to become almost black is no advice, unless nothing else works.
  const near = found.filter((fix) => fix.share <= 0.6);
  const fixes = (near.length > 0 ? near : found).map(({ change, hex: value, ratioText }) => ({
    change,
    hex: value,
    ratioText,
  }));
  const data: ContrastData = {
    ratio,
    ratioText: cut(ratio),
    text: hex(above),
    background: hex(below),
    levels: CONTRAST_LEVELS.map((level) => ({ ...level, pass: ratio >= level.needed })),
    fixes,
  };
  return {
    ok: true,
    output: [
      `Contrast ${data.ratioText}:1`,
      ...data.levels.map((l) => `${l.label}: ${l.pass ? 'pass' : 'fail'}`),
      ...data.fixes.map(
        (f) => `${f.change === 'text' ? 'Text' : 'Background'} that passes: ${f.hex}`,
      ),
    ].join('\n'),
    data,
    diagnostics:
      text.alpha < 1 || background.alpha < 1
        ? [
            {
              severity: 'info',
              code: 'CONTRAST_TRANSPARENT',
              message: `Transparent colors are mixed first: the text is ${data.text} on ${data.background}${background.alpha < 1 ? ', with a white page below' : ''}.`,
              line: 1,
              column: 1,
              offset: 0,
            },
          ]
        : [],
  };
}

/** Examples on the page are written as "text on background". */
export const engine: Engine<ContrastOptions | undefined> = (input, options): EngineResult => {
  const [text = '', background = '#ffffff'] = options?.background
    ? [input, options.background]
    : input.split(/ on /);
  return checkContrast(text, background);
};
