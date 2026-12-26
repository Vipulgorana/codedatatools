/** A colored frame around an image. */
import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';

export const IMAGE_BORDER_CODES = ['BORDER_NO_WIDTH', 'BORDER_BAD_COLOR'] as const;

export const BORDER_COLORS = {
  '#ffffff': 'White',
  '#000000': 'Black',
  '#9ca3af': 'Grey',
  '#dc2626': 'Red',
  '#2563eb': 'Blue',
  custom: 'Other color',
} as const;

/** `#abc`, `#aabbcc` or the same without `#`, as `#aabbcc`. */
export function hexColor(text: string): string | null {
  const found = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(text.trim())?.[1];
  if (!found) return null;
  const full = found.length === 3 ? [...found].map((c) => c + c).join('') : found;
  return `#${full.toLowerCase()}`;
}

export interface BorderPlan {
  width: number;
  height: number;
  /** Width of the frame on the top and the sides. */
  border: number;
}

/** `percent` of the shorter side. A photo card has a bottom edge four times as wide. */
export function planBorder(
  width: number,
  height: number,
  percent: number,
  card: boolean,
): BorderPlan {
  const share = Math.max(0, Math.min(50, percent || 0));
  const border = share ? Math.max(1, Math.round((Math.min(width, height) * share) / 100)) : 0;
  return {
    width: width + 2 * border,
    height: height + border + (card ? 4 : 1) * border,
    border,
  };
}

/** `image=1200x800`, `width=5`, `color=#ffffff`, `style=card`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number.parseFloat);
  const percent = Number(o['width'] ?? 5);
  if (!(percent > 0))
    return problem('BORDER_NO_WIDTH', 'With a width of 0, there would be no border.');
  if (!hexColor(o['color'] ?? '#ffffff'))
    return problem('BORDER_BAD_COLOR', 'Write the color as a hex code, for example #1e40af.');
  const plan = planBorder(width, height, percent, o['style'] === 'card');
  return answer(`Result: ${plan.width} × ${plan.height} px`, `Border: ${plan.border} px`);
};
