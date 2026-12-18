import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { textLocation } from '../json-shared/location';

export const BASE64_ENCODE_HARD_BYTES = 10 * 1024 * 1024;
export const BASE64_ENCODE_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;
export const BASE64_DECODE_HARD_BYTES = 20 * 1024 * 1024;

export type Base64Alphabet = 'standard' | 'url-safe';

export interface Base64EncodeOptions {
  alphabet?: Base64Alphabet;
  padding?: boolean;
  lineWrap?: boolean;
  binaryBytes?: Uint8Array;
}

export interface Base64DecodeOptions {
  autoDetectUrlSafe?: boolean;
  ignoreWhitespace?: boolean;
}

export interface Base64BinaryPayload {
  isBinary: boolean;
  bytes: Uint8Array;
  outputByteLength: number;
}

const STD_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const URL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LINE_WRAP_WIDTH = 76;

const DECODE_TABLE = new Int16Array(128).fill(-1);
for (let i = 0; i < 26; i++) {
  DECODE_TABLE[65 + i] = i; // A-Z
  DECODE_TABLE[97 + i] = 26 + i; // a-z
}
for (let i = 0; i < 10; i++) {
  DECODE_TABLE[48 + i] = 52 + i; // 0-9
}
DECODE_TABLE[43] = 62; // '+'
DECODE_TABLE[47] = 63; // '/'
DECODE_TABLE[45] = 62; // '-'
DECODE_TABLE[95] = 63; // '_'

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

/** Returns UTF-16 offset of the first unpaired surrogate, or -1 when input is valid UTF-16. */
export function firstLoneSurrogateOffset(input: string): number {
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = input.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        i++;
      } else {
        return i;
      }
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return i;
    }
  }
  return -1;
}

function wrapLines(raw: string, width: number): string {
  if (raw.length <= width) return raw;
  const lines: string[] = [];
  for (let i = 0; i < raw.length; i += width) {
    lines.push(raw.slice(i, i + width));
  }
  return lines.join('\n');
}

/** Pure byte-based RFC 4648 Base64 encoder (standard or Base64URL, optional padding and 76-char wrap). */
export function encodeBase64Bytes(
  bytes: Uint8Array,
  options: Base64EncodeOptions = {},
  ctx?: EngineContext,
): EngineResult {
  if (bytes.length > BASE64_ENCODE_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Input is ${bytes.length.toLocaleString('en-US')} bytes; the Base64 Encoder limit is ${BASE64_ENCODE_HARD_BYTES.toLocaleString('en-US')} bytes (10 MiB).`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const alphabet = options.alphabet === 'url-safe' ? 'url-safe' : 'standard';
  const padding = options.padding !== false;
  const lineWrap = options.lineWrap === true;
  const table = alphabet === 'url-safe' ? URL_CHARS : STD_CHARS;

  const fullTriplets = Math.floor(bytes.length / 3);
  const remainder = bytes.length % 3;
  const rawCharsLen =
    fullTriplets * 4 + (remainder === 0 ? 0 : padding ? 4 : remainder === 1 ? 2 : 3);
  const newlineCount =
    lineWrap && rawCharsLen > LINE_WRAP_WIDTH ? Math.floor((rawCharsLen - 1) / LINE_WRAP_WIDTH) : 0;

  if (rawCharsLen + newlineCount > BASE64_ENCODE_MAX_OUTPUT_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'OUTPUT_TOO_LARGE',
          message: `Encoded Base64 output would exceed the ${BASE64_ENCODE_MAX_OUTPUT_BYTES.toLocaleString('en-US')} byte limit.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const chunks: string[] = [];
  let current = '';
  let nextProgress = 0;

  for (let i = 0; i < fullTriplets * 3; i += 3) {
    if (i >= nextProgress) {
      ctx?.progress(i, bytes.length);
      nextProgress = i + 65536 * 3;
    }
    const a = bytes[i] as number;
    const b = bytes[i + 1] as number;
    const c = bytes[i + 2] as number;
    const n = (a << 16) | (b << 8) | c;
    current +=
      table.charAt((n >> 18) & 63) +
      table.charAt((n >> 12) & 63) +
      table.charAt((n >> 6) & 63) +
      table.charAt(n & 63);
    if (current.length >= 65536) {
      chunks.push(current);
      current = '';
    }
  }

  if (remainder === 1) {
    const a = bytes[bytes.length - 1] as number;
    const n = a << 16;
    current += table.charAt((n >> 18) & 63) + table.charAt((n >> 12) & 63) + (padding ? '==' : '');
  } else if (remainder === 2) {
    const a = bytes[bytes.length - 2] as number;
    const b = bytes[bytes.length - 1] as number;
    const n = (a << 16) | (b << 8);
    current +=
      table.charAt((n >> 18) & 63) +
      table.charAt((n >> 12) & 63) +
      table.charAt((n >> 6) & 63) +
      (padding ? '=' : '');
  }

  if (current.length > 0) chunks.push(current);
  ctx?.progress(bytes.length, bytes.length);

  const raw = chunks.join('');
  const output = lineWrap ? wrapLines(raw, LINE_WRAP_WIDTH) : raw;
  return { ok: true, output, diagnostics: [] };
}

export function encodeBase64Text(
  input: string,
  options: Base64EncodeOptions = {},
  ctx?: EngineContext,
): EngineResult {
  if (options.binaryBytes instanceof Uint8Array) {
    return encodeBase64Bytes(options.binaryBytes, options, ctx);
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
          'Input contains an unpaired UTF-16 surrogate code unit, which cannot be encoded as valid UTF-8.',
        ),
      ],
    };
  }
  const bytes = new TextEncoder().encode(input);
  return encodeBase64Bytes(bytes, options, ctx);
}

/** Strict RFC 4648 Base64 / Base64URL decoder returning UTF-8 text or raw binary byte payload. */
export function decodeBase64Strict(
  input: string,
  options: Base64DecodeOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const autoDetectUrlSafe = options.autoDetectUrlSafe !== false;
  const ignoreWhitespace = options.ignoreWhitespace === true;

  if (input.length === 0) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(input, 0, 'error', 'BASE64_EMPTY_INPUT', 'Enter Base64 text to decode.'),
      ],
    };
  }

  let sextetCount = 0;
  let padCount = 0;
  let sawStandard = false;
  let sawUrlSafe = false;
  let sawPad = false;
  let firstPadOffset = -1;
  let lastDataOffset = -1;

  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d) {
      if (ignoreWhitespace) continue;
      return {
        ok: false,
        diagnostics: [
          diagnosticAt(
            input,
            i,
            'error',
            'BASE64_WHITESPACE_NOT_ALLOWED',
            'Whitespace is not allowed in strict Base64 mode. Enable "Ignore whitespace" in Options for wrapped lines.',
          ),
        ],
      };
    }

    if (code === 0x3d) {
      // '='
      if (!sawPad) {
        sawPad = true;
        firstPadOffset = i;
      }
      padCount++;
      if (padCount > 2) {
        return {
          ok: false,
          diagnostics: [
            diagnosticAt(
              input,
              i,
              'error',
              'BASE64_INVALID_PADDING',
              'Too many "=" padding characters (at most two trailing "=" characters are valid).',
            ),
          ],
        };
      }
      continue;
    }

    if (sawPad) {
      return {
        ok: false,
        diagnostics: [
          diagnosticAt(
            input,
            i,
            'error',
            'BASE64_INVALID_PADDING',
            'Unexpected Base64 data after "=" padding. Padding "=" may only appear at the end.',
          ),
        ],
      };
    }

    if (code >= 128 || (DECODE_TABLE[code] ?? -1) < 0) {
      const ch = input[i] ?? '';
      return {
        ok: false,
        diagnostics: [
          diagnosticAt(
            input,
            i,
            'error',
            'BASE64_INVALID_CHARACTER',
            `Invalid Base64 character ${JSON.stringify(ch)}.`,
          ),
        ],
      };
    }

    if (code === 0x2b || code === 0x2f) {
      if (sawUrlSafe) {
        return {
          ok: false,
          diagnostics: [
            diagnosticAt(
              input,
              i,
              'error',
              'BASE64_MIXED_ALPHABET',
              'Cannot mix standard (+, /) and URL-safe (-, _) Base64 alphabets in one payload.',
            ),
          ],
        };
      }
      sawStandard = true;
    } else if (code === 0x2d || code === 0x5f) {
      if (!autoDetectUrlSafe) {
        return {
          ok: false,
          diagnostics: [
            diagnosticAt(
              input,
              i,
              'error',
              'BASE64_INVALID_CHARACTER',
              `URL-safe Base64 character ${JSON.stringify(input[i])} encountered while URL-safe auto-detection is disabled.`,
            ),
          ],
        };
      }
      if (sawStandard) {
        return {
          ok: false,
          diagnostics: [
            diagnosticAt(
              input,
              i,
              'error',
              'BASE64_MIXED_ALPHABET',
              'Cannot mix standard (+, /) and URL-safe (-, _) Base64 alphabets in one payload.',
            ),
          ],
        };
      }
      sawUrlSafe = true;
    }

    sextetCount++;
    lastDataOffset = i;
  }

  if (sextetCount === 0) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          sawPad ? firstPadOffset : 0,
          'error',
          sawPad ? 'BASE64_INVALID_PADDING' : 'BASE64_EMPTY_INPUT',
          sawPad
            ? 'Input contains only "=" padding with no Base64 data.'
            : 'Enter Base64 text to decode.',
        ),
      ],
    };
  }

  if (sextetCount % 4 === 1) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          lastDataOffset,
          'error',
          'BASE64_INVALID_LENGTH',
          'Invalid Base64 length: a single trailing 6-bit character cannot form a complete 8-bit byte.',
        ),
      ],
    };
  }

  if (padCount > 0 && (sextetCount + padCount) % 4 !== 0) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          firstPadOffset,
          'error',
          'BASE64_INVALID_PADDING',
          'Incorrect "=" padding count for the preceding Base64 data length.',
        ),
      ],
    };
  }

  if (padCount === 0 && sextetCount % 4 !== 0 && (sawStandard || !autoDetectUrlSafe)) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          lastDataOffset,
          'error',
          'BASE64_MISSING_PADDING',
          'Missing trailing "=" padding required for strict standard Base64.',
        ),
      ],
    };
  }

  const outLen = Math.floor((sextetCount * 3) / 4);
  if (outLen > BASE64_DECODE_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        diagnosticAt(
          input,
          0,
          'error',
          'OUTPUT_TOO_LARGE',
          `Decoded output (${outLen.toLocaleString('en-US')} bytes) exceeds the ${BASE64_DECODE_HARD_BYTES.toLocaleString('en-US')} byte limit.`,
        ),
      ],
    };
  }

  const bytes = new Uint8Array(outLen);
  let outPos = 0;
  let acc = 0;
  let accBits = 0;
  let nextProgress = 0;
  let nonCanonicalOffset = -1;
  let seenData = 0;

  for (let i = 0; i < input.length; i++) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }
    const code = input.charCodeAt(i);
    if (
      (ignoreWhitespace && (code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d)) ||
      code === 0x3d
    ) {
      continue;
    }
    const val = DECODE_TABLE[code] as number;
    seenData++;
    acc = (acc << 6) | val;
    accBits += 6;
    if (accBits >= 8) {
      accBits -= 8;
      bytes[outPos++] = (acc >> accBits) & 0xff;
      acc &= (1 << accBits) - 1;
    }
    if (seenData === sextetCount && accBits > 0 && acc !== 0) {
      nonCanonicalOffset = i;
    }
  }
  ctx?.progress(input.length, input.length);

  const diagnostics: Diagnostic[] = [];
  if (nonCanonicalOffset >= 0) {
    diagnostics.push(
      diagnosticAt(
        input,
        nonCanonicalOffset,
        'warning',
        'BASE64_NON_CANONICAL_PADDING',
        'Trailing unused bits before padding are non-zero (non-canonical RFC 4648 encoding). Decoded full bytes literally.',
      ),
    );
  }

  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const data: Base64BinaryPayload = {
      isBinary: false,
      bytes,
      outputByteLength: bytes.length,
    };
    return { ok: true, output: text, data, diagnostics };
  } catch {
    diagnostics.push({
      severity: 'info',
      code: 'BASE64_BINARY_OUTPUT',
      message: `Decoded ${bytes.length.toLocaleString('en-US')} binary bytes (not valid UTF-8 text). Preview and image rendering are disabled for security; use Download to save raw bytes.`,
      line: 1,
      column: 1,
      offset: 0,
    });
    const data: Base64BinaryPayload = {
      isBinary: true,
      bytes,
      outputByteLength: bytes.length,
    };
    return { ok: true, output: '', data, diagnostics };
  }
}
