/**
 * JavaScript Regular Expression engine (`regex-tester`).
 *
 * Security & resource guarantees:
 *  - Executes strictly inside a dedicated Web Worker (`worker: 'always'`,
 *    `workerThresholdBytes: 0`) via `createRunner` so catastrophic backtracking
 *    (ReDoS) hits the hard worker termination timeout without freezing the UI thread.
 *  - Uses `new RegExp(pattern, flags)` directly — never `eval` or `new Function`.
 *  - Caps pattern length (8 KiB), test text input (512 KiB), returned match count
 *    (1,000), and replacement preview size (2 MiB).
 *  - Returns named capture groups as an ordered entry list rather than a dynamic
 *    plain object so `(?<__proto__>...)` never triggers prototype key hazards.
 */
import type { Diagnostic, Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';
import { parseDocConfigInput } from '../random-shared';

export const REGEX_HARD_BYTES = 512 * 1024;
export const REGEX_SOFT_BYTES = 64 * 1024;
export const REGEX_TIMEOUT_MS = 2500;
export const REGEX_PATTERN_MAX_CHARS = 8192;
export const REGEX_MAX_MATCHES = 1000;
export const REGEX_MAX_OUTPUT_BYTES = 2 * 1024 * 1024;

const CANONICAL_FLAG_ORDER = ['g', 'i', 'm', 's', 'u', 'v', 'y'] as const;
export type SupportedRegexFlag = (typeof CANONICAL_FLAG_ORDER)[number];

export interface RegexTestOptions {
  pattern?: string;
  flags?: string;
  replacement?: string;
  enableReplace?: boolean;
}

export interface RegexGroupEntry {
  index: number;
  value: string | null;
  span: [number, number] | null;
}

export interface RegexNamedGroupEntry {
  name: string;
  value: string | null;
}

export interface RegexMatchEntry {
  index: number;
  match: string;
  start: number;
  end: number;
  groups: RegexGroupEntry[];
  namedGroups: RegexNamedGroupEntry[];
}

export interface RegexTestData {
  pattern: string;
  flags: string;
  vFlagSupported: boolean;
  hasIndices: boolean;
  matchCount: number;
  truncated: boolean;
  matches: RegexMatchEntry[];
  replacedText?: string;
  replaceTruncated?: boolean;
  replacedBytes?: number;
}

type RegExpIndicesArray = Array<[number, number] | undefined> & {
  groups?: Record<string, [number, number] | undefined>;
};

export function supportsUnicodeSetsFlag(): boolean {
  try {
    new RegExp('', 'v');
    return true;
  } catch {
    return false;
  }
}

function normalizeFlags(rawFlags: string):
  | {
      ok: true;
      flags: string;
    }
  | {
      ok: false;
      code: string;
      message: string;
    } {
  const seen = new Set<string>();
  for (const ch of rawFlags) {
    if (ch === 'd') continue; // tracked internally for match indices
    if (!(CANONICAL_FLAG_ORDER as readonly string[]).includes(ch)) {
      return {
        ok: false,
        code: 'REGEX_INVALID_FLAG',
        message: `Unsupported regex flag "${ch}". Supported flags: g, i, m, s, u, v, y.`,
      };
    }
    seen.add(ch);
  }
  if (seen.has('u') && seen.has('v')) {
    return {
      ok: false,
      code: 'REGEX_FLAG_CONFLICT',
      message: 'Flags "u" (unicode) and "v" (unicodeSets) cannot be combined in ECMAScript.',
    };
  }
  if (seen.has('v') && !supportsUnicodeSetsFlag()) {
    return {
      ok: false,
      code: 'REGEX_UNSUPPORTED_FLAG',
      message: 'The ES2024 "v" (unicodeSets) flag is not supported in this browser runtime.',
    };
  }
  const ordered = CANONICAL_FLAG_ORDER.filter((f) => seen.has(f)).join('');
  return { ok: true, flags: ordered };
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}

function advanceZeroLengthIndex(text: string, index: number, unicodeAware: boolean): number {
  if (unicodeAware && index + 1 < text.length) {
    const hi = text.charCodeAt(index);
    const lo = text.charCodeAt(index + 1);
    if (isHighSurrogate(hi) && isLowSurrogate(lo)) return index + 2;
  }
  return index + 1;
}

function compileRegex(
  pattern: string,
  flags: string,
): {
  re: RegExp;
  hasIndices: boolean;
} {
  try {
    return { re: new RegExp(pattern, `${flags}d`), hasIndices: true };
  } catch (errWithD) {
    // Only fall back without `d` if runtime rejects `d`, not when pattern syntax itself is bad.
    try {
      new RegExp('', 'd');
    } catch {
      return { re: new RegExp(pattern, flags), hasIndices: false };
    }
    throw errWithD;
  }
}

export function runRegexTest(
  text: string,
  options: RegexTestOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const pattern = options.pattern ?? '';
  if (pattern.length === 0) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'REGEX_EMPTY_PATTERN',
          message: 'Enter a regular expression pattern.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  if (pattern.length > REGEX_PATTERN_MAX_CHARS) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Regex pattern exceeds ${REGEX_PATTERN_MAX_CHARS.toLocaleString('en-US')} characters.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const inputBytes = utf8ByteLength(text);
  if (inputBytes > REGEX_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Test text exceeds the ${Math.round(REGEX_HARD_BYTES / 1024)} KiB limit.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const normFlags = normalizeFlags(options.flags ?? '');
  if (!normFlags.ok) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: normFlags.code,
          message: normFlags.message,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  let compiled: { re: RegExp; hasIndices: boolean };
  try {
    compiled = compileRegex(pattern, normFlags.flags);
  } catch (error) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'REGEX_INVALID_PATTERN',
          message: error instanceof Error ? error.message : 'Invalid regular expression syntax.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const { re, hasIndices } = compiled;
  const globalMode = re.global || re.sticky;
  const unicodeAware = re.unicode || re.unicodeSets;
  const matches: RegexMatchEntry[] = [];
  let truncated = false;

  if (!globalMode) {
    const m = re.exec(text);
    if (m) {
      matches.push(buildMatchEntry(1, m, hasIndices));
    }
  } else {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      if (matches.length >= REGEX_MAX_MATCHES) {
        truncated = true;
        break;
      }
      matches.push(buildMatchEntry(matches.length + 1, m, hasIndices));
      if (m[0].length === 0) {
        if (re.lastIndex >= text.length) break;
        re.lastIndex = advanceZeroLengthIndex(text, re.lastIndex, unicodeAware);
      }
    }
  }

  const diagnostics: Diagnostic[] = [];
  if (truncated) {
    diagnostics.push({
      severity: 'warning',
      code: 'REGEX_MATCH_LIMIT',
      message: `Showing the first ${REGEX_MAX_MATCHES.toLocaleString('en-US')} matches. Narrow your pattern or shorten the test text to see all matches.`,
      line: 1,
      column: 1,
      offset: 0,
    });
  }

  let replacedText: string | undefined;
  let replaceTruncated: boolean | undefined;
  let replacedBytes: number | undefined;
  if (options.enableReplace) {
    const replaceRe = new RegExp(pattern, normFlags.flags);
    const out = text.replace(replaceRe, options.replacement ?? '');
    const outBytes = utf8ByteLength(out);
    replacedBytes = outBytes;
    if (outBytes > REGEX_MAX_OUTPUT_BYTES) {
      replaceTruncated = true;
      diagnostics.push({
        severity: 'warning',
        code: 'REGEX_OUTPUT_TOO_LARGE',
        message: 'Replacement preview exceeded the 2 MiB output limit and was omitted.',
        line: 1,
        column: 1,
        offset: 0,
      });
    } else {
      replacedText = out;
    }
  }

  const data: RegexTestData = {
    pattern,
    flags: normFlags.flags,
    vFlagSupported: supportsUnicodeSetsFlag(),
    hasIndices,
    matchCount: matches.length,
    truncated,
    matches,
    ...(replacedText !== undefined ? { replacedText } : {}),
    ...(replaceTruncated ? { replaceTruncated } : {}),
    ...(replacedBytes !== undefined ? { replacedBytes } : {}),
  };

  ctx?.progress(1, 1);
  return {
    ok: true,
    output:
      replacedText ??
      matches.map((entry) => `[${entry.start}..${entry.end}] ${entry.match}`).join('\n'),
    data,
    diagnostics,
  };
}

function buildMatchEntry(
  ordinal: number,
  m: RegExpExecArray,
  hasIndices: boolean,
): RegexMatchEntry {
  const matchText = m[0];
  const start = m.index;
  const end = start + matchText.length;
  const rawIndices = hasIndices
    ? (m as RegExpExecArray & { indices?: RegExpIndicesArray }).indices
    : undefined;

  const groups: RegexGroupEntry[] = [];
  for (let i = 1; i < m.length; i += 1) {
    const val = m[i];
    const span = rawIndices?.[i];
    groups.push({
      index: i,
      value: val === undefined ? null : val,
      span: span ? [span[0], span[1]] : null,
    });
  }

  const namedGroups: RegexNamedGroupEntry[] = [];
  if (m.groups) {
    for (const name of Object.keys(m.groups)) {
      const desc = Object.getOwnPropertyDescriptor(m.groups, name);
      const val = typeof desc?.value === 'string' ? desc.value : null;
      namedGroups.push({ name, value: val });
    }
  }

  return {
    index: ordinal,
    match: matchText,
    start,
    end,
    groups,
    namedGroups,
  };
}

export const engine: Engine<RegexTestOptions | undefined> = (input, options, ctx) => {
  if (!options && (input.startsWith('{') || input.includes('pattern='))) {
    const cfg = parseDocConfigInput(input);
    const pattern = cfg['pattern'] ?? '';
    const flags = cfg['flags'] ?? '';
    const text = cfg['text'] ?? '';
    const replacement = cfg['replacement'];
    return runRegexTest(
      text,
      {
        pattern,
        flags,
        ...(replacement !== undefined ? { replacement, enableReplace: true } : {}),
      },
      ctx,
    );
  }
  return runRegexTest(input, options ?? {}, ctx);
};
