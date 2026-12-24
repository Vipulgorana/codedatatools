/**
 * Text ↔ UTF-8 bytes written as binary or hexadecimal digits, for Binary Translator and Hex to
 * Text. Reading accepts the common ways to write bytes and reports the exact place of a problem.
 */
import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { firstInvalidUtf8Offset } from '../../workspace/files';
import { formatBytes } from '../../workspace/format';
import { firstLoneSurrogateOffset } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';

export interface DigitSystem {
  name: 'binary' | 'hex';
  radix: 2 | 16;
  digitsPerByte: 8 | 2;
}
export const BINARY: DigitSystem = { name: 'binary', radix: 2, digitsPerByte: 8 };
export const HEX: DigitSystem = { name: 'hex', radix: 16, digitsPerByte: 2 };

export const BYTES_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

export interface EncodeDigitsOptions {
  separator?: 'space' | 'none' | undefined;
  uppercase?: boolean | undefined;
}
export interface DecodeDigitsOptions {
  /** What to do with bytes that are not valid UTF-8. */
  invalid?: 'error' | 'replace' | undefined;
}

function problem(
  input: string,
  offset: number,
  severity: Diagnostic['severity'],
  code: string,
  message: string,
): Diagnostic {
  return { severity, code, message, ...textLocation(input, offset) };
}
const failure = (diagnostic: Diagnostic): EngineResult => ({
  ok: false,
  diagnostics: [diagnostic],
});

export function encodeDigits(
  input: string,
  system: DigitSystem,
  options: EncodeDigitsOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const lone = firstLoneSurrogateOffset(input);
  if (lone >= 0)
    return failure(
      problem(
        input,
        lone,
        'error',
        'INPUT_INVALID_UNICODE',
        'The text contains half of a character (an unpaired surrogate), which has no bytes in UTF-8.',
      ),
    );
  const bytes = new TextEncoder().encode(input);
  const separator = options.separator === 'none' ? '' : ' ';
  if (bytes.length * (system.digitsPerByte + separator.length) > BYTES_MAX_OUTPUT_BYTES)
    return failure(
      problem(
        input,
        0,
        'error',
        'OUTPUT_TOO_LARGE',
        `The ${system.name} output would be larger than ${formatBytes(BYTES_MAX_OUTPUT_BYTES)}. Convert the text in smaller parts.`,
      ),
    );
  const table = Array.from({ length: 256 }, (_, b) => {
    const digits = b.toString(system.radix).padStart(system.digitsPerByte, '0');
    return options.uppercase ? digits.toUpperCase() : digits;
  });
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    ctx?.progress(i, bytes.length);
    chunks.push(Array.from(bytes.subarray(i, i + 8192), (b) => table[b]).join(separator));
  }
  return { ok: true, output: chunks.join(separator), diagnostics: [] };
}

const digitValue = (code: number, system: DigitSystem): number => {
  let value = -1;
  if (code >= 48 && code <= 57) value = code - 48;
  else if (code >= 65 && code <= 70) value = code - 55;
  else if (code >= 97 && code <= 102) value = code - 87;
  return value < system.radix ? value : -1;
};

/** Whitespace (including the no-break space that web pages add) and , ; : - _ | between bytes. */
const isSeparator = (code: number): boolean =>
  code === 32 ||
  (code >= 9 && code <= 13) ||
  code === 0xa0 ||
  code === 44 ||
  code === 59 ||
  code === 58 ||
  code === 45 ||
  code === 95 ||
  code === 124;

/** Length of a prefix such as 0x, 0b or \x at this position, else 0. */
function prefixLength(input: string, at: number, system: DigitSystem): number {
  const lead = input[at];
  const letter = input[at + 1]?.toLowerCase();
  if (system.name === 'binary') return lead === '0' && letter === 'b' ? 2 : 0;
  return (lead === '0' || lead === '\\') && letter === 'x' ? 2 : 0;
}

/**
 * Calls `visit` for each run of digits, without building a list: 10 MiB can hold millions of runs.
 * Returns the offset of the first unexpected character, or -1.
 */
function visitGroups(
  input: string,
  system: DigitSystem,
  visit: (start: number, end: number) => void,
): number {
  let start = -1;
  const close = (end: number) => {
    if (start >= 0) visit(start, end);
    start = -1;
  };
  for (let i = 0; i < input.length; i++) {
    const prefix = prefixLength(input, i, system);
    if (prefix > 0) {
      close(i);
      i += prefix - 1;
    } else if (digitValue(input.charCodeAt(i), system) >= 0) {
      if (start < 0) start = i;
    } else if (isSeparator(input.charCodeAt(i))) {
      close(i);
    } else return i;
  }
  close(input.length);
  return -1;
}

/** True when the input is nothing but digits, separators and prefixes, and holds a whole byte. */
export function looksLikeDigits(input: string, system: DigitSystem): boolean {
  let digits = 0;
  for (let i = 0; i < input.length; i++) {
    const prefix = prefixLength(input, i, system);
    if (prefix > 0) i += prefix - 1;
    else if (digitValue(input.charCodeAt(i), system) >= 0) digits++;
    else if (!isSeparator(input.charCodeAt(i))) return false;
  }
  return digits >= system.digitsPerByte - (system.name === 'binary' ? 1 : 0);
}

export function decodeDigits(
  input: string,
  system: DigitSystem,
  options: DecodeDigitsOptions = {},
  ctx?: EngineContext,
): EngineResult {
  let digits = 0;
  let firstGroup = -1;
  // Seven-bit ASCII is often written without the leading zero, always for the whole text.
  let sevenBit = system.name === 'binary';
  let partial: readonly [start: number, length: number] | undefined;
  const unexpected = visitGroups(input, system, (start, end) => {
    if (firstGroup < 0) firstGroup = start;
    digits += end - start;
    if (end - start !== 7) sevenBit = false;
    if (!partial && (end - start) % system.digitsPerByte !== 0) partial = [start, end - start];
  });
  if (unexpected >= 0) {
    const char = String.fromCodePoint(input.codePointAt(unexpected) ?? 0);
    return failure(
      problem(
        input,
        unexpected,
        'error',
        'BYTES_INVALID_DIGIT',
        `${JSON.stringify(char)} is not a ${system.name} digit.`,
      ),
    );
  }
  if (firstGroup < 0)
    return failure(
      problem(input, 0, 'error', 'BYTES_NO_DIGITS', `The input has no ${system.name} digits.`),
    );
  if (partial && !sevenBit) {
    const [start, length] = partial;
    return failure(
      problem(
        input,
        start,
        'error',
        'BYTES_INCOMPLETE_GROUP',
        `This group has ${length.toLocaleString('en-US')} digit${length === 1 ? '' : 's'}. Each byte needs ${system.digitsPerByte}, so the length must be a multiple of ${system.digitsPerByte}.`,
      ),
    );
  }

  const width = sevenBit ? 7 : system.digitsPerByte;
  const bytes = new Uint8Array(digits / width);
  let n = 0;
  let nextProgress = 0;
  visitGroups(input, system, (start, end) => {
    if (start >= nextProgress) {
      ctx?.progress(start, input.length);
      nextProgress = start + 262_144;
    }
    for (let i = start; i < end; i += width) {
      let value = 0;
      for (let k = 0; k < width; k++)
        value = value * system.radix + digitValue(input.charCodeAt(i + k), system);
      bytes[n++] = value;
    }
  });

  const diagnostics: Diagnostic[] = [];
  if (sevenBit)
    diagnostics.push(
      problem(
        input,
        firstGroup,
        'warning',
        'BYTES_SEVEN_BIT_GROUPS',
        'Every group has 7 digits, so each one was read as an ASCII character without its leading zero.',
      ),
    );
  const bad = firstInvalidUtf8Offset(bytes);
  if (bad >= 0) {
    let left = bad;
    let offset = 0;
    visitGroups(input, system, (start, end) => {
      const size = (end - start) / width;
      if (left >= 0 && left < size) offset = start + left * width;
      left -= size;
    });
    const hex = `0x${(bytes[bad] ?? 0).toString(16).toUpperCase().padStart(2, '0')}`;
    if (options.invalid !== 'replace')
      return failure(
        problem(
          input,
          offset,
          'error',
          'BYTES_INVALID_UTF8',
          `Byte ${(bad + 1).toLocaleString('en-US')} (${hex}) is not valid UTF-8 here, so the bytes are not UTF-8 text or some are missing. To see the rest, choose "Replace with �" under Invalid bytes.`,
        ),
      );
    diagnostics.push(
      problem(
        input,
        offset,
        'warning',
        'BYTES_REPLACED',
        `Some bytes are not valid UTF-8 and are shown as �. The first is byte ${(bad + 1).toLocaleString('en-US')} (${hex}).`,
      ),
    );
  }
  // ignoreBOM keeps a byte order mark, so that converting back gives the same bytes.
  const output = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
  return { ok: true, output, diagnostics };
}
