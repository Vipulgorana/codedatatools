import type { Engine } from '../../workspace/contracts';
import {
  BINARY,
  decodeDigits,
  encodeDigits,
  looksLikeDigits,
  type DecodeDigitsOptions,
} from '../bytes-shared';

export interface BinaryTextOptions extends DecodeDigitsOptions {
  direction?: 'auto' | 'to-text' | 'to-binary';
  separator?: 'space' | 'none';
}

export const BINARY_TEXT_CODES = [
  'BYTES_INVALID_DIGIT',
  'BYTES_NO_DIGITS',
  'BYTES_INCOMPLETE_GROUP',
  'BYTES_INVALID_UTF8',
  'BYTES_REPLACED',
  'BYTES_SEVEN_BIT_GROUPS',
  'INPUT_INVALID_UNICODE',
  'OUTPUT_TOO_LARGE',
] as const;

/** Translates text to binary or back. "auto" reads input made only of 0, 1 and separators as binary. */
export const engine: Engine<BinaryTextOptions | undefined> = (input, options, ctx) => {
  const direction = options?.direction ?? 'auto';
  const toText =
    direction === 'to-text' || (direction === 'auto' && looksLikeDigits(input, BINARY));
  return toText
    ? decodeDigits(input, BINARY, { invalid: options?.invalid }, ctx)
    : encodeDigits(input, BINARY, { separator: options?.separator }, ctx);
};
