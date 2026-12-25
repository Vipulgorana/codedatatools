/** Frames with a given shape for cutting an image. */
import type { Engine } from '../../workspace/contracts';
import { type Box, toPixels } from '../../workspace/boxes';
import { answer, problem, readSettings } from '../settings-shared';

export const CROP_IMAGE_CODES = ['CROP_UNKNOWN_SHAPE'] as const;

export const RATIOS = {
  free: 'Free',
  original: 'As the image',
  '1:1': 'Square (1:1)',
  '4:5': 'Portrait (4:5)',
  '4:3': 'Photo (4:3)',
  '3:2': 'Photo (3:2)',
  '16:9': 'Wide (16:9)',
  '9:16': 'Tall (9:16)',
} as const;
export type Ratio = keyof typeof RATIOS;

/** Width by height in pixels; null for a free frame. */
export function ratioOf(ratio: Ratio, width: number, height: number): number | null {
  if (ratio === 'free') return null;
  if (ratio === 'original') return width / height;
  const [a = 1, b = 1] = ratio.split(':').map(Number);
  return a / b;
}

/** The largest frame of that shape in the middle, in shares of the image. */
export function centered(ratio: number, width: number, height: number): Box {
  const [w, h] = width / height > ratio ? [height * ratio, height] : [width, width / ratio];
  return { x: (1 - w / width) / 2, y: (1 - h / height) / 2, width: w / width, height: h / height };
}

/** The frame in whole pixels. A fixed shape stays exact to the pixel. */
export function cropPixels(box: Box, width: number, height: number, ratio: number | null): Box {
  const cut = toPixels(box, width, height);
  if (ratio === null) return cut;
  const wanted = Math.max(1, Math.round(cut.width / ratio));
  if (wanted <= height - cut.y) return { ...cut, height: wanted };
  return { ...cut, width: Math.max(1, Math.round(cut.height * ratio)) };
}

/** `image=4000x3000`, `shape=1:1`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number.parseFloat);
  const shape = (o['shape'] ?? '1:1') as Ratio;
  const ratio = Object.hasOwn(RATIOS, shape) ? ratioOf(shape, width, height) : null;
  if (ratio === null) return problem('CROP_UNKNOWN_SHAPE', 'Use a shape such as 1:1, 4:5 or 16:9.');
  const cut = cropPixels(centered(ratio, width, height), width, height, ratio);
  return answer(`Largest frame: ${cut.width} × ${cut.height} px`);
};
