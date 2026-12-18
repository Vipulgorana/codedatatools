import type { Engine } from '../../workspace/contracts';
import { decodeHtmlEntities, type HtmlEntityDecodeOptions } from '../html-entity-shared';

export type { HtmlEntityDecodeOptions };

export const HTML_ENTITY_DECODE_INFO_CODES = [
  'HTML_ENTITY_MALFORMED',
  'HTML_ENTITY_MISSING_SEMICOLON',
  'HTML_ENTITY_INVALID_CODEPOINT',
  'HTML_ENTITY_WINDOWS1252_CODEPOINT',
  'HTML_ENTITY_CONTROL_OR_NONCHAR',
  'HTML_ENTITY_AMBIGUOUS_ATTRIBUTE',
  'HTML_ENTITY_LEGACY_NO_SEMICOLON',
  'HTML_ENTITY_UNKNOWN_NAME',
] as const;

export const engine: Engine<HtmlEntityDecodeOptions | undefined> = (input, options, ctx) =>
  decodeHtmlEntities(input, options ?? {}, ctx);
