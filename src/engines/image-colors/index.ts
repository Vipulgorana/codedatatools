/** Colors of pixels: one place, the average of a small area, and the main colors of an image. */
import type { Engine } from '../../workspace/contracts';
import { formatColor, type ColorRow } from '../color';
import { quantize } from '../png-palette';
import { parseDocConfigInput } from '../random-shared';

export const PIXEL_CODES = ['PIXEL_INVALID'] as const;

export type Rgba = [red: number, green: number, blue: number, alpha: number];

/** `data` is RGBA. Transparent pixels count less, because less of their color is seen. */
export function averageColor(data: Uint8ClampedArray | Uint8Array): Rgba {
  let [r, g, b, weight] = [0, 0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] as number;
    r += (data[i] as number) * a;
    g += (data[i + 1] as number) * a;
    b += (data[i + 2] as number) * a;
    weight += a;
  }
  if (weight === 0) return [0, 0, 0, 0];
  return [r / weight, g / weight, b / weight, weight / (data.length / 4)].map(Math.round) as Rgba;
}

/** HEX, RGB, HSL and OKLCH, written as in the Color Converter. */
export const colorRows = ([r, g, b, a]: Rgba): ColorRow[] =>
  formatColor({ rgb: [r / 255, g / 255, b / 255], alpha: a / 255, mapped: false });

export const hexOf = (color: Rgba): string => colorRows(color)[0]?.value ?? '';

/** Up to `count` solid colors, the most common first. Give it a small copy of the image. */
export function mainColors(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  count: number,
): { color: Rgba; share: number }[] {
  const { indices, palette } = quantize(data, width, count + 1);
  const totals = new Array<number>(palette.length / 4).fill(0);
  for (const index of indices) totals[index] = (totals[index] as number) + 1;
  return totals
    .map((total, i) => ({
      color: [...palette.subarray(i * 4, i * 4 + 3), 255] as Rgba,
      isSeen: (palette[i * 4 + 3] as number) >= 128,
      share: total / indices.length,
    }))
    .filter(({ isSeen, share }) => isSeen && share > 0)
    .sort((x, y) => y.share - x.share)
    .slice(0, count);
}

/** `pixels=15,118,110;17,120,112` averages the pixels and lists the notations. */
export const engine: Engine<unknown> = (input) => {
  const { pixels = '' } = parseDocConfigInput(input);
  const values = pixels.split(';').map((pixel) => pixel.split(',').map(Number));
  if (
    !values.every((v) => v.length === 3 && v.every((c) => Number.isInteger(c) && c >= 0 && c < 256))
  )
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'PIXEL_INVALID',
          message: 'Each pixel needs red, green and blue from 0 to 255.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  const color = averageColor(Uint8Array.from(values.flatMap((v) => [...v, 255])));
  return {
    ok: true,
    output: colorRows(color)
      .map((row) => `${row.label}: ${row.value}`)
      .join('\n'),
    diagnostics: [],
  };
};
