/** Writes ICO files: several sizes of one picture in one file, as Windows and browsers read them. */
import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';

export const ICON_CODES = ['ICON_NO_SIZE'] as const;

export const ICON_SETS = {
  favicon: { label: 'Website (16, 32, 48)', sizes: [16, 32, 48] },
  windows: { label: 'Windows (16 to 256)', sizes: [16, 24, 32, 48, 64, 128, 256] },
  '16': { label: 'Only 16 × 16', sizes: [16] },
  '32': { label: 'Only 32 × 32', sizes: [32] },
  '48': { label: 'Only 48 × 48', sizes: [48] },
  '256': { label: 'Only 256 × 256', sizes: [256] },
} as const;
export type IconSet = keyof typeof ICON_SETS;

export type IconImage = { size: number } & (
  | { png: Uint8Array }
  /** Red, green, blue and alpha of each pixel, from the top. */
  | { pixels: Uint8ClampedArray }
);
const HEADER = 40;

/** A bitmap with alpha, which programs older than Windows Vista can read too. Rows start below. */
function bitmap(pixels: Uint8ClampedArray, size: number): Uint8Array {
  const maskRow = Math.ceil(size / 32) * 4;
  const out = new Uint8Array(HEADER + size * size * 4 + maskRow * size);
  const view = new DataView(out.buffer);
  view.setUint32(0, HEADER, true);
  view.setInt32(4, size, true);
  view.setInt32(8, size * 2, true); // the colors and the mask below them
  view.setUint16(12, 1, true);
  view.setUint16(14, 32, true);
  view.setUint32(20, size * size * 4 + maskRow * size, true);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const from = ((size - 1 - y) * size + x) * 4;
      const to = HEADER + (y * size + x) * 4;
      const [r = 0, g = 0, b = 0, a = 0] = pixels.subarray(from, from + 4);
      out.set([b, g, r, a], to);
      if (a < 128) {
        const at = HEADER + size * size * 4 + y * maskRow + (x >> 3);
        out[at] = (out[at] as number) | (0x80 >> (x & 7));
      }
    }
  return out;
}

export function buildIcon(images: readonly IconImage[]): Uint8Array<ArrayBuffer> {
  const parts = images.map((image) =>
    'png' in image ? image.png : bitmap(image.pixels, image.size),
  );
  let offset = 6 + images.length * 16;
  const out = new Uint8Array(offset + parts.reduce((sum, part) => sum + part.length, 0));
  const view = new DataView(out.buffer);
  view.setUint16(2, 1, true); // an icon, not a pointer
  view.setUint16(4, images.length, true);
  parts.forEach((part, i) => {
    const { size } = images[i] as IconImage;
    const at = 6 + i * 16;
    out[at] = out[at + 1] = size === 256 ? 0 : size;
    view.setUint16(at + 4, 1, true);
    view.setUint16(at + 6, 32, true);
    view.setUint32(at + 8, part.length, true);
    view.setUint32(at + 12, offset, true);
    out.set(part, offset);
    offset += part.length;
  });
  return out;
}

/** `sizes=16, 32, 48`. */
export const engine: Engine<unknown> = (input) => {
  const sizes = (readSettings(input)['sizes'] ?? '')
    .split(/[\s,]+/)
    .map(Number)
    .filter((size) => Number.isInteger(size) && size > 0 && size <= 256);
  if (sizes.length === 0)
    return problem('ICON_NO_SIZE', 'An icon needs a size between 16 and 256 pixels.');
  const file = buildIcon(
    sizes.map((size) => ({ size, pixels: new Uint8ClampedArray(size * size * 4) })),
  );
  return answer(
    `In the file: ${sizes.map((size) => `${size} × ${size}`).join(', ')} px`,
    `Size without compression: ${Math.round(file.length / 100) / 10} KB`,
  );
};
