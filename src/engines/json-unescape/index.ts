import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { textLocation } from '../json-shared/location';

export type JsonUnescapeMode = 'auto' | 'quoted' | 'body';

export interface JsonUnescapeOptions {
  inputMode?: JsonUnescapeMode;
}

export const JSON_UNESCAPE_ERROR_CODES = [
  'JSON_CONTROL_CHARACTER_IN_STRING',
  'JSON_INVALID_ESCAPE',
  'JSON_UNESCAPED_QUOTE',
  'JSON_UNTERMINATED_STRING',
  'JSON_EXPECTED_QUOTED_STRING',
  'JSON_TRAILING_CONTENT',
  'INPUT_TOO_LARGE',
] as const;

export const JSON_UNESCAPE_WARNING_CODES = ['INPUT_UNPAIRED_SURROGATE'] as const;

const ESCAPE_HEX_RE = /^[0-9a-fA-F]{4}$/;
const SIMPLE_UNESCAPES: Record<string, string> = {
  '"': '"',
  '\\': '\\',
  '/': '/',
  b: '\b',
  f: '\f',
  n: '\n',
  r: '\r',
  t: '\t',
};

/**
 * Decodes an RFC 8259 §7 JSON string literal (either wrapped in `"..."` or an unquoted string body).
 * Single-pass, never uses eval or Function, and fails on malformed escapes or unescaped quotes.
 */
export const engine: Engine<JsonUnescapeOptions | undefined> = (input, options, ctx) => {
  const mode: JsonUnescapeMode = options?.inputMode ?? 'auto';
  const expectQuoted = mode === 'quoted' || (mode === 'auto' && input.startsWith('"'));

  const fail = (code: string, message: string, offset: number): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, ...textLocation(input, offset) }],
  });

  let i = 0;
  if (expectQuoted) {
    if (!input.startsWith('"')) {
      return fail(
        'JSON_EXPECTED_QUOTED_STRING',
        'Quoted mode requires input starting with a double quote (").',
        0,
      );
    }
    i = 1;
  }

  let segment = i;
  const chunks: string[] = [];
  let nextProgress = 0;
  let surrogateOffset = -1;
  let closedQuote = false;

  while (i < input.length) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }
    const ch = input.charCodeAt(i);
    if (ch === 34) {
      if (!expectQuoted) {
        return fail(
          'JSON_UNESCAPED_QUOTE',
          'Unescaped " inside JSON string body. Escape literal quotes as \\" or wrap the string in quotes.',
          i,
        );
      }
      if (i > segment) chunks.push(input.slice(segment, i));
      closedQuote = true;
      i++;
      segment = i;
      break;
    }
    if (ch < 32) {
      return fail(
        'JSON_CONTROL_CHARACTER_IN_STRING',
        'Unescaped control character in JSON string literal. Use \\n, \\t or \\u00XX escapes.',
        i,
      );
    }
    if (ch === 92) {
      if (i > segment) chunks.push(input.slice(segment, i));
      const escPos = i;
      i++;
      if (i >= input.length) {
        return fail('JSON_INVALID_ESCAPE', 'Incomplete escape sequence at end of input.', escPos);
      }
      const esc = input.charAt(i++);
      const simple = SIMPLE_UNESCAPES[esc];
      if (simple !== undefined) {
        chunks.push(simple);
        segment = i;
        continue;
      }
      if (esc === 'u') {
        const hex = input.slice(i, i + 4);
        if (!ESCAPE_HEX_RE.test(hex)) {
          return fail('JSON_INVALID_ESCAPE', 'Expected four hexadecimal digits after \\u.', escPos);
        }
        const unit = Number.parseInt(hex, 16);
        i += 4;
        if (unit >= 0xd800 && unit <= 0xdbff) {
          if (
            input.charAt(i) === '\\' &&
            input.charAt(i + 1) === 'u' &&
            ESCAPE_HEX_RE.test(input.slice(i + 2, i + 6))
          ) {
            const low = Number.parseInt(input.slice(i + 2, i + 6), 16);
            if (low >= 0xdc00 && low <= 0xdfff) {
              chunks.push(String.fromCharCode(unit, low));
              i += 6;
              segment = i;
              continue;
            }
          }
          if (surrogateOffset < 0) surrogateOffset = escPos;
        } else if (unit >= 0xdc00 && unit <= 0xdfff) {
          if (surrogateOffset < 0) surrogateOffset = escPos;
        }
        chunks.push(String.fromCharCode(unit));
        segment = i;
        continue;
      }
      return fail('JSON_INVALID_ESCAPE', `Invalid JSON escape sequence "\\${esc}".`, escPos);
    }
    if (ch >= 0xd800 && ch <= 0xdfff) {
      const low = input.charCodeAt(i + 1);
      if (ch <= 0xdbff && low >= 0xdc00 && low <= 0xdfff) {
        i += 2;
      } else {
        if (surrogateOffset < 0) surrogateOffset = i;
        i++;
      }
      continue;
    }
    i++;
  }

  if (expectQuoted) {
    if (!closedQuote) {
      return fail('JSON_UNTERMINATED_STRING', 'Missing closing " for quoted JSON string.', i);
    }
    if (i < input.length) {
      return fail(
        'JSON_TRAILING_CONTENT',
        'Unexpected characters after closing ". Only one JSON string value is accepted.',
        i,
      );
    }
  } else if (segment < input.length) {
    chunks.push(input.slice(segment));
  }

  const diagnostics: Diagnostic[] =
    surrogateOffset < 0
      ? []
      : [
          {
            severity: 'warning',
            code: 'INPUT_UNPAIRED_SURROGATE',
            message:
              'Input decoded to an unpaired UTF-16 surrogate. Strict UTF-8 interchange forbids lone surrogates.',
            ...textLocation(input, surrogateOffset),
          },
        ];

  return { ok: true, output: chunks.join(''), diagnostics };
};
