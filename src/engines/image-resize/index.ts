/** Works out the size of a resized image and which part of the original it shows. */
import type { Engine } from '../../workspace/contracts';
import { MAX_OUTPUT_PIXELS, MAX_OUTPUT_SIDE } from '../image-output';
import { parseDocConfigInput } from '../random-shared';

export const RESIZE_CODES = ['RESIZE_NO_SIZE', 'RESIZE_TOO_LARGE'] as const;

export const FITS = {
  inside: 'Fit inside',
  crop: 'Fill and crop',
  stretch: 'Stretch',
} as const;
export type Fit = keyof typeof FITS;

export interface ResizeOptions {
  /** 0 follows from the other side. */
  width: number;
  height: number;
  /** Used instead of width and height when above 0. */
  percent?: number;
  fit: Fit;
  noEnlarge: boolean;
}

export interface ResizePlan {
  ok: true;
  width: number;
  height: number;
  /** The part of the original that is drawn. */
  crop: { x: number; y: number; width: number; height: number };
  note?: string;
}
export type ResizeResult =
  ResizePlan | { ok: false; code: (typeof RESIZE_CODES)[number]; message: string };

const side = (n: number) => Math.max(1, Math.round(n));

export function planResize(width: number, height: number, options: ResizeOptions): ResizeResult {
  const whole = { x: 0, y: 0, width, height };
  const { fit, noEnlarge, percent = 0 } = options;
  let target: [number, number];
  let crop = whole;
  let note: string | undefined;

  if (percent > 0) target = [(width * percent) / 100, (height * percent) / 100];
  else {
    const boxWidth = options.width || (options.height * width) / height;
    const boxHeight = options.height || (options.width * height) / width;
    if (!(boxWidth > 0 && boxHeight > 0))
      return { ok: false, code: 'RESIZE_NO_SIZE', message: 'Enter a width, a height or both.' };
    if (fit === 'inside') {
      const scale = Math.min(boxWidth / width, boxHeight / height);
      target = [width * scale, height * scale];
    } else {
      target = [boxWidth, boxHeight];
      if (fit === 'crop') {
        const scale = Math.max(boxWidth / width, boxHeight / height);
        const [w, h] = [boxWidth / scale, boxHeight / scale];
        crop = { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
      }
    }
  }

  // One factor for both sides, so that a crop or a stretch keeps the shape that was asked for.
  const enlarged = Math.max(target[0] / crop.width, target[1] / crop.height);
  if (noEnlarge && enlarged > 1) {
    target = [target[0] / enlarged, target[1] / enlarged];
    note = 'Not enlarged';
  }
  const size = { width: side(target[0]), height: side(target[1]) };
  if (
    size.width > MAX_OUTPUT_SIDE ||
    size.height > MAX_OUTPUT_SIDE ||
    size.width * size.height > MAX_OUTPUT_PIXELS
  )
    return {
      ok: false,
      code: 'RESIZE_TOO_LARGE',
      message: `${size.width.toLocaleString('en-US')} × ${size.height.toLocaleString('en-US')} px is too large. The limit is ${MAX_OUTPUT_PIXELS / 1e6} million pixels and ${MAX_OUTPUT_SIDE.toLocaleString('en-US')} px on each side.`,
    };
  return { ok: true, ...size, crop, ...(note ? { note } : {}) };
}

/** `image=4000x3000 width=1200` gives the resulting size. */
export const engine: Engine<unknown> = (input) => {
  const o = parseDocConfigInput(input);
  const [width = 0, height = 0] = (o['image'] ?? '').split('x').map(Number);
  const plan = planResize(width, height, {
    width: Number(o['width'] ?? 0),
    height: Number(o['height'] ?? 0),
    percent: Number(o['percent'] ?? 0),
    fit: (o['fit'] ?? 'inside') as Fit,
    noEnlarge: o['enlarge'] !== 'yes',
  });
  if (!plan.ok)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: plan.code,
          message: plan.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  const { crop } = plan;
  const cut =
    side(crop.width) === width && side(crop.height) === height
      ? ''
      : `\nPart used: ${side(crop.width)} × ${side(crop.height)} px from the middle`;
  return {
    ok: true,
    output: `Result: ${plan.width} × ${plan.height} px${cut}${plan.note ? `\n${plan.note}` : ''}`,
    data: plan,
    diagnostics: [],
  };
};
