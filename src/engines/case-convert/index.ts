import { formatBytes } from '../../workspace/format';
import type { Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';

export type CaseMode =
  'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant';

export interface CaseConvertOptions {
  mode?: CaseMode;
  /** Title Case only: keeps words such as `of` and `the` lowercase inside a title. */
  smallWords?: boolean;
}

export const CASE_HARD_BYTES = 25_000_000;
const CASE_MODES: ReadonlySet<CaseMode> = new Set([
  'upper',
  'lower',
  'title',
  'sentence',
  'camel',
  'pascal',
  'snake',
  'kebab',
  'constant',
]);

const wordSegmenter = new Intl.Segmenter('und', { granularity: 'word' });
const sentenceSegmenter = new Intl.Segmenter('und', { granularity: 'sentence' });
const graphemeSegmenter = new Intl.Segmenter('und', { granularity: 'grapheme' });

const IS_UPPER_RE = /^\p{Lu}$/u;
const IS_LOWER_RE = /^\p{Ll}$/u;
const IS_DIGIT_RE = /^\p{Nd}$/u;
const IS_LETTER_RE = /^\p{L}$/u;

// ASCII needs no grapheme segmentation: every character stands alone, except CR LF.
const ASCII_RE = /^[\0-\x7f]*$/;
const ASCII_BOUNDARY_RE =
  /(?<=[a-z])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=[A-Za-z])(?=[0-9])|(?<=[0-9])(?=[A-Za-z])/;

function graphemesOf(text: string): string[] {
  if (ASCII_RE.test(text)) return text.match(/\r\n|[^]/g) ?? [];
  return Array.from(graphemeSegmenter.segment(text), (s) => s.segment);
}

/** Unicode keeps `it's`, `user.email` and `1,000` together as one word. A name cannot hold these marks. */
const APOSTROPHES_RE = /['\u2019]/gu;
const NOT_NAME_CHARS_RE = /[^\p{L}\p{M}\p{N}\u200c\u200d]+/u;

/** Splits a word-like identifier into sub-tokens respecting acronyms (HTTPServer), camelCase, and digits. */
function splitSubTokens(segment: string): string[] {
  const out: string[] = [];
  for (const rawPart of segment.replace(APOSTROPHES_RE, '').split(NOT_NAME_CHARS_RE)) {
    if (rawPart === '') continue;
    if (ASCII_RE.test(rawPart)) {
      out.push(...rawPart.split(ASCII_BOUNDARY_RE));
      continue;
    }
    const chars = graphemesOf(rawPart);
    let current = chars[0] ?? '';

    for (let i = 1; i < chars.length; i++) {
      const prev = chars[i - 1] ?? '';
      const ch = chars[i] ?? '';
      const next = chars[i + 1] ?? '';

      const prevLower = IS_LOWER_RE.test(prev);
      const prevUpper = IS_UPPER_RE.test(prev);
      const prevDigit = IS_DIGIT_RE.test(prev);
      const prevLetter = IS_LETTER_RE.test(prev);

      const chUpper = IS_UPPER_RE.test(ch);
      const chDigit = IS_DIGIT_RE.test(ch);
      const chLetter = IS_LETTER_RE.test(ch);
      const nextLower = next ? IS_LOWER_RE.test(next) : false;

      const boundary =
        (prevLower && chUpper) ||
        (prevUpper && chUpper && nextLower) ||
        (prevLetter && chDigit) ||
        (prevDigit && chLetter);

      if (boundary) {
        if (current.length > 0) out.push(current);
        current = ch;
      } else {
        current += ch;
      }
    }
    if (current.length > 0) out.push(current);
  }
  return out;
}

function tokenizeLineForIdentifier(line: string): string[] {
  const out: string[] = [];
  for (const seg of wordSegmenter.segment(line)) {
    if (!seg.isWordLike) continue;
    for (const sub of splitSubTokens(seg.segment)) {
      if (sub.length > 0) out.push(sub);
    }
  }
  return out;
}

function capitalizeFirst(word: string): string {
  if (ASCII_RE.test(word)) return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  const graphemes = graphemesOf(word);
  if (graphemes.length === 0) return '';
  const first = graphemes[0] ?? '';
  const rest = graphemes.slice(1).join('');
  return first.toUpperCase() + rest.toLowerCase();
}

/** Articles, short conjunctions and short prepositions, which most English style guides agree on. */
const SMALL_WORDS = new Set(
  'a an and as at but by for in nor of on or per the to via vs'.split(' '),
);
/** A new title or subtitle starts after these. */
const RESTARTS_RE = /[.:!?\r\n\u2014]/;

function toTitleCase(input: string, smallWords: boolean): string {
  const out: string[] = [];
  let isFirst = true;
  let lastWord: { index: number; word: string } | undefined;
  // The last word of a title has a capital, even a small one.
  const endTitle = () => {
    if (lastWord) out[lastWord.index] = capitalizeFirst(lastWord.word);
    lastWord = undefined;
    isFirst = true;
  };
  for (const { segment, isWordLike } of wordSegmenter.segment(input)) {
    if (!isWordLike) {
      if (smallWords && RESTARTS_RE.test(segment)) endTitle();
      out.push(segment);
      continue;
    }
    const lower = segment.toLowerCase();
    const isSmall = smallWords && !isFirst && SMALL_WORDS.has(lower);
    lastWord = { index: out.length, word: segment };
    out.push(isSmall ? lower : capitalizeFirst(segment));
    isFirst = false;
  }
  if (smallWords) endTitle();
  return out.join('');
}

function toSentenceCase(input: string): string {
  let out = '';
  for (const sent of sentenceSegmenter.segment(input)) {
    const chars = graphemesOf(sent.segment);
    let expectCap = true;
    for (const ch of chars) {
      if (expectCap && IS_LETTER_RE.test(ch)) {
        out += ch.toUpperCase();
        expectCap = false;
      } else {
        out += ch.toLowerCase();
        if (
          ch === '.' ||
          ch === '!' ||
          ch === '?' ||
          ch === '。' ||
          ch === '！' ||
          ch === '？' ||
          ch === '\n'
        ) {
          expectCap = true;
        } else if (expectCap && IS_DIGIT_RE.test(ch)) {
          expectCap = false;
        }
      }
    }
  }
  return out;
}

function convertIdentifierLines(input: string, joiner: (tokens: string[]) => string): string {
  return input
    .split(/(\r\n|\r|\n)/)
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // preserve original newline style
      const tokens = tokenizeLineForIdentifier(part);
      return tokens.length === 0 ? '' : joiner(tokens);
    })
    .join('');
}

export function convertCase(
  input: string,
  options: CaseConvertOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const bytes = utf8ByteLength(input);
  if (bytes > CASE_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `The input is larger than the ${formatBytes(CASE_HARD_BYTES)} limit.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  if (input.length === 0) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'CASE_EMPTY_INPUT',
          message: 'Enter or paste text to convert.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const mode: CaseMode = options.mode && CASE_MODES.has(options.mode) ? options.mode : 'camel';
  ctx?.progress(0, 1);

  let output = '';
  switch (mode) {
    case 'upper':
      output = input.toUpperCase();
      break;
    case 'lower':
      output = input.toLowerCase();
      break;
    case 'title':
      output = toTitleCase(input, options.smallWords === true);
      break;
    case 'sentence':
      output = toSentenceCase(input);
      break;
    case 'camel':
      output = convertIdentifierLines(input, (tokens) =>
        tokens.map((t, i) => (i === 0 ? t.toLowerCase() : capitalizeFirst(t))).join(''),
      );
      break;
    case 'pascal':
      output = convertIdentifierLines(input, (tokens) => tokens.map(capitalizeFirst).join(''));
      break;
    case 'snake':
      output = convertIdentifierLines(input, (tokens) =>
        tokens.map((t) => t.toLowerCase()).join('_'),
      );
      break;
    case 'kebab':
      output = convertIdentifierLines(input, (tokens) =>
        tokens.map((t) => t.toLowerCase()).join('-'),
      );
      break;
    case 'constant':
      output = convertIdentifierLines(input, (tokens) =>
        tokens.map((t) => t.toUpperCase()).join('_'),
      );
      break;
  }

  ctx?.progress(1, 1);
  return { ok: true, output, diagnostics: [] };
}

export const engine: Engine<CaseConvertOptions | undefined> = (input, options, ctx) =>
  convertCase(input, options ?? {}, ctx);
