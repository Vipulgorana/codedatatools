import type { Engine } from '../../workspace/contracts';
import { readSvg, SVG_WARNING_CODES } from '../svg-shared';
import { XML_ERROR_CODES } from '../xml-shared/parser';

export type { SvgInfo } from '../svg-shared';

/** Every code this engine can return; the documentation audit checks that each is explained. */
export const SVG_VIEWER_CODES = [
  'SVG_EMPTY_INPUT',
  'SVG_NOT_FOUND',
  'SVG_WRONG_NAMESPACE',
  ...SVG_WARNING_CODES,
  ...XML_ERROR_CODES.filter(
    (c) => !['XML_EMPTY_INPUT', 'XML_MISSING_ROOT', 'XML_DTD_UNSUPPORTED'].includes(c),
  ),
] as const;

/** `output` is the code, changed only where a separate file needs a namespace. */
export const engine: Engine<unknown> = (input, _options, ctx) => {
  const result = readSvg(input, ctx);
  if (!result.ok) return result;
  return { ok: true, output: result.code, data: result.info, diagnostics: result.diagnostics };
};
