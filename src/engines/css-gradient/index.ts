import type { Engine, EngineResult } from '../../workspace/contracts';
import { parseColor } from '../color';

export type GradientKind = 'linear' | 'radial' | 'conic';
export interface GradientStop {
  color: string;
  /** Percent. */
  at: number;
}
export interface Gradient {
  kind: GradientKind;
  /** Degrees, for linear and conic. */
  angle: number;
  stops: readonly GradientStop[];
  /** Mixes the colors in OKLCH, which avoids the gray middle between two strong colors. */
  vivid: boolean;
  repeat: boolean;
}
export const GRADIENT_CODES = ['GRADIENT_FEW_COLORS', 'GRADIENT_INVALID_COLOR'] as const;
export const MAX_STOPS = 10;

const tidy = (n: number) => String(Math.round(n * 10) / 10);

/** The value for `background`. Stops are put in order, as CSS would otherwise move them. */
export function gradientValue(g: Gradient, vivid = g.vivid): string {
  const stops = [...g.stops]
    .sort((a, b) => a.at - b.at)
    .map((stop) => `${stop.color} ${tidy(stop.at)}%`)
    .join(', ');
  const space = vivid ? ' in oklch' : '';
  const name = `${g.repeat ? 'repeating-' : ''}${g.kind}-gradient`;
  const shape =
    g.kind === 'linear'
      ? `${tidy(g.angle)}deg`
      : g.kind === 'conic'
        ? `from ${tidy(g.angle)}deg`
        : 'circle';
  return `${name}(${shape}${space}, ${stops})`;
}

/** The rule to copy. A browser that does not know `in oklch` uses the line above it. */
export function gradientCss(g: Gradient): string {
  const first = [...g.stops].sort((a, b) => a.at - b.at)[0]?.color ?? '#000000';
  const lines = [`background: ${first};`, `background: ${gradientValue(g, false)};`];
  if (g.vivid) lines.push(`background: ${gradientValue(g, true)};`);
  return lines.join('\n');
}

/** Examples on the page: "linear 90 #ff0000 #0000ff", with "vivid" at the end if wanted. */
export const engine: Engine<unknown> = (input): EngineResult => {
  const fail = (code: (typeof GRADIENT_CODES)[number], message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  const words = input.trim().split(/\s+/);
  const kind = (['linear', 'radial', 'conic'] as const).find((k) => k === words[0]) ?? 'linear';
  const vivid = words.includes('vivid');
  const angle = Number(words.find((w) => /^-?\d+$/.test(w)) ?? 90);
  const colors = words.filter((w) => w !== kind && w !== 'vivid' && !/^-?\d+$/.test(w));
  if (colors.length < 2) return fail('GRADIENT_FEW_COLORS', 'A gradient needs two colors or more.');
  for (const color of colors) {
    const parsed = parseColor(color);
    if ('code' in parsed) return fail('GRADIENT_INVALID_COLOR', parsed.message);
  }
  const stops = colors.map((color, i) => ({ color, at: (i / (colors.length - 1)) * 100 }));
  return {
    ok: true,
    output: gradientCss({ kind, angle, stops, vivid, repeat: false }),
    diagnostics: [],
  };
};
