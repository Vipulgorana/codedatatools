import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { decodeBase64Strict, type Base64BinaryPayload } from '../base64-shared';
import { describeImage, detectImage, SUPPORTED_IMAGES, type ImageInfo } from '../image-shared';
import { textLocation } from '../json-shared/location';

export interface Base64ImagePayload extends Base64BinaryPayload {
  image: ImageInfo;
}

export const BASE64_IMAGE_ERROR_CODES = [
  'BASE64_EMPTY_INPUT',
  'BASE64_INVALID_CHARACTER',
  'BASE64_MIXED_ALPHABET',
  'BASE64_INVALID_PADDING',
  'BASE64_INVALID_LENGTH',
  'DATA_URI_INCOMPLETE',
  'DATA_URI_NOT_BASE64',
  'IMAGE_NOT_RECOGNIZED',
  'OUTPUT_TOO_LARGE',
] as const;

export const BASE64_IMAGE_WARNING_CODES = [
  'BASE64_NON_CANONICAL_PADDING',
  'BASE64_PADDING_ADDED',
  'IMAGE_TYPE_MISMATCH',
  'MORE_THAN_ONE_IMAGE',
] as const;

const MIME_ALIASES: Record<string, string> = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
  'image/x-ms-bmp': 'image/bmp',
  'image/vnd.microsoft.icon': 'image/x-icon',
  'image/svg': 'image/svg+xml',
};

/** The longest media type and parameters accepted between "data:" and the comma. */
const MAX_DATA_URI_HEADER = 256;

interface Payload {
  start: number;
  text: string;
  declaredMime: string | null;
}

/** Ends a value copied out of HTML, CSS or JSON. None of these is a Base64 character. */
function endOfValue(input: string, from: number): number {
  const length = input.slice(from).search(/["'()<>]/);
  return length < 0 ? input.length : from + length;
}

/** Finds the Base64 text in a data URI, an <img> tag, a CSS rule, a quoted string or plain input. */
function findPayload(input: string): Payload | { code: string; message: string; at: number } {
  const uri = input.search(/data:/i);
  if (uri < 0) {
    const first = Math.max(0, input.search(/\S/));
    const quoted = /["']/.test(input.charAt(first));
    const start = quoted ? first + 1 : first;
    return {
      start,
      text: input.slice(start, quoted ? endOfValue(input, start) : undefined),
      declaredMime: null,
    };
  }
  const header = input.slice(uri + 5, uri + 5 + MAX_DATA_URI_HEADER);
  const comma = header.indexOf(',');
  if (comma < 0)
    return {
      code: 'DATA_URI_INCOMPLETE',
      message: 'This data URI has no comma, so it has no image data after the media type.',
      at: uri,
    };
  const meta = header.slice(0, comma);
  if (!/;\s*base64\s*$/i.test(meta))
    return {
      code: 'DATA_URI_NOT_BASE64',
      message:
        'This data URI is not Base64: ";base64" is missing before the comma. Its data is probably percent-encoded text, which URL Decoder can read.',
      at: uri,
    };
  const start = uri + 5 + comma + 1;
  const mime = (meta.split(';')[0] ?? '').trim().toLowerCase();
  return {
    start,
    text: input.slice(start, endOfValue(input, start)),
    declaredMime: mime === '' ? null : (MIME_ALIASES[mime] ?? mime),
  };
}

export const engine: Engine<undefined> = (input, _options, ctx): EngineResult => {
  const at = (offset: number, severity: Diagnostic['severity'], code: string, message: string) => ({
    severity,
    code,
    message,
    ...textLocation(input, offset),
  });
  const payload = findPayload(input);
  if ('code' in payload)
    return { ok: false, diagnostics: [at(payload.at, 'error', payload.code, payload.message)] };

  const { start, declaredMime } = payload;
  const warnings: Diagnostic[] = [];
  let decoded = decodeBase64Strict(payload.text, { ignoreWhitespace: true }, ctx);
  if (decoded.diagnostics[0]?.code === 'BASE64_MISSING_PADDING') {
    const missing = (4 - (payload.text.replace(/\s/g, '').length % 4)) % 4;
    decoded = decodeBase64Strict(
      payload.text + '='.repeat(missing),
      { ignoreWhitespace: true },
      ctx,
    );
    warnings.push(
      at(
        start + payload.text.trimEnd().length,
        'warning',
        'BASE64_PADDING_ADDED',
        'The "=" padding at the end was missing and has been added. Check that the end of the data was not cut off.',
      ),
    );
  }
  if (!decoded.ok)
    return {
      ok: false,
      diagnostics: decoded.diagnostics.map((d) =>
        at(start + d.offset, d.severity, d.code, d.message),
      ),
    };
  for (const d of decoded.diagnostics)
    if (d.severity === 'warning')
      warnings.push(at(start + d.offset, d.severity, d.code, d.message));

  const { bytes } = decoded.data as Base64BinaryPayload;
  const image = detectImage(bytes);
  if (!image)
    return {
      ok: false,
      diagnostics: [
        at(
          start,
          'error',
          'IMAGE_NOT_RECOGNIZED',
          `The Base64 is valid, but its ${formatBytes(bytes.length)} are not a ${SUPPORTED_IMAGES} image. Use Base64 Decoder to save them as a file.`,
        ),
      ],
    };
  if (declaredMime !== null && declaredMime !== image.mime)
    warnings.push(
      at(
        start,
        'warning',
        'IMAGE_TYPE_MISMATCH',
        `The data URI says ${JSON.stringify(declaredMime)}, but the data is a ${image.label} image. The preview and the download use the real type.`,
      ),
    );
  const next = input.slice(start + payload.text.length).search(/data:image\//i);
  if (next >= 0)
    warnings.push(
      at(
        start + payload.text.length + next,
        'warning',
        'MORE_THAN_ONE_IMAGE',
        'The input contains another image. Only the first one was converted.',
      ),
    );

  const data: Base64ImagePayload = {
    isBinary: true,
    bytes,
    outputByteLength: bytes.length,
    image,
  };
  return {
    ok: true,
    output: `${describeImage(image)}, ${formatBytes(bytes.length)}`,
    data,
    diagnostics: warnings,
  };
};
