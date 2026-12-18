import type { Engine } from '../../workspace/contracts';
import { decodeUrlText, type UrlDecodeOptions } from '../url-shared';

export type { UrlDecodeOptions } from '../url-shared';

export const URL_DECODE_ERROR_CODES = [
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
  'URL_INVALID_PERCENT',
  'URL_INVALID_UTF8',
] as const;

export const URL_DECODE_INFO_CODES = ['URL_DOUBLE_ENCODING_HINT'] as const;

export const engine: Engine<UrlDecodeOptions | undefined> = (input, options, ctx) =>
  decodeUrlText(input, options ?? {}, ctx);
