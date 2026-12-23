import type { Engine } from '../../workspace/contracts';
import { readSvg, SVG_WARNING_CODES } from '../svg-shared';
import { XML_ERROR_CODES } from '../xml-shared/parser';

export type { SvgInfo } from '../svg-shared';

/** Notes about the SVG code itself; they change nothing in a PNG. */
const NOT_FOR_PNG = ['SVG_NAMESPACE_ADDED', 'SVG_NO_VIEWBOX', 'SVG_FOREIGN_OBJECT'];

/** Every code this engine can return; the documentation audit checks that each is explained. */
export const SVG_TO_PNG_CODES = [
  'SVG_EMPTY_INPUT',
  'SVG_NOT_FOUND',
  'SVG_WRONG_NAMESPACE',
  ...SVG_WARNING_CODES.filter((c) => !NOT_FOR_PNG.includes(c)),
  ...XML_ERROR_CODES.filter(
    (c) => !['XML_EMPTY_INPUT', 'XML_MISSING_ROOT', 'XML_DTD_UNSUPPORTED'].includes(c),
  ),
] as const;

/**
 * Safari on phones refuses a canvas above 16,777,216 pixels, so no size above that is offered
 * anywhere. The longest side is a chosen number.
 */
export const MAX_PNG_PIXELS = 4096 * 4096;
export const MAX_PNG_SIDE = 8192;

/** What the visitor asked for. The other side always follows from the proportions. */
export type PngTarget = { scale: number } | { width: number } | { height: number };
export interface PngSize {
  width: number;
  height: number;
}

export function pngSize(svg: PngSize, target: PngTarget): PngSize {
  const factor =
    'scale' in target
      ? target.scale
      : 'width' in target
        ? target.width / svg.width
        : target.height / svg.height;
  return {
    width: 'width' in target ? target.width : Math.max(1, Math.round(svg.width * factor)),
    height: 'height' in target ? target.height : Math.max(1, Math.round(svg.height * factor)),
  };
}

export function pngSizeProblem({ width, height }: PngSize): string | null {
  if (![width, height].every((n) => Number.isInteger(n) && n >= 1))
    return 'Enter a whole number of pixels, 1 or more.';
  const size = `${width.toLocaleString('en-US')} × ${height.toLocaleString('en-US')} pixels`;
  if (Math.max(width, height) > MAX_PNG_SIDE)
    return `${size} is too large. The longer side can be ${MAX_PNG_SIDE.toLocaleString('en-US')} pixels at most.`;
  if (width * height > MAX_PNG_PIXELS)
    return `${size} is too large. The image can have ${MAX_PNG_PIXELS.toLocaleString('en-US')} pixels in total, for example 4,096 × 4,096.`;
  return null;
}

/** Reads the SVG. The browser then draws the PNG on the page, because a worker cannot draw SVG. */
export const engine: Engine<unknown> = (input, _options, ctx) => {
  const result = readSvg(input, ctx);
  if (!result.ok) return result;
  if (result.info.drawable === null)
    return {
      ok: false,
      diagnostics: result.diagnostics
        .filter((d) => d.code === 'SVG_TOO_COMPLEX_TO_DRAW')
        .map((d) => ({ ...d, severity: 'error' })),
    };
  return {
    ok: true,
    output: result.code,
    data: result.info,
    diagnostics: result.diagnostics.filter((d) => !NOT_FOR_PNG.includes(d.code)),
  };
};
