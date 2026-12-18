import type { Engine } from '../../workspace/contracts';
import { decodeBase64Strict, type Base64DecodeOptions } from '../base64-shared';

export type { Base64BinaryPayload, Base64DecodeOptions } from '../base64-shared';

export const BASE64_DECODE_ERROR_CODES = [
  'BASE64_EMPTY_INPUT',
  'BASE64_WHITESPACE_NOT_ALLOWED',
  'BASE64_INVALID_CHARACTER',
  'BASE64_MIXED_ALPHABET',
  'BASE64_INVALID_PADDING',
  'BASE64_MISSING_PADDING',
  'BASE64_INVALID_LENGTH',
  'OUTPUT_TOO_LARGE',
] as const;

export const BASE64_DECODE_INFO_CODES = [
  'BASE64_NON_CANONICAL_PADDING',
  'BASE64_BINARY_OUTPUT',
] as const;

export const engine: Engine<Base64DecodeOptions | undefined> = (input, options, ctx) =>
  decodeBase64Strict(input, options ?? {}, ctx);
