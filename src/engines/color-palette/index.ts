import type { Engine, EngineResult } from '../../workspace/contracts';
import { formatColor, parseColor } from '../color';

export const PALETTE_CODES = ['PALETTE_EMPTY_INPUT', 'PALETTE_INVALID_COLOR'] as const;

export interface PaletteData {
  base: string;
  groups: { id: string; label: string; colors: string[] }[];
}

type Triple = readonly [number, number, number];

function toHsl([r, g, b]: Triple): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12;
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

/** Input: any CSS color. Palettes are turns around the HSL wheel and steps of lightness. */
export const engine: Engine = (input): EngineResult => {
  const fail = (code: (typeof PALETTE_CODES)[number], message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  if (input.trim() === '') return fail('PALETTE_EMPTY_INPUT', 'Enter a color, such as #3366cc.');
  const color = parseColor(input);
  if ('code' in color) return fail('PALETTE_INVALID_COLOR', color.message);
  const hex = formatColor({ ...color, alpha: 1 })[0]?.value ?? '';
  const [h, s, l] = toHsl(color.rgb);
  const turn = (...degrees: number[]) =>
    degrees.map((d) => (d === 0 ? hex : hslToHex(h + d, s, l)));
  const groups = [
    {
      id: 'shades',
      label: 'Light to dark',
      colors: [0.95, 0.85, 0.72, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1].map((v) => hslToHex(h, s, v)),
    },
    { id: 'complementary', label: 'Complementary', colors: turn(0, 180) },
    { id: 'analogous', label: 'Analogous', colors: turn(-30, 0, 30) },
    { id: 'split', label: 'Split complementary', colors: turn(0, 150, 210) },
    { id: 'triadic', label: 'Triadic', colors: turn(0, 120, 240) },
    { id: 'tetradic', label: 'Tetradic', colors: turn(0, 90, 180, 270) },
  ];
  return {
    ok: true,
    output: groups.map((g) => `${g.label}: ${g.colors.join(' ')}`).join('\n'),
    data: { base: hex, groups } satisfies PaletteData,
    diagnostics: [],
  };
};
