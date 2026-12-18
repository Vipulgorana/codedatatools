import type { Engine } from '../../workspace/contracts';
import { encodeBase64Text, type Base64EncodeOptions } from '../base64-shared';

export type { Base64Alphabet, Base64EncodeOptions } from '../base64-shared';

export const BASE64_ENCODE_ERROR_CODES = [
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
  'OUTPUT_TOO_LARGE',
] as const;

export const engine: Engine<Base64EncodeOptions | undefined> = (input, options, ctx) =>
  encodeBase64Text(input, options ?? {}, ctx);
