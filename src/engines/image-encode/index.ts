import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { firstLoneSurrogateOffset } from '../../workspace/utf8';
import { encodeBase64Bytes } from '../base64-shared';
import { detectImage, SUPPORTED_IMAGES } from '../image-shared';
import { textLocation } from '../json-shared/location';

export type ImageOutput = 'data-uri' | 'base64' | 'html' | 'css';

export interface ImageEncodeOptions {
  format?: ImageOutput;
  /** Raw bytes of an uploaded image; replaces the SVG text input. */
  binaryBytes?: Uint8Array;
}

export const IMAGE_ENCODE_HARD_BYTES = 10 * 1024 * 1024;

export const IMAGE_ENCODE_ERROR_CODES = [
  'IMAGE_NOT_RECOGNIZED',
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
] as const;

/** Encodes image bytes, or SVG source text, as a data URI, plain Base64, HTML or CSS. */
export const engine: Engine<ImageEncodeOptions | undefined> = (input, options, ctx) => {
  const file = options?.binaryBytes;
  const fail = (code: string, message: string, offset = 0) => {
    const diagnostic: Diagnostic = {
      severity: 'error',
      code,
      message,
      ...textLocation(input, offset),
    };
    return { ok: false, diagnostics: [diagnostic] };
  };

  if (!file) {
    const lone = firstLoneSurrogateOffset(input);
    if (lone >= 0)
      return fail(
        'INPUT_INVALID_UNICODE',
        'The SVG code contains an unpaired UTF-16 surrogate, which has no UTF-8 form.',
        lone,
      );
  }
  const bytes = file ?? new TextEncoder().encode(input);
  if (bytes.length > IMAGE_ENCODE_HARD_BYTES)
    return fail(
      'INPUT_TOO_LARGE',
      `The image is larger than the ${formatBytes(IMAGE_ENCODE_HARD_BYTES)} limit.`,
    );
  const info = detectImage(bytes);
  if (!info)
    return fail(
      'IMAGE_NOT_RECOGNIZED',
      file
        ? `This file is not a ${SUPPORTED_IMAGES} image. Use Base64 Encoder for other files.`
        : 'This text is not SVG code. Upload an image file, or paste code that starts with an <svg> element.',
    );

  const encoded = encodeBase64Bytes(bytes, {}, ctx);
  if (!encoded.ok || encoded.output === undefined) return encoded;
  const uri = `data:${info.mime};base64,${encoded.output}`;
  const outputs: Record<ImageOutput, () => string> = {
    'data-uri': () => uri,
    base64: () => encoded.output ?? '',
    html: () => `<img src="${uri}" alt="">`,
    css: () => `background-image: url("${uri}");`,
  };
  return { ok: true, output: outputs[options?.format ?? 'data-uri'](), diagnostics: [] };
};
