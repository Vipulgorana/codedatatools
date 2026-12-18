import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { textLocation } from '../json-shared/location';
import { getWhatwgEntities } from './whatwg-entities';

export const HTML_ENTITY_HARD_BYTES = 10 * 1024 * 1024;
export const HTML_ENTITY_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;

export type HtmlEncodeMode = 'minimal' | 'non-ascii-numeric' | 'named';

export interface HtmlEntityEncodeOptions {
  mode?: HtmlEncodeMode;
  numericFormat?: 'decimal' | 'hex';
}

export interface HtmlEntityDecodeOptions {
  attributeContext?: boolean;
}

// WHATWG HTML Living Standard §13.2.5.80 Numeric character reference replacement table (0x80–0x9F).
const WIN1252_REPLACEMENTS: Record<number, number> = {
  0x80: 0x20ac,
  0x82: 0x201a,
  0x83: 0x0192,
  0x84: 0x201e,
  0x85: 0x2026,
  0x86: 0x2020,
  0x87: 0x2021,
  0x88: 0x02c6,
  0x89: 0x2030,
  0x8a: 0x0160,
  0x8b: 0x2039,
  0x8c: 0x0152,
  0x8e: 0x017d,
  0x91: 0x2018,
  0x92: 0x2019,
  0x93: 0x201c,
  0x94: 0x201d,
  0x95: 0x2022,
  0x96: 0x2013,
  0x97: 0x2014,
  0x98: 0x02dc,
  0x99: 0x2122,
  0x9a: 0x0161,
  0x9b: 0x203a,
  0x9c: 0x0153,
  0x9e: 0x017e,
  0x9f: 0x0178,
};

const MINIMAL_NAMED: Record<number, string> = {
  0x26: '&amp;',
  0x3c: '&lt;',
  0x3e: '&gt;',
  0x22: '&quot;',
  0x27: '&#39;',
};

function isAsciiAlnum(code: number): boolean {
  return (
    (code >= 0x30 && code <= 0x39) ||
    (code >= 0x41 && code <= 0x5a) ||
    (code >= 0x61 && code <= 0x7a)
  );
}

function isAsciiHex(code: number): boolean {
  return (
    (code >= 0x30 && code <= 0x39) ||
    (code >= 0x41 && code <= 0x46) ||
    (code >= 0x61 && code <= 0x66)
  );
}

function isAsciiDigit(code: number): boolean {
  return code >= 0x30 && code <= 0x39;
}

function formatNumericRef(cp: number, hex: boolean): string {
  return hex ? `&#x${cp.toString(16)};` : `&#${cp};`;
}

function pushInfoLimited(
  diagnostics: Diagnostic[],
  input: string,
  offset: number,
  code: string,
  message: string,
): void {
  if (diagnostics.length >= 25) return;
  const loc = textLocation(input, offset);
  diagnostics.push({ severity: 'info', code, message, ...loc });
}

/**
 * Encodes characters into HTML entities cleanly in a single pass with explicit mode selection.
 * Input text is treated verbatim (never double-decoding existing entities; literal '&' becomes '&amp;').
 */
export function encodeHtmlEntities(
  input: string,
  options: HtmlEntityEncodeOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const mode: HtmlEncodeMode =
    options.mode === 'non-ascii-numeric' || options.mode === 'named' ? options.mode : 'minimal';
  const hex = options.numericFormat === 'hex';
  const reverseMap = mode === 'named' ? getWhatwgEntities().reverseMap : null;

  const chunks: string[] = [];
  const diagnostics: Diagnostic[] = [];
  let plainStart = 0;
  let totalOutLen = 0;
  let nextProgress = 0;

  for (let i = 0; i < input.length;) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }

    const code = input.charCodeAt(i);
    // Unpaired UTF-16 surrogate check
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = input.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        const loc = textLocation(input, i);
        return {
          ok: false,
          diagnostics: [
            {
              severity: 'error',
              code: 'INPUT_INVALID_UNICODE',
              message:
                'Input contains an unpaired high UTF-16 surrogate code unit, which has no valid HTML code point.',
              ...loc,
            },
          ],
        };
      }
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      const loc = textLocation(input, i);
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'INPUT_INVALID_UNICODE',
            message:
              'Input contains an unpaired low UTF-16 surrogate code unit, which has no valid HTML code point.',
            ...loc,
          },
        ],
      };
    }

    const cp = input.codePointAt(i) ?? code;
    const step = cp > 0xffff ? 2 : 1;

    let replacement: string | undefined;
    const minimal = MINIMAL_NAMED[cp];
    if (minimal !== undefined) {
      replacement = mode === 'named' && cp === 0x27 ? '&apos;' : minimal;
    } else if (cp > 0x7f && mode !== 'minimal') {
      if (reverseMap) {
        const charStr = String.fromCodePoint(cp);
        const named = reverseMap.get(charStr);
        replacement = named ? `&${named};` : formatNumericRef(cp, hex);
      } else {
        replacement = formatNumericRef(cp, hex);
      }
    }

    if (replacement !== undefined) {
      if (i > plainStart) {
        const slice = input.slice(plainStart, i);
        totalOutLen += slice.length;
        chunks.push(slice);
      }
      totalOutLen += replacement.length;
      if (totalOutLen > HTML_ENTITY_MAX_OUTPUT_BYTES) {
        return {
          ok: false,
          diagnostics: [
            {
              severity: 'error',
              code: 'OUTPUT_TOO_LARGE',
              message: `Encoded HTML output exceeds the ${HTML_ENTITY_MAX_OUTPUT_BYTES.toLocaleString('en-US')} byte limit.`,
              line: 1,
              column: 1,
              offset: 0,
            },
          ],
        };
      }
      chunks.push(replacement);
      plainStart = i + step;
    }

    i += step;
  }

  if (plainStart < input.length) {
    const tail = input.slice(plainStart);
    totalOutLen += tail.length;
    if (totalOutLen > HTML_ENTITY_MAX_OUTPUT_BYTES) {
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'OUTPUT_TOO_LARGE',
            message: `Encoded HTML output exceeds the ${HTML_ENTITY_MAX_OUTPUT_BYTES.toLocaleString('en-US')} byte limit.`,
            line: 1,
            column: 1,
            offset: 0,
          },
        ],
      };
    }
    chunks.push(tail);
  }

  ctx?.progress(input.length, input.length);
  return { ok: true, output: chunks.join(''), diagnostics };
}

/**
 * Pure WHATWG HTML5 entity decoder (never uses innerHTML or DOMParser).
 * Supports named entities (~2,125), HTML5 legacy semicolon-optional references,
 * decimal/hex numeric references, Windows-1252 C1 mapping, and U+FFFD replacements.
 */
export function decodeHtmlEntities(
  input: string,
  options: HtmlEntityDecodeOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const attributeContext = options.attributeContext === true;
  const { decodeMap, legacySet, maxNameLen } = getWhatwgEntities();

  const chunks: string[] = [];
  const diagnostics: Diagnostic[] = [];
  let plainStart = 0;
  let i = 0;
  let nextProgress = 0;

  while (i < input.length) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }

    if (input.charCodeAt(i) !== 0x26) {
      i++;
      continue;
    }

    // Found '&'
    const nextCode = input.charCodeAt(i + 1);
    if (nextCode === 0x23) {
      // '&#' numeric character reference
      const afterHash = input.charCodeAt(i + 2);
      const isHex = afterHash === 0x78 || afterHash === 0x58; // 'x' or 'X'
      const digitStart = i + (isHex ? 3 : 2);
      let d = digitStart;
      let cp = 0;
      let overflow = false;

      if (isHex) {
        while (d < input.length && isAsciiHex(input.charCodeAt(d))) {
          if (!overflow) {
            const c = input.charCodeAt(d);
            const v = c <= 0x39 ? c - 0x30 : c <= 0x46 ? c - 0x37 : c - 0x57;
            cp = cp * 16 + v;
            if (cp > 0x10ffff) overflow = true;
          }
          d++;
        }
      } else {
        while (d < input.length && isAsciiDigit(input.charCodeAt(d))) {
          if (!overflow) {
            cp = cp * 10 + (input.charCodeAt(d) - 0x30);
            if (cp > 0x10ffff) overflow = true;
          }
          d++;
        }
      }

      if (d === digitStart) {
        pushInfoLimited(
          diagnostics,
          input,
          i,
          'HTML_ENTITY_MALFORMED',
          'Numeric character reference is missing digits; left verbatim.',
        );
        i++;
        continue;
      }

      const hasSemi = input.charCodeAt(d) === 0x3b; // ';'
      if (!hasSemi) {
        pushInfoLimited(
          diagnostics,
          input,
          d,
          'HTML_ENTITY_MISSING_SEMICOLON',
          'Numeric character reference is missing a trailing ";". Decoded per HTML5 rules.',
        );
      }
      const consumeEnd = hasSemi ? d + 1 : d;

      let resolvedCp = cp;
      if (overflow || cp === 0 || (cp >= 0xd800 && cp <= 0xdfff)) {
        resolvedCp = 0xfffd;
        pushInfoLimited(
          diagnostics,
          input,
          i,
          'HTML_ENTITY_INVALID_CODEPOINT',
          'Invalid numeric character reference (null, surrogate, or > U+10FFFF) replaced with U+FFFD per WHATWG HTML5.',
        );
      } else if (cp >= 0x80 && cp <= 0x9f) {
        const mapped = WIN1252_REPLACEMENTS[cp];
        if (mapped !== undefined) {
          resolvedCp = mapped;
        }
        pushInfoLimited(
          diagnostics,
          input,
          i,
          'HTML_ENTITY_WINDOWS1252_CODEPOINT',
          `Numeric code point 0x${cp.toString(16).toUpperCase()} mapped via HTML5 Windows-1252 control table.`,
        );
      } else if (
        (cp >= 0xfdd0 && cp <= 0xfdef) ||
        (cp & 0xfffe) === 0xfffe ||
        (cp < 0x20 && cp !== 0x09 && cp !== 0x0a && cp !== 0x0c)
      ) {
        pushInfoLimited(
          diagnostics,
          input,
          i,
          'HTML_ENTITY_CONTROL_OR_NONCHAR',
          `Code point U+${cp.toString(16).toUpperCase().padStart(4, '0')} is a disallowed HTML5 control or Unicode noncharacter.`,
        );
      }

      if (i > plainStart) chunks.push(input.slice(plainStart, i));
      chunks.push(String.fromCodePoint(resolvedCp));
      i = consumeEnd;
      plainStart = i;
      continue;
    }

    if (isAsciiAlnum(nextCode)) {
      // Named character reference lookup
      const scanLimit = Math.min(input.length, i + 1 + maxNameLen);
      let end = i + 1;
      while (end < scanLimit && isAsciiAlnum(input.charCodeAt(end))) {
        end++;
      }
      const hasSemi = end < input.length && input.charCodeAt(end) === 0x3b;
      const fullCandidate = input.slice(i + 1, end);

      if (hasSemi) {
        const val = decodeMap.get(fullCandidate);
        if (val !== undefined) {
          if (i > plainStart) chunks.push(input.slice(plainStart, i));
          chunks.push(val);
          i = end + 1;
          plainStart = i;
          continue;
        }
      }

      // Check greedy longest legacy semicolon-optional prefix
      let legacyMatch: string | undefined;
      for (let prefixLen = fullCandidate.length; prefixLen >= 2; prefixLen--) {
        const prefix = fullCandidate.slice(0, prefixLen);
        if (legacySet.has(prefix)) {
          legacyMatch = prefix;
          break;
        }
      }

      if (legacyMatch !== undefined) {
        const afterMatchOffset = i + 1 + legacyMatch.length;
        const followingCode = input.charCodeAt(afterMatchOffset);
        if (attributeContext && (followingCode === 0x3d || isAsciiAlnum(followingCode))) {
          pushInfoLimited(
            diagnostics,
            input,
            i,
            'HTML_ENTITY_AMBIGUOUS_ATTRIBUTE',
            `"&${legacyMatch}" without semicolon followed by "${input[afterMatchOffset] ?? ''}" was preserved literally per HTML5 attribute rules.`,
          );
          i++;
          continue;
        }
        const val = decodeMap.get(legacyMatch);
        if (val !== undefined) {
          pushInfoLimited(
            diagnostics,
            input,
            i,
            'HTML_ENTITY_LEGACY_NO_SEMICOLON',
            `Legacy named reference "&${legacyMatch}" decoded without a trailing ";".`,
          );
          if (i > plainStart) chunks.push(input.slice(plainStart, i));
          chunks.push(val);
          i = afterMatchOffset;
          plainStart = i;
          continue;
        }
      }

      if (hasSemi) {
        pushInfoLimited(
          diagnostics,
          input,
          i,
          'HTML_ENTITY_UNKNOWN_NAME',
          `Unknown named HTML entity "&${fullCandidate};" was left unchanged.`,
        );
      }
    }

    i++;
  }

  if (plainStart < input.length) chunks.push(input.slice(plainStart));
  ctx?.progress(input.length, input.length);
  return { ok: true, output: chunks.join(''), diagnostics };
}
