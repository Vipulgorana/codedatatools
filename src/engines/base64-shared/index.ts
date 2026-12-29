import { formatBytes } from '../../workspace/format';
import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { firstLoneSurrogateOffset } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';

export const BASE64_ENCODE_HARD_BYTES = 50_000_000;
export const BASE64_ENCODE_MAX_OUTPUT_BYTES = 200_000_000;
export const BASE64_DECODE_HARD_BYTES = 50_000_000;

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
          message: `The input is larger than the ${formatBytes(BASE64_ENCODE_HARD_BYTES)} limit.`,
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
          message: `The result would be larger than ${formatBytes(BASE64_ENCODE_MAX_OUTPUT_BYTES)}.`,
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
          'The text contains half of a character (an unpaired surrogate), often because it was cut in the middle of an emoji.',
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
            'There is a space or line break in the Base64. Turn on "Ignore whitespace" to skip these.',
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
              'There are too many = signs. Base64 ends with two at most.',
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
            'There is more text after an = sign. It can only stand at the end, so these may be two values joined together.',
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
            `${JSON.stringify(ch)} is not a Base64 character.`,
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
              'The text uses both + or / and - or _. A Base64 value has only one of the two pairs.',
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
              `${JSON.stringify(input[i])} belongs to URL-safe Base64. Turn on "Detect URL-safe" to read it.`,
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
              'The text uses both + or / and - or _. A Base64 value has only one of the two pairs.',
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
            ? 'There are only = signs, so there is nothing to decode.'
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
          'One character is left over at the end, so part of the Base64 is missing.',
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
          'The number of = signs does not fit the length. Characters may be missing before them.',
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
          'The = signs at the end are missing. Add them, or turn on "Detect URL-safe".',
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
          `The decoded data would be larger than the ${formatBytes(BASE64_DECODE_HARD_BYTES)} limit.`,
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
        'The last character carries a few extra bits that belong to no byte. They were ignored.',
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
      message: `This is not text but a file of ${bytes.length.toLocaleString('en-US')} bytes, so there is nothing to show here. Use Download to save it.`,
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
