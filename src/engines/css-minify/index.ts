import type { Engine } from '../../workspace/contracts';
import { minifyCss, type CssMinifyOptions, CSS_ERROR_CODES } from '../css-shared';

export type { CssMinifyOptions } from '../css-shared';
export { CSS_ERROR_CODES as CSS_MINIFY_ERROR_CODES };

export const engine: Engine<CssMinifyOptions | undefined> = (input, options, ctx) =>
  minifyCss(input, options ?? {}, ctx);
