import type { Engine } from '../../workspace/contracts';
import { encodeUrlText, type UrlEncodeOptions } from '../url-shared';

export type { UrlEncodeMode, UrlEncodeOptions } from '../url-shared';

export const URL_ENCODE_ERROR_CODES = [
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
  'OUTPUT_TOO_LARGE',
] as const;

export const URL_ENCODE_INFO_CODES = ['URL_FORM_SPACE_COMPONENT_ONLY'] as const;

export const engine: Engine<UrlEncodeOptions | undefined> = (input, options, ctx) =>
  encodeUrlText(input, options ?? {}, ctx);
