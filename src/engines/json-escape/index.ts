import type { Diagnostic, Engine } from '../../workspace/contracts';
import { textLocation } from '../json-shared/location';

export interface JsonEscapeOptions {
  wrapInQuotes?: boolean;
  escapeNonAscii?: boolean;
  escapeSlash?: boolean;
}

export const JSON_ESCAPE_ERROR_CODES = ['INPUT_TOO_LARGE'] as const;
export const JSON_ESCAPE_WARNING_CODES = ['INPUT_UNPAIRED_SURROGATE'] as const;

const SHORT_ESCAPES: Record<number, string> = {
  0x08: '\\b',
  0x09: '\\t',
  0x0a: '\\n',
  0x0c: '\\f',
  0x0d: '\\r',
  0x22: '\\"',
  0x5c: '\\\\',
};

function hex4(codeUnit: number): string {
  return '\\u' + codeUnit.toString(16).padStart(4, '0');
}

/**
 * Escapes arbitrary UTF-16 text into valid RFC 8259 §7 JSON string content (or a quoted string).
 * Single-pass linear time; never silently normalizes newlines, tabs or spacing.
 */
export const engine: Engine<JsonEscapeOptions | undefined> = (input, options, ctx) => {
  const opts = options ?? {};
  const wrapInQuotes = opts.wrapInQuotes === true;
  const escapeNonAscii = opts.escapeNonAscii === true;
  const escapeSlash = opts.escapeSlash === true;

  const chunks: string[] = wrapInQuotes ? ['"'] : [];
  let segment = 0;
  let nextProgress = 0;
  let surrogateOffset = -1;

  for (let i = 0; i < input.length; i++) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }
    const code = input.charCodeAt(i);
    let escaped: string | undefined;

    const short = SHORT_ESCAPES[code];
    if (short !== undefined) {
      escaped = short;
    } else if (code === 0x2f && escapeSlash) {
      escaped = '\\/';
    } else if (code < 0x20) {
      escaped = hex4(code);
    } else if (code >= 0xd800 && code <= 0xdfff) {
      const low = input.charCodeAt(i + 1);
      if (code <= 0xdbff && low >= 0xdc00 && low <= 0xdfff) {
        if (escapeNonAscii) {
          escaped = hex4(code) + hex4(low);
          if (i > segment) chunks.push(input.slice(segment, i));
          chunks.push(escaped);
          i++;
          segment = i + 1;
          continue;
        }
        i++;
        continue;
      }
      if (surrogateOffset < 0) surrogateOffset = i;
      escaped = hex4(code);
    } else if (escapeNonAscii && code >= 0x80) {
      escaped = hex4(code);
    }

    if (escaped !== undefined) {
      if (i > segment) chunks.push(input.slice(segment, i));
      chunks.push(escaped);
      segment = i + 1;
    }
  }

  if (segment < input.length) chunks.push(input.slice(segment));
  if (wrapInQuotes) chunks.push('"');

  const diagnostics: Diagnostic[] =
    surrogateOffset < 0
      ? []
      : [
          {
            severity: 'warning',
            code: 'INPUT_UNPAIRED_SURROGATE',
            message:
              'The text contains half of a character (an unpaired surrogate). It was written as \\uXXXX, but other programs may refuse it.',
            ...textLocation(input, surrogateOffset),
          },
        ];

  return { ok: true, output: chunks.join(''), diagnostics };
};
