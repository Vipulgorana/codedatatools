import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { firstInvalidUtf8Offset } from '../../workspace/files';
import { firstLoneSurrogateOffset, utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';

export const URL_ENCODE_HARD_BYTES = 5 * 1024 * 1024;
export const URL_DECODE_HARD_BYTES = 20 * 1024 * 1024;
export const URL_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

export type UrlEncodeMode = 'component' | 'full';

export interface UrlEncodeOptions {
  mode?: UrlEncodeMode;
  plusForSpace?: boolean;
}

export interface UrlDecodeOptions {
  plusForSpace?: boolean;
}

function diagnosticAt(
  input: string,
  offset: number,
  severity: Diagnostic['severity'],
  code: string,
  message: string,
): Diagnostic {
  const loc = textLocation(input, offset);
  return { severity, code, message, ...loc };
}

function hexValue(code: number): number {
  if (code >= 0x30 && code <= 0x39) return code - 0x30;
  if (code >= 0x41 && code <= 0x46) return code - 0x37;
  if (code >= 0x61 && code <= 0x66) return code - 0x57;
  return -1;
}

/** Percent-encodes text in component (`encodeURIComponent`) or full-URL (`encodeURI`) mode. */
export function encodeUrlText(
  input: string,
  options: UrlEncodeOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const inputBytes = utf8ByteLength(input);
  if (inputBytes > URL_ENCODE_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Input is ${inputBytes.toLocaleString('en-US')} bytes; the URL Encoder limit is ${URL_ENCODE_HARD_BYTES.toLocaleString('en-US')} bytes (5 MiB) to bound 3x percent expansion.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const lone = firstLoneSurrogateOffset(input);
  if (lone >= 0) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          lone,
          'error',
          'INPUT_INVALID_UNICODE',
          'Input contains an unpaired UTF-16 surrogate code unit, which cannot be percent-encoded as valid UTF-8.',
        ),
      ],
    };
  }

  const mode: UrlEncodeMode = options.mode === 'full' ? 'full' : 'component';
  const plusForSpace = options.plusForSpace === true;
  ctx?.progress(0, input.length);

  const encodedRaw = mode === 'full' ? encodeURI(input) : encodeURIComponent(input);
  const diagnostics: Diagnostic[] = [];
  let output = encodedRaw;

  if (plusForSpace) {
    if (mode === 'component') {
      output = encodedRaw.replace(/%20/g, '+');
    } else {
      diagnostics.push({
        severity: 'info',
        code: 'URL_FORM_SPACE_COMPONENT_ONLY',
        message:
          'Encoding spaces as "+" applies only in Component mode (application/x-www-form-urlencoded). Full URL mode keeps spaces as %20.',
        line: 1,
        column: 1,
        offset: 0,
      });
    }
  }

  ctx?.progress(input.length, input.length);

  if (output.length > URL_MAX_OUTPUT_BYTES) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          0,
          'error',
          'OUTPUT_TOO_LARGE',
          `Encoded output (${output.length.toLocaleString('en-US')} bytes) exceeds the ${URL_MAX_OUTPUT_BYTES.toLocaleString('en-US')} byte limit.`,
        ),
      ],
    };
  }

  return { ok: true, output, diagnostics };
}

/**
 * Decodes percent-encoded URL text without throwing on malformed % sequences or invalid UTF-8.
 * Converts literal '+' to space only when `plusForSpace` is explicitly enabled.
 */
export function decodeUrlText(
  input: string,
  options: UrlDecodeOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const inputBytes = utf8ByteLength(input);
  if (inputBytes > URL_DECODE_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Input is ${inputBytes.toLocaleString('en-US')} bytes; the URL Decoder limit is ${URL_DECODE_HARD_BYTES.toLocaleString('en-US')} bytes (20 MiB).`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const plusForSpace = options.plusForSpace === true;
  const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
  const chunks: string[] = [];
  let literalStart = 0;
  let i = 0;
  let nextProgress = 0;

  while (i < input.length) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }

    const code = input.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const low = input.charCodeAt(i + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        i += 2;
        continue;
      }
      return {
        ok: false,
        diagnostics: [
          diagnosticAt(
            input,
            i,
            'error',
            'INPUT_INVALID_UNICODE',
            'Input contains an unpaired high UTF-16 surrogate code unit.',
          ),
        ],
      };
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      return {
        ok: false,
        diagnostics: [
          diagnosticAt(
            input,
            i,
            'error',
            'INPUT_INVALID_UNICODE',
            'Input contains an unpaired low UTF-16 surrogate code unit.',
          ),
        ],
      };
    }

    if (plusForSpace && code === 0x2b) {
      if (i > literalStart) chunks.push(input.slice(literalStart, i));
      chunks.push(' ');
      i += 1;
      literalStart = i;
      continue;
    }

    if (code === 0x25) {
      if (i > literalStart) chunks.push(input.slice(literalStart, i));
      const runStart = i;
      const bytes: number[] = [];

      while (i < input.length && input.charCodeAt(i) === 0x25) {
        if (i + 2 >= input.length) {
          return {
            ok: false,
            diagnostics: [
              diagnosticAt(
                input,
                i,
                'error',
                'URL_INVALID_PERCENT',
                'Incomplete percent-escape sequence: expected two hexadecimal digits after "%".',
              ),
            ],
          };
        }
        const hi = hexValue(input.charCodeAt(i + 1));
        const lo = hexValue(input.charCodeAt(i + 2));
        if (hi < 0 || lo < 0) {
          return {
            ok: false,
            diagnostics: [
              diagnosticAt(
                input,
                i,
                'error',
                'URL_INVALID_PERCENT',
                `Invalid percent-escape sequence ${JSON.stringify(input.slice(i, i + 3))}: expected hexadecimal digits 0-9 or A-F.`,
              ),
            ],
          };
        }
        bytes.push((hi << 4) | lo);
        i += 3;
      }

      const rawRun = new Uint8Array(bytes);
      try {
        chunks.push(utf8Decoder.decode(rawRun));
      } catch {
        const badByteIndex = firstInvalidUtf8Offset(rawRun);
        const badOffset = runStart + (badByteIndex >= 0 ? badByteIndex * 3 : 0);
        return {
          ok: false,
          diagnostics: [
            diagnosticAt(
              input,
              badOffset,
              'error',
              'URL_INVALID_UTF8',
              'Percent-encoded bytes do not form valid RFC 3629 UTF-8 text.',
            ),
          ],
        };
      }

      literalStart = i;
      continue;
    }

    i += 1;
  }

  if (literalStart < input.length) chunks.push(input.slice(literalStart));
  ctx?.progress(input.length, input.length);

  const output = chunks.join('');
  const diagnostics: Diagnostic[] = [];
  const doubleMatch = /%[0-9A-Fa-f]{2}/.exec(output);
  if (doubleMatch) {
    diagnostics.push({
      severity: 'info',
      code: 'URL_DOUBLE_ENCODING_HINT',
      message: `Decoded output still contains percent-encoded sequences (such as "${doubleMatch[0]}"). Your input may be double-encoded; decode a second time if intended.`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  return { ok: true, output, diagnostics };
}
