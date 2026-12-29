import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { hiddenProblem } from './hidden';
import { textLocation } from './location';

type Phase = 'value' | 'key' | 'colon' | 'separator';
interface Frame {
  close: '}' | ']';
  phase: Phase;
  comma: number;
  hasItems: boolean;
  keys?: Set<string>;
}

export const JSON_SYNTAX_ERROR_CODES = [
  'JSON_UNEXPECTED_CHARACTER',
  'JSON_UNEXPECTED_END',
  'JSON_TRAILING_COMMA',
  'JSON_MISSING_COMMA',
  'JSON_MISSING_COLON',
  'JSON_EXPECTED_KEY',
  'JSON_INVALID_NUMBER',
  'JSON_INVALID_ESCAPE',
  'JSON_CONTROL_CHARACTER_IN_STRING',
  'JSON_UNTERMINATED_STRING',
  'JSON_COMMENT_NOT_ALLOWED',
  'JSON_TRAILING_CONTENT',
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_DEEP',
] as const;

export const JSON_WARNING_CODES = ['JSON_DUPLICATE_KEY'] as const;

export type JsonScanConfig =
  | { mode: 'minify'; maxDepth?: number }
  | { mode: 'format'; indentUnit: string; maxDepth: number; maxOutputBytes: number }
  | { mode: 'validate'; maxDepth?: number };

const NUMBER_RE = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[Ee][+-]?[0-9]+)?/y;
const ESCAPE_HEX_RE = /^[0-9a-fA-F]{4}$/;

/**
 * Shared single-pass RFC 8259 token scanner (lossless: never parses numbers or values into JS
 * runtime types, never reorders or drops duplicate member names).
 */
export function scanJson(input: string, config: JsonScanConfig, ctx?: EngineContext): EngineResult {
  const isFormat = config.mode === 'format';
  const isValidate = config.mode === 'validate';
  const maxDepth = config.maxDepth ?? 100_000;
  const maxOutputBytes = isFormat ? config.maxOutputBytes : Infinity;
  const indentUnit = isFormat ? config.indentUnit : '';
  const indents: string[] = [''];

  const frames: Frame[] = [];
  const hadBom = input.charCodeAt(0) === 0xfeff;
  let i = hadBom ? 1 : 0;
  let segment = i;
  const chunks: string[] = [];
  let outputBytes = 0;
  let complete = false;
  let trailingNewline = false;
  let nextProgress = 0;
  let duplicate = -1;
  let duplicateCount = 0;
  let maxDepthSeen = 0;
  let rootType: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null' | undefined;
  const counts = { objects: 0, arrays: 0, keys: 0, strings: 0, numbers: 0, booleans: 0, nulls: 0 };

  function indentFor(depth: number): string {
    let s = indents[depth];
    if (s === undefined) {
      s = indentUnit.repeat(depth);
      indents[depth] = s;
    }
    return s;
  }

  /** Joined now and then, because an array cannot hold the pieces of a very large result. */
  function add(piece: string): void {
    if (chunks.push(piece) >= 1_000_000) chunks.splice(0, chunks.length, chunks.join(''));
  }

  const location = (offset: number) => textLocation(input, offset);

  function fail(code: string, message: string, offset = i, fix?: Diagnostic['fix']): EngineResult {
    const hidden = fix
      ? null
      : hiddenProblem(input, offset, code === 'JSON_CONTROL_CHARACTER_IN_STRING');
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code,
          message,
          ...location(offset),
          ...(fix && { fix }),
          ...hidden,
        },
      ],
    };
  }

  function emitAscii(s: string, offset: number): boolean {
    if (outputBytes + s.length > maxOutputBytes) return false;
    outputBytes += s.length;
    add(s);
    void offset;
    return true;
  }

  function emitSlice(from: number, to: number, utf8Bytes: number): boolean {
    if (outputBytes + utf8Bytes > maxOutputBytes) return false;
    outputBytes += utf8Bytes;
    add(input.slice(from, to));
    return true;
  }

  const outputLimitMsg = () =>
    `The result would be larger than ${formatBytes(maxOutputBytes)}. Split the document into smaller files.`;

  while (i < input.length) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }
    const c = input.charAt(i);
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') {
      if (!isFormat && !isValidate && i > segment) add(input.slice(segment, i));
      do {
        if (complete && (input.charAt(i) === '\r' || input.charAt(i) === '\n')) {
          trailingNewline = true;
        }
        i++;
      } while (i < input.length && ' \t\r\n'.includes(input.charAt(i)));
      if (!isFormat && !isValidate) segment = i;
      continue;
    }
    const frame = frames.at(-1);
    if (!frame && complete)
      return fail(
        'JSON_TRAILING_CONTENT',
        trailingNewline && (c === '{' || c === '[')
          ? 'Expected one JSON value. This looks like several values, one after the other.'
          : 'Expected one JSON value. More follows after the first one.',
      );
    if (c === '/' && (input[i + 1] === '/' || input[i + 1] === '*'))
      return fail('JSON_COMMENT_NOT_ALLOWED', 'Remove the comment. JSON does not allow comments.');
    if (frame && c === frame.close && frame.phase !== 'colon') {
      if (frame.comma >= 0 && frame.phase !== 'separator')
        return fail('JSON_TRAILING_COMMA', 'Remove the trailing comma.', frame.comma, {
          label: 'Remove trailing comma',
          edits: [{ from: frame.comma, to: frame.comma + 1, insert: '' }],
        });
      if (frame.phase === 'value' && frame.close === '}')
        return fail('JSON_UNEXPECTED_CHARACTER', 'Expected a value before the closing brace.');
      frames.pop();
      if (isFormat) {
        if (frame.hasItems) {
          if (!emitAscii('\n', i) || !emitAscii(indentFor(frames.length), i))
            return fail('OUTPUT_TOO_LARGE', outputLimitMsg(), i);
        }
        if (!emitAscii(c, i)) return fail('OUTPUT_TOO_LARGE', outputLimitMsg(), i);
      }
      i++;
      continue;
    }
    if (frame?.phase === 'separator') {
      if (c !== ',') return fail('JSON_MISSING_COMMA', 'Expected a comma or a closing bracket.');
      frame.comma = i++;
      frame.phase = frame.close === '}' ? 'key' : 'value';
      if (isFormat) {
        if (!emitAscii(',\n', frame.comma) || !emitAscii(indentFor(frames.length), frame.comma))
          return fail('OUTPUT_TOO_LARGE', outputLimitMsg(), frame.comma);
      }
      continue;
    }
    if (frame?.phase === 'colon') {
      if (c !== ':') return fail('JSON_MISSING_COLON', 'Expected a colon after the key.');
      frame.phase = 'value';
      frame.comma = -1;
      if (isFormat && !emitAscii(': ', i)) return fail('OUTPUT_TOO_LARGE', outputLimitMsg(), i);
      i++;
      continue;
    }
    const key = frame?.phase === 'key';
    if (key && c !== '"') return fail('JSON_EXPECTED_KEY', 'Expected a key in double quotes.');

    if (isFormat && frame && !frame.hasItems) {
      frame.hasItems = true;
      if (!emitAscii('\n', i) || !emitAscii(indentFor(frames.length), i))
        return fail('OUTPUT_TOO_LARGE', outputLimitMsg(), i);
    }

    if (frame) frame.phase = key ? 'colon' : 'separator';
    else complete = true;
    const start = i;
    if (c === '"') {
      i++;
      let closed = false;
      let strUtf8Bytes = 2;
      while (i < input.length) {
        const ch = input.charCodeAt(i++);
        if (ch === 34) {
          closed = true;
          break;
        }
        if (ch < 32)
          return fail(
            'JSON_CONTROL_CHARACTER_IN_STRING',
            'A string cannot contain a real line break, tab or other control character. Write \\n or \\t instead.',
            i - 1,
          );
        if (ch === 92) {
          const esc = input.charAt(i++);
          if (esc === 'u') {
            if (!ESCAPE_HEX_RE.test(input.slice(i, i + 4)))
              return fail('JSON_INVALID_ESCAPE', 'Four hex digits must follow \\u.', i - 2);
            i += 4;
            strUtf8Bytes += 6;
          } else if (!esc || !'"\\/bfnrt'.includes(esc))
            return fail(
              'JSON_INVALID_ESCAPE',
              'JSON does not know this escape. After a backslash it allows " \\ / b f n r t and u.',
              i - 2,
            );
          else strUtf8Bytes += 2;
        } else if (ch < 0x80) {
          strUtf8Bytes += 1;
        } else if (ch < 0x800) {
          strUtf8Bytes += 2;
        } else if (ch >= 0xd800 && ch <= 0xdfff) {
          const low = input.charCodeAt(i);
          if (ch > 0xdbff || !(low >= 0xdc00 && low <= 0xdfff))
            return fail(
              'INPUT_INVALID_UNICODE',
              'The string contains half of a character (an unpaired surrogate).',
              i - 1,
            );
          i++;
          strUtf8Bytes += 4;
        } else {
          strUtf8Bytes += 3;
        }
      }
      if (!closed) return fail('JSON_UNTERMINATED_STRING', 'This string has no closing quote.');
      if (isFormat && !emitSlice(start, i, strUtf8Bytes))
        return fail('OUTPUT_TOO_LARGE', outputLimitMsg(), start);
      if (key && frame) {
        if (isValidate) counts.keys++;
        const needsKeyCheck = duplicate < 0 || isValidate;
        if (needsKeyCheck) {
          const name: string = JSON.parse(input.slice(start, i));
          frame.keys ??= new Set();
          if (frame.keys.has(name)) {
            if (duplicate < 0) duplicate = start;
            duplicateCount++;
          } else {
            frame.keys.add(name);
          }
        }
      } else if (isValidate) {
        counts.strings++;
        rootType ??= 'string';
      }
    } else if (c === '{' || c === '[') {
      if (frames.length >= maxDepth)
        return fail(
          'INPUT_TOO_DEEP',
          `The document is nested more than ${maxDepth.toLocaleString('en-US')} levels deep.`,
        );
      if (isValidate) {
        if (c === '{') {
          counts.objects++;
          rootType ??= 'object';
        } else {
          counts.arrays++;
          rootType ??= 'array';
        }
      }
      frames.push({
        close: c === '{' ? '}' : ']',
        phase: c === '{' ? 'key' : 'value',
        comma: -1,
        hasItems: false,
      });
      if (isValidate && frames.length > maxDepthSeen) maxDepthSeen = frames.length;
      if (isFormat && !emitAscii(c, i)) return fail('OUTPUT_TOO_LARGE', outputLimitMsg(), i);
      i++;
    } else if (c === '-' || /[0-9]/.test(c)) {
      NUMBER_RE.lastIndex = i;
      if (!NUMBER_RE.test(input)) return fail('JSON_INVALID_NUMBER', 'Expected a number.');
      i = NUMBER_RE.lastIndex;
      if (/[0-9.EeXxBbOo]/.test(input.charAt(i)))
        return fail(
          'JSON_INVALID_NUMBER',
          'This number is followed by a character that does not belong to it.',
        );
      if (isValidate) {
        counts.numbers++;
        rootType ??= 'number';
      }
      if (isFormat && !emitSlice(start, i, i - start))
        return fail('OUTPUT_TOO_LARGE', outputLimitMsg(), start);
    } else if (c === '+' || c === '.') {
      return fail(
        'JSON_INVALID_NUMBER',
        c === '+'
          ? 'A JSON number cannot start with a plus sign.'
          : 'A JSON number needs a digit before the point, as in 0.5.',
      );
    } else if (input.startsWith('NaN', i) || input.startsWith('Infinity', i)) {
      return fail('JSON_INVALID_NUMBER', 'JSON does not allow NaN or Infinity.');
    } else {
      const literal = c === 't' ? 'true' : c === 'f' ? 'false' : c === 'n' ? 'null' : '';
      if (!literal || !input.startsWith(literal, i))
        return fail('JSON_UNEXPECTED_CHARACTER', 'Expected a value.');
      i += literal.length;
      if (isValidate) {
        if (literal === 'null') {
          counts.nulls++;
          rootType ??= 'null';
        } else {
          counts.booleans++;
          rootType ??= 'boolean';
        }
      }
      if (isFormat && !emitAscii(literal, start))
        return fail('OUTPUT_TOO_LARGE', outputLimitMsg(), start);
    }
  }
  if (frames.length || !complete)
    return fail('JSON_UNEXPECTED_END', 'The text ends before the JSON is complete.');

  const plural = (n: number, noun: string, many = `${noun}s`) =>
    `${n.toLocaleString('en-US')} ${n === 1 ? noun : many}`;
  const contents = [
    [counts.objects, 'object'],
    [counts.arrays, 'array'],
    [counts.keys, 'key'],
    [counts.strings, 'string'],
    [counts.numbers, 'number'],
    [counts.booleans, 'boolean'],
    [counts.nulls, 'null'],
  ].flatMap(([n, noun]) => (n ? [plural(n as number, noun as string)] : []));

  const output = isValidate
    ? [
        'Valid JSON',
        rootType === 'object' || rootType === 'array'
          ? `The document is an ${rootType}, nested ${plural(maxDepthSeen, 'level')} deep, with ${contents.join(', ')}.`
          : `The document is a single value${rootType === 'null' ? ': null' : ` (${rootType ?? 'unknown'})`}.`,
        ...(hadBom ? ['A byte order mark at the start was skipped.'] : []),
        ...(duplicateCount > 0
          ? [
              `Keys used twice in the same object: ${duplicateCount.toLocaleString('en-US')}. Most programs keep only the last one.`,
            ]
          : []),
        'Only the syntax was checked, not the data against a schema.',
      ].join('\n')
    : isFormat
      ? chunks.join('')
      : chunks.length === 0
        ? input.slice(segment)
        : (segment < input.length && chunks.push(input.slice(segment)), chunks.join(''));

  return {
    ok: true,
    output,
    diagnostics:
      duplicate < 0
        ? []
        : [
            {
              severity: 'warning',
              code: 'JSON_DUPLICATE_KEY',
              message: 'This key is used twice in the same object. Both are kept.',
              ...location(duplicate),
            },
          ],
  };
}
