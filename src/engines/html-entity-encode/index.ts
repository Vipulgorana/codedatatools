import type { Engine } from '../../workspace/contracts';
import {
  encodeHtmlEntities,
  type HtmlEncodeMode,
  type HtmlEntityEncodeOptions,
} from '../html-entity-shared';

export type { HtmlEncodeMode, HtmlEntityEncodeOptions };

export const HTML_ENTITY_ENCODE_ERROR_CODES = [
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
  'OUTPUT_TOO_LARGE',
] as const;

export const engine: Engine<HtmlEntityEncodeOptions | undefined> = (input, options, ctx) =>
  encodeHtmlEntities(input, options ?? {}, ctx);
