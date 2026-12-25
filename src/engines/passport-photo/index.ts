import type { Engine } from '../../workspace/contracts';
import { answer, problem, readSettings } from '../settings-shared';

export const PASSPORT_PHOTO_CODES = ['PHOTO_UNKNOWN_SIZE'] as const;
export const DPI = 300;

export const PHOTO_SIZES = {
  '35x45': { label: '35 × 45 mm', width: 35, height: 45 },
  '51x51': { label: '2 × 2 inch (51 × 51 mm)', width: 50.8, height: 50.8 },
  '50x70': { label: '50 × 70 mm', width: 50, height: 70 },
  '33x48': { label: '33 × 48 mm', width: 33, height: 48 },
  '25x35': { label: '25 × 35 mm', width: 25, height: 35 },
} as const;
export type PhotoSize = keyof typeof PHOTO_SIZES;

export const pixels = (mm: number) => Math.round((mm / 25.4) * DPI);

/** A 6 × 4 inch print, lying or standing, whichever holds more copies. */
export function planSheet(size: PhotoSize) {
  const w = pixels(PHOTO_SIZES[size].width);
  const h = pixels(PHOTO_SIZES[size].height);
  const gap = 24;
  const fit = (side: number, part: number) => Math.floor((side + gap) / (part + gap));
  const best = [
    { width: 6 * DPI, height: 4 * DPI },
    { width: 4 * DPI, height: 6 * DPI },
  ]
    .map((sheet) => ({ ...sheet, columns: fit(sheet.width, w), rows: fit(sheet.height, h) }))
    .reduce((a, b) => (b.columns * b.rows > a.columns * a.rows ? b : a));
  const left = Math.floor((best.width - best.columns * (w + gap) + gap) / 2);
  const top = Math.floor((best.height - best.rows * (h + gap) + gap) / 2);
  const places = Array.from({ length: best.columns * best.rows }, (_, i) => ({
    x: left + (i % best.columns) * (w + gap),
    y: top + Math.floor(i / best.columns) * (h + gap),
    width: w,
    height: h,
  }));
  return { width: best.width, height: best.height, places };
}

/** `size=35x45`. */
export const engine: Engine<unknown> = (input) => {
  const size = readSettings(input)['size'] ?? '';
  if (!Object.hasOwn(PHOTO_SIZES, size))
    return problem('PHOTO_UNKNOWN_SIZE', 'Use a size from the list, such as 35x45.');
  const { width, height } = PHOTO_SIZES[size as PhotoSize];
  const copies = planSheet(size as PhotoSize).places.length;
  return answer(
    `${pixels(width)} × ${pixels(height)} px at ${DPI} DPI, ${copies} on a 6 × 4 inch print`,
  );
};
