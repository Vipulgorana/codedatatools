/** The choices of Compress PDF and the order in which they are tried for a size limit. */
import type { Engine } from '../../workspace/contracts';
import { answer, pdfProblem, readSettings } from '../pdf-shared';

export const PDF_COMPRESS_CODES = ['PDF_UNKNOWN_LEVEL'] as const;

export interface ImageStep {
  /** Pixels for one inch of a page that the image fills. Smaller images on a page keep more. */
  dpi: number;
  /** JPEG quality from 0 to 1. */
  quality: number;
}
export const LEVELS = {
  light: { label: 'Light', dpi: 220, quality: 0.8 },
  medium: { label: 'Medium', dpi: 150, quality: 0.7 },
  strong: { label: 'Strong', dpi: 96, quality: 0.5 },
} as const;
export type Level = keyof typeof LEVELS;

/** Tried in this order until the file is small enough. */
export const LADDER: readonly ImageStep[] = [
  LEVELS.light,
  LEVELS.medium,
  { dpi: 120, quality: 0.6 },
  LEVELS.strong,
  { dpi: 72, quality: 0.4 },
];
/** The same for whole pages as pictures. Text needs more pixels than a photo to stay readable. */
export const PAGE_LADDER: readonly ImageStep[] = [
  { dpi: 150, quality: 0.6 },
  { dpi: 130, quality: 0.5 },
  { dpi: 110, quality: 0.42 },
  { dpi: 96, quality: 0.35 },
  { dpi: 80, quality: 0.3 },
  { dpi: 64, quality: 0.25 },
];

/** The new size of an image on a page whose longest side is `side` points. */
export function targetSize(width: number, height: number, side: number, dpi: number) {
  const scale = Math.min(1, ((side / 72) * dpi) / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** `image=4000x3000`, `page=297 mm` (the longest side) and `level=medium`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const level = o['level'] ?? 'medium';
  if (!Object.hasOwn(LEVELS, level))
    return pdfProblem('PDF_UNKNOWN_LEVEL', 'Choose Light, Medium or Strong.');
  const { dpi, quality } = LEVELS[level as Level];
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number);
  const side = (Number.parseFloat(o['page'] ?? '297') * 72) / 25.4;
  const size = targetSize(width, height, side, dpi);
  return answer(
    `Image: ${size.width} × ${size.height} px`,
    `Pixels kept: ${Math.round(((size.width * size.height) / (width * height)) * 100)}%`,
    `JPEG quality: ${Math.round(quality * 100)}`,
  );
};
