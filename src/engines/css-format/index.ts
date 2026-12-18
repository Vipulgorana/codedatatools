import type { Engine } from '../../workspace/contracts';
import { formatCss, type CssFormatOptions, CSS_ERROR_CODES } from '../css-shared';

export type { CssFormatOptions, CssIndentChoice } from '../css-shared';
export { CSS_ERROR_CODES as CSS_FORMAT_ERROR_CODES };

export const engine: Engine<CssFormatOptions | undefined> = (input, options, ctx) =>
  formatCss(input, options ?? {}, ctx);
