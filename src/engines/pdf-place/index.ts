/** Signatures and texts on a page. `apply.ts` writes them. */
import type { Engine } from '../../workspace/contracts';
import { type Box, contentBox } from '../../workspace/boxes';
import { answer, pdfProblem, readSettings } from '../pdf-shared';

export const PLACE_CODES = ['PDF_NOTHING_PLACED'] as const;

export type PlacedItem = { page: number; box: Box } & (
  { kind: 'picture'; png: Uint8Array } | { kind: 'text'; text: string; color: string }
);

/** Share of the height of a text box that the letters take, and where their baseline lies. */
export const LETTER_SIZE = 0.8;
export const BASELINE = 0.78;

/**
 * Makes the paper of a photographed signature see-through and keeps the ink. A picture that is
 * see-through already stays as it is. Changes `data`.
 */
export function liftInk(data: Uint8ClampedArray): void {
  const histogram = new Uint32Array(256);
  const count = data.length / 4;
  let hasAlpha = false;
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] as number) < 250) hasAlpha = true;
    histogram[brightness(data, i)] = (histogram[brightness(data, i)] as number) + 1;
  }
  if (hasAlpha) return;
  const share = (part: number) => {
    let seen = 0;
    for (let level = 0; level < 256; level++) {
      seen += histogram[level] as number;
      if (seen >= count * part) return level;
    }
    return 255;
  };
  // Most of the picture is paper. Shadows on it reach some way below its usual brightness.
  const paper = share(0.5) * 0.82;
  const ink = Math.min(share(0.005), paper - 1);
  for (let i = 0; i < data.length; i += 4) {
    const cover = (paper - brightness(data, i)) / Math.max(1, (paper - ink) * 0.7);
    data[i + 3] = Math.round(Math.max(0, Math.min(1, cover)) * 255);
  }
}
const brightness = (data: Uint8ClampedArray, i: number) =>
  Math.round(
    (data[i] as number) * 0.299 + (data[i + 1] as number) * 0.587 + (data[i + 2] as number) * 0.114,
  );

/** The part of a see-through picture that holds ink. */
export function inkBox(data: Uint8ClampedArray, width: number, height: number): Box | null {
  const alpha = new Uint8ClampedArray(data.length + 0);
  for (let i = 0; i < data.length; i += 4) alpha[i] = data[i + 3] as number;
  // An empty corner is not certain, so the picture gets one.
  const corner = alpha[0] as number;
  alpha[0] = 0;
  const box = contentBox(alpha, width, height);
  return box ?? (corner > 24 ? { x: 0, y: 0, width: 1 / width, height: 1 / height } : null);
}

/** `signature=1200x400 px`, `width=60 mm`. */
export const engine: Engine<unknown> = (input) => {
  const o = readSettings(input);
  const [w = 0, h = 0] = (o['signature'] ?? '').split('x').map(Number.parseFloat);
  const width = Number.parseFloat(o['width'] ?? '0');
  if (!(w > 0 && h > 0 && width > 0))
    return pdfProblem('PDF_NOTHING_PLACED', 'Put a signature or a text on a page first.');
  return answer(
    `On the page: ${width} × ${Math.round((width * h) / w)} mm`,
    `Sharpness in print: ${Math.round(w / (width / 25.4))} dpi`,
  );
};
