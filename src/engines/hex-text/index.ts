import type { Engine } from '../../workspace/contracts';
import { decodeDigits, encodeDigits, HEX, type DecodeDigitsOptions } from '../bytes-shared';

export interface HexTextOptions extends DecodeDigitsOptions {
  /** No automatic choice: words such as "face" or "added" are also valid hex. */
  direction?: 'to-text' | 'to-hex';
  separator?: 'space' | 'none';
  uppercase?: boolean;
}

export const HEX_TEXT_CODES = [
  'BYTES_INVALID_DIGIT',
  'BYTES_NO_DIGITS',
  'BYTES_INCOMPLETE_GROUP',
  'BYTES_INVALID_UTF8',
  'BYTES_REPLACED',
  'INPUT_INVALID_UNICODE',
  'OUTPUT_TOO_LARGE',
] as const;

export const engine: Engine<HexTextOptions | undefined> = (input, options, ctx) =>
  options?.direction === 'to-hex'
    ? encodeDigits(input, HEX, { separator: options.separator, uppercase: options.uppercase }, ctx)
    : decodeDigits(input, HEX, { invalid: options?.invalid }, ctx);
