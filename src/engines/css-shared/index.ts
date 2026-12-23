import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';

export const CSS_HARD_BYTES = 10 * 1024 * 1024;
export const CSS_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;
export const CSS_MAX_DEPTH = 2_500;
export const CSS_MAX_TOKENS = 1_500_000;

export type CssIndentChoice = '2' | '4' | 'tab';

export interface CssFormatOptions {
  indent?: CssIndentChoice;
}

export interface CssMinifyOptions {
  /** Off by default: removes only insignificant whitespace and non-/*! comments. */
  restructure?: boolean;
}

export const CSS_ERROR_CODES = [
  'CSS_EMPTY_INPUT',
  'CSS_UNCLOSED_COMMENT',
  'CSS_UNCLOSED_STRING',
  'CSS_UNEXPECTED_CLOSE_BRACE',
  'CSS_UNCLOSED_BRACE',
  'CSS_UNCLOSED_PAREN',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_DEEP',
  'INPUT_TOO_COMPLEX',
  'OUTPUT_TOO_LARGE',
] as const;

export type CssTokenKind =
  | 'ws'
  | 'comment'
  | 'string'
  | 'url'
  | 'at-keyword'
  | 'hash'
  | 'number'
  | 'ident'
  | 'lbrace'
  | 'rbrace'
  | 'lparen'
  | 'rparen'
  | 'lbracket'
  | 'rbracket'
  | 'colon'
  | 'semi'
  | 'comma'
  | 'op'
  | 'other';

export interface CssToken {
  kind: CssTokenKind;
  raw: string;
  offset: number;
  importantComment?: boolean;
}

function errAt(input: string, offset: number, code: string, message: string): Diagnostic {
  return { severity: 'error', code, message, ...textLocation(input, offset) };
}

function isIdentStart(c: number): boolean {
  return (
    (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || c === 0x5f || c === 0x2d || c >= 0x80
  );
}

function isIdentCont(c: number): boolean {
  return isIdentStart(c) || (c >= 0x30 && c <= 0x39);
}

function isDigit(c: number): boolean {
  return c >= 0x30 && c <= 0x39;
}

function isWhitespace(c: number): boolean {
  return c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0d || c === 0x0c;
}

const HEX_ESCAPE_RE = /\\(?:[0-9a-fA-F]{1,6}(?:\r\n|[ \t\n\r\f])?|[^\n\r\f])/uy;

/** Length of the escape at `i` (a hex escape includes the space that ends it), or 0. */
function escapeLength(input: string, i: number): number {
  if (input.charCodeAt(i) !== 0x5c) return 0;
  HEX_ESCAPE_RE.lastIndex = i;
  return HEX_ESCAPE_RE.exec(input)?.[0].length ?? 0;
}

/** Index after the name characters and escapes that start at `i`. */
function endOfName(input: string, i: number): number {
  while (i < input.length) {
    if (isIdentCont(input.charCodeAt(i))) i++;
    else {
      const len = escapeLength(input, i);
      if (len === 0) break;
      i += len;
    }
  }
  return i;
}

/** Tokenizes CSS strictly enough to catch lexical/structural errors and preserve semantics. */
export function tokenizeCss(
  input: string,
  ctx?: EngineContext,
): { ok: true; tokens: CssToken[] } | { ok: false; diagnostics: Diagnostic[] } {
  const tokens: CssToken[] = [];
  const braceOffsets: number[] = [];
  const parenStack: { ch: string; offset: number }[] = [];
  let i = 0;
  const n = input.length;
  let nextProgress = 0;

  while (i < n) {
    if (i >= nextProgress) {
      ctx?.progress(i, n);
      nextProgress = i + 65536;
    }
    if (tokens.length >= CSS_MAX_TOKENS) {
      return {
        ok: false,
        diagnostics: [
          errAt(
            input,
            i,
            'INPUT_TOO_COMPLEX',
            `CSS token count exceeds the ${CSS_MAX_TOKENS.toLocaleString('en-US')} token limit.`,
          ),
        ],
      };
    }

    const code = input.charCodeAt(i);
    if (isWhitespace(code)) {
      const start = i;
      while (i < n && isWhitespace(input.charCodeAt(i))) i++;
      tokens.push({ kind: 'ws', raw: input.slice(start, i), offset: start });
      continue;
    }

    // Comment /* ... */
    if (code === 0x2f && input.charCodeAt(i + 1) === 0x2a) {
      const close = input.indexOf('*/', i + 2);
      if (close < 0) {
        return {
          ok: false,
          diagnostics: [
            errAt(input, i, 'CSS_UNCLOSED_COMMENT', 'Unterminated CSS comment "/* ... */".'),
          ],
        };
      }
      const raw = input.slice(i, close + 2);
      tokens.push({
        kind: 'comment',
        raw,
        offset: i,
        importantComment: raw.startsWith('/*!'),
      });
      i = close + 2;
      continue;
    }

    // String '...' or "..."
    if (code === 0x22 || code === 0x27) {
      const start = i;
      const quote = code;
      i++;
      let closed = false;
      while (i < n) {
        const c = input.charCodeAt(i);
        if (c === 0x5c) {
          if (i + 1 < n) {
            if (input.charCodeAt(i + 1) === 0x0d && input.charCodeAt(i + 2) === 0x0a) i += 3;
            else i += 2;
          } else {
            i++;
          }
          continue;
        }
        if (c === 0x0a || c === 0x0d || c === 0x0c) {
          return {
            ok: false,
            diagnostics: [
              errAt(
                input,
                start,
                'CSS_UNCLOSED_STRING',
                'Unescaped newline before closing string quote in CSS.',
              ),
            ],
          };
        }
        i++;
        if (c === quote) {
          closed = true;
          break;
        }
      }
      if (!closed) {
        return {
          ok: false,
          diagnostics: [
            errAt(input, start, 'CSS_UNCLOSED_STRING', 'Unterminated CSS string literal.'),
          ],
        };
      }
      tokens.push({ kind: 'string', raw: input.slice(start, i), offset: start });
      continue;
    }

    if (code === 0x7b) {
      // '{'
      if (braceOffsets.length >= CSS_MAX_DEPTH) {
        return {
          ok: false,
          diagnostics: [
            errAt(
              input,
              i,
              'INPUT_TOO_DEEP',
              `CSS nesting depth exceeds the ${CSS_MAX_DEPTH.toLocaleString('en-US')}-level limit.`,
            ),
          ],
        };
      }
      braceOffsets.push(i);
      tokens.push({ kind: 'lbrace', raw: '{', offset: i });
      i++;
      continue;
    }
    if (code === 0x7d) {
      // '}'
      if (braceOffsets.length === 0) {
        return {
          ok: false,
          diagnostics: [
            errAt(input, i, 'CSS_UNEXPECTED_CLOSE_BRACE', 'Unexpected "}" with no matching "{".'),
          ],
        };
      }
      braceOffsets.pop();
      tokens.push({ kind: 'rbrace', raw: '}', offset: i });
      i++;
      continue;
    }
    if (code === 0x28) {
      // '('
      parenStack.push({ ch: '(', offset: i });
      tokens.push({ kind: 'lparen', raw: '(', offset: i });
      i++;
      continue;
    }
    if (code === 0x29) {
      // ')'
      const top = parenStack[parenStack.length - 1];
      if (!top || top.ch !== '(') {
        return {
          ok: false,
          diagnostics: [
            errAt(input, i, 'CSS_UNCLOSED_PAREN', 'Unexpected ")" with no matching "(".'),
          ],
        };
      }
      parenStack.pop();
      tokens.push({ kind: 'rparen', raw: ')', offset: i });
      i++;
      continue;
    }
    if (code === 0x5b) {
      parenStack.push({ ch: '[', offset: i });
      tokens.push({ kind: 'lbracket', raw: '[', offset: i });
      i++;
      continue;
    }
    if (code === 0x5d) {
      const top = parenStack[parenStack.length - 1];
      if (!top || top.ch !== '[') {
        return {
          ok: false,
          diagnostics: [
            errAt(input, i, 'CSS_UNCLOSED_PAREN', 'Unexpected "]" with no matching "[".'),
          ],
        };
      }
      parenStack.pop();
      tokens.push({ kind: 'rbracket', raw: ']', offset: i });
      i++;
      continue;
    }
    if (code === 0x3a) {
      tokens.push({ kind: 'colon', raw: ':', offset: i });
      i++;
      continue;
    }
    if (code === 0x3b) {
      tokens.push({ kind: 'semi', raw: ';', offset: i });
      i++;
      continue;
    }
    if (code === 0x2c) {
      tokens.push({ kind: 'comma', raw: ',', offset: i });
      i++;
      continue;
    }

    // url(...) unquoted literal capture so unquoted URIs stay atomic
    if ((code === 0x75 || code === 0x55) && input.slice(i, i + 4).toLowerCase() === 'url(') {
      let j = i + 4;
      while (j < n && isWhitespace(input.charCodeAt(j))) j++;
      const innerCh = input.charCodeAt(j);
      if (innerCh !== 0x22 && innerCh !== 0x27) {
        while (j < n) {
          const c = input.charCodeAt(j);
          if (c === 0x5c && j + 1 < n) {
            j += 2;
            continue;
          }
          if (c === 0x29) {
            j++;
            break;
          }
          j++;
        }
        tokens.push({ kind: 'url', raw: input.slice(i, j), offset: i });
        i = j;
        continue;
      }
    }

    // @at-keyword
    if (code === 0x40 && isIdentStart(input.charCodeAt(i + 1))) {
      const start = i;
      i = endOfName(input, i + 1);
      tokens.push({ kind: 'at-keyword', raw: input.slice(start, i), offset: start });
      continue;
    }

    // #hash
    if (code === 0x23 && endOfName(input, i + 1) > i + 1) {
      const start = i;
      i = endOfName(input, i + 1);
      tokens.push({ kind: 'hash', raw: input.slice(start, i), offset: start });
      continue;
    }

    // Number / percentage / dimension (including unary +/- when directly before digit or .digit)
    if (
      isDigit(code) ||
      (code === 0x2e && isDigit(input.charCodeAt(i + 1))) ||
      ((code === 0x2b || code === 0x2d) &&
        (isDigit(input.charCodeAt(i + 1)) ||
          (input.charCodeAt(i + 1) === 0x2e && isDigit(input.charCodeAt(i + 2)))))
    ) {
      const start = i;
      if (code === 0x2b || code === 0x2d) i++;
      while (i < n && isDigit(input.charCodeAt(i))) i++;
      if (input.charCodeAt(i) === 0x2e && isDigit(input.charCodeAt(i + 1))) {
        i++;
        while (i < n && isDigit(input.charCodeAt(i))) i++;
      }
      if (input.charCodeAt(i) === 0x25) {
        i++;
      } else if (isIdentStart(input.charCodeAt(i))) {
        while (i < n && isIdentCont(input.charCodeAt(i))) i++;
      }
      tokens.push({ kind: 'number', raw: input.slice(start, i), offset: start });
      continue;
    }

    // Identifier / custom property (--foo), including escapes as in `.md\:flex`
    const startsName =
      code === 0x2d
        ? isIdentCont(input.charCodeAt(i + 1)) || escapeLength(input, i + 1) > 0
        : isIdentStart(code) || escapeLength(input, i) > 0;
    if (startsName) {
      const start = i;
      i = endOfName(input, i);
      tokens.push({ kind: 'ident', raw: input.slice(start, i), offset: start });
      continue;
    }

    if (
      code === 0x2b ||
      code === 0x2d ||
      code === 0x2a ||
      code === 0x2f ||
      code === 0x3e ||
      code === 0x7e ||
      code === 0x3d ||
      code === 0x21
    ) {
      tokens.push({ kind: 'op', raw: input[i] ?? '', offset: i });
      i++;
      continue;
    }

    tokens.push({ kind: 'other', raw: input[i] ?? '', offset: i });
    i++;
  }

  if (braceOffsets.length > 0) {
    const unclosedOffset = braceOffsets[braceOffsets.length - 1] ?? 0;
    return {
      ok: false,
      diagnostics: [
        errAt(input, unclosedOffset, 'CSS_UNCLOSED_BRACE', 'Unclosed "{" brace block in CSS.'),
      ],
    };
  }
  if (parenStack.length > 0) {
    const unclosed = parenStack[parenStack.length - 1];
    return {
      ok: false,
      diagnostics: [
        errAt(
          input,
          unclosed?.offset ?? 0,
          'CSS_UNCLOSED_PAREN',
          `Unclosed "${unclosed?.ch ?? '('}" in CSS.`,
        ),
      ],
    };
  }

  ctx?.progress(n, n);
  return { ok: true, tokens };
}

const WORD_KINDS: ReadonlySet<CssTokenKind> = new Set(['ident', 'at-keyword', 'hash', 'number']);

/** True when two tokens that only a removed comment kept apart would read as one or two others. */
function wouldMerge(prev: CssToken, next: CssToken): boolean {
  if (prev.raw === '/' && next.raw === '*') return true;
  if (WORD_KINDS.has(prev.kind)) {
    return (
      WORD_KINDS.has(next.kind) ||
      next.kind === 'url' ||
      next.kind === 'lparen' ||
      next.raw === '-' ||
      next.raw === '%'
    );
  }
  return /^[-+.@#]$/.test(prev.raw) && (WORD_KINDS.has(next.kind) || next.raw === '.');
}

type CssContext = 'selector' | 'value' | 'at-rule';

/**
 * True when white space between two tokens has no meaning. Anything not listed keeps one space,
 * so syntax this file does not know about costs a byte and does not break.
 */
function canDropSpace(prev: CssToken, next: CssToken, context: CssContext): boolean {
  if (/^[{};,]$/.test(prev.raw) || /^[{};,]$/.test(next.raw)) return true;
  if (prev.kind === 'lparen' || prev.kind === 'lbracket' || prev.kind === 'colon') return true;
  if (next.kind === 'rparen' || next.kind === 'rbracket') return true;
  if (prev.kind === 'at-keyword' && next.kind === 'lparen') return true;
  if (/^[<>~=!]$/.test(prev.raw) || /^[<>~=!]$/.test(next.raw)) return true;
  if (prev.raw === '/' || next.raw === '/') return prev.raw !== '*' && next.raw !== '*';
  // `a + b` and `2n + 1` in a selector. In a value the spaces make it an addition.
  if (context === 'selector') return /^[+-]$/.test(prev.raw) || /^[+-]$/.test(next.raw);
  // `2 * 3` in a value. In a selector `*` is an element.
  return context === 'value' && (prev.raw === '*' || next.raw === '*');
}

/** Deterministic CSS formatter preserving comments, @rules, --custom-properties, calc(), and declaration order. */
export function formatCss(
  input: string,
  options: CssFormatOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const inputBytes = utf8ByteLength(input);
  if (inputBytes > CSS_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Input is ${inputBytes.toLocaleString('en-US')} bytes; the limit is ${CSS_HARD_BYTES.toLocaleString('en-US')} bytes (10 MiB).`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  if (input.trim().length === 0) {
    return {
      ok: false,
      diagnostics: [
        errAt(input, 0, 'CSS_EMPTY_INPUT', 'Input is empty or contains whitespace only.'),
      ],
    };
  }

  const lex = tokenizeCss(input, ctx);
  if (!lex.ok) return lex;
  const tokens = lex.tokens;

  const indentUnit = options.indent === '4' ? '    ' : options.indent === 'tab' ? '\t' : '  ';
  const lines: string[] = [];
  let depth = 0;
  let parenDepth = 0;
  let cur = '';
  let hadWsBeforeCurrent = false;
  let lastSignificant: CssToken | null = null;
  let totalLen = 0;

  const pushLine = (line: string) => {
    totalLen += line.length + 1;
    if (totalLen > CSS_MAX_OUTPUT_BYTES) {
      throw new RangeError('OUTPUT_TOO_LARGE');
    }
    lines.push(line);
  };

  const flushCur = () => {
    const trimmed = cur.trim();
    if (trimmed.length > 0) {
      pushLine(`${indentUnit.repeat(depth)}${trimmed}`);
    }
    resetCur();
    lastSignificant = null;
    hadWsBeforeCurrent = false;
  };

  // For each token: does ';' or '}' come before the next '{'? Precomputed from the end, because
  // scanning ahead per token is quadratic on long input without boundaries.
  const endsAsDeclaration = new Uint8Array(tokens.length + 1);
  for (let k = tokens.length - 1; k >= 0; k--) {
    const kind = tokens[k]?.kind;
    endsAsDeclaration[k] =
      kind === 'semi' || kind === 'rbrace'
        ? 1
        : kind === 'lbrace'
          ? 0
          : (endsAsDeclaration[k + 1] ?? 0);
  }

  // Facts about `cur`, kept up to date on append so that no token has to rescan the whole line.
  let curHasColon = false;
  let curTail = '';
  let curInSelectorFn = false; // an unclosed `selector(` is open
  let afterComment = false; // `cur` ends with a comment
  const append = (s: string) => {
    if (s === '(' && /selector$/i.test(lastSignificant?.raw ?? '')) curInSelectorFn = true;
    else if (/selector\([^)]*$/i.test(s)) curInSelectorFn = true;
    else if (s.includes(')')) curInSelectorFn = false;
    if (s.includes(':')) curHasColon = true;
    curTail = (curTail + s.slice(-2)).slice(-2);
    cur += s;
  };
  const resetCur = () => {
    cur = '';
    curHasColon = false;
    curTail = '';
    curInSelectorFn = false;
    afterComment = false;
  };

  /**
   * A comment inside a selector or declaration stays where it is. On a line of its own it would add
   * white space, and `.a/* x *\/.b` would become a descendant selector. The facts about `cur` do not
   * include the text of the comment.
   */
  const appendComment = (tok: CssToken, tokIndex: number) => {
    const last = lastSignificant as CssToken | null;
    const startsValue =
      last?.kind === 'colon' &&
      depth > 0 &&
      parenDepth === 0 &&
      endsAsDeclaration[tokIndex] === 1 &&
      curTail !== '::';
    const spaced = hadWsBeforeCurrent || (!afterComment && (last?.kind === 'comma' || startsValue));
    cur += spaced ? ` ${tok.raw}` : tok.raw;
    afterComment = true;
    hadWsBeforeCurrent = false;
  };

  const appendToken = (tok: CssToken, tokIndex: number) => {
    if (cur.length === 0) {
      append(tok.raw);
    } else if (tok.kind === 'colon') {
      // Declaration colon (`prop: value`) vs selector space before pseudo (`a :hover`) vs (`a:hover`, `a::before`)
      const isPropertyColon = endsAsDeclaration[tokIndex] === 1 && !curHasColon && parenDepth === 0;
      append(hadWsBeforeCurrent && !isPropertyColon ? ' :' : ':');
    } else if (tok.kind === 'semi' || tok.kind === 'rparen' || tok.kind === 'rbracket') {
      append(tok.raw);
    } else if (tok.kind === 'comma') {
      append(',');
    } else if (afterComment) {
      append(hadWsBeforeCurrent ? ` ${tok.raw}` : tok.raw);
    } else if (lastSignificant?.kind === 'comma') {
      append(` ${tok.raw}`);
    } else if (lastSignificant?.kind === 'colon' && curTail !== '::') {
      if (depth > 0 && parenDepth === 0 && endsAsDeclaration[tokIndex] === 1) {
        append(` ${tok.raw}`);
      } else if (parenDepth > 0 && cur.charAt(0) === '@' && !curInSelectorFn) {
        append(` ${tok.raw}`);
      } else {
        append(hadWsBeforeCurrent ? ` ${tok.raw}` : tok.raw);
      }
    } else if (lastSignificant?.kind === 'lparen' || lastSignificant?.kind === 'lbracket') {
      append(tok.raw);
    } else if (tok.kind === 'lparen') {
      // Preserve space before '(' after keywords (`@media screen and (` or CSS values), omit directly after fn name `rgb(`
      append(hadWsBeforeCurrent ? ` ${tok.raw}` : tok.raw);
    } else if (hadWsBeforeCurrent) {
      append(` ${tok.raw}`);
    } else {
      append(tok.raw);
    }
    lastSignificant = tok;
    hadWsBeforeCurrent = false;
    afterComment = false;
  };

  try {
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) continue;
      if (tok.kind === 'ws') {
        hadWsBeforeCurrent = true;
        continue;
      }
      if (tok.kind === 'comment') {
        if (cur.length > 0) {
          appendComment(tok, i);
          continue;
        }
        pushLine(`${indentUnit.repeat(depth)}${tok.raw}`);
        hadWsBeforeCurrent = false;
        continue;
      }
      if (tok.kind === 'lbrace') {
        const header = cur.trim();
        pushLine(`${indentUnit.repeat(depth)}${header ? `${header} {` : '{'}`);
        resetCur();
        lastSignificant = null;
        hadWsBeforeCurrent = false;
        depth++;
        continue;
      }
      if (tok.kind === 'rbrace') {
        flushCur();
        depth = Math.max(0, depth - 1);
        pushLine(`${indentUnit.repeat(depth)}}`);
        continue;
      }
      if (tok.kind === 'lparen' || tok.kind === 'lbracket') {
        parenDepth++;
        appendToken(tok, i);
        continue;
      }
      if (tok.kind === 'rparen' || tok.kind === 'rbracket') {
        parenDepth = Math.max(0, parenDepth - 1);
        appendToken(tok, i);
        continue;
      }
      if (tok.kind === 'semi') {
        if (parenDepth === 0) {
          // `--var: ;` holds a valid empty value.
          const last = lastSignificant as CssToken | null;
          append(last?.kind === 'colon' && hadWsBeforeCurrent ? ' ;' : ';');
          flushCur();
        } else {
          appendToken(tok, i);
        }
        continue;
      }
      appendToken(tok, i);
    }
    flushCur();
  } catch (err) {
    if (err instanceof RangeError && err.message === 'OUTPUT_TOO_LARGE') {
      return {
        ok: false,
        diagnostics: [
          errAt(
            input,
            0,
            'OUTPUT_TOO_LARGE',
            `Formatted CSS output exceeds the ${CSS_MAX_OUTPUT_BYTES.toLocaleString('en-US')} byte limit.`,
          ),
        ],
      };
    }
    throw err;
  }

  return { ok: true, output: lines.join('\n'), diagnostics: [] };
}

/**
 * Safe CSS minifier preserving custom properties, /*! *\/ comments, calc() spacing, and cascade order.
 * Restructure (off by default) keeps source rules intact; when enabled, drops empty rulesets and trailing semicolons only.
 */
export function minifyCss(
  input: string,
  options: CssMinifyOptions = {},
  ctx?: EngineContext,
): EngineResult {
  const inputBytes = utf8ByteLength(input);
  if (inputBytes > CSS_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Input is ${inputBytes.toLocaleString('en-US')} bytes; the limit is ${CSS_HARD_BYTES.toLocaleString('en-US')} bytes (10 MiB).`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  if (input.trim().length === 0) {
    return {
      ok: false,
      diagnostics: [
        errAt(input, 0, 'CSS_EMPTY_INPUT', 'Input is empty or contains whitespace only.'),
      ],
    };
  }

  const lex = tokenizeCss(input, ctx);
  if (!lex.ok) return lex;
  const restructure = options.restructure === true;

  // Drop comments, but remember whether white space or only a comment separated two tokens.
  interface Entry {
    tok: CssToken;
    gap: 'none' | 'comment' | 'space';
  }
  const kept: Entry[] = [];
  let gap: Entry['gap'] = 'none';
  for (const tok of lex.tokens) {
    if (tok.kind === 'ws') {
      gap = 'space';
      continue;
    }
    if (tok.kind === 'comment' && !tok.importantComment) {
      if (gap === 'none') gap = 'comment';
      continue;
    }
    // Cleanup: no semicolon before a closing brace. The gap stays for `--blank: ;`.
    if (restructure && tok.kind === 'rbrace') {
      let last = kept[kept.length - 1];
      while (last?.tok.kind === 'semi') {
        kept.pop();
        gap = last.gap;
        last = kept[kept.length - 1];
      }
    }
    kept.push({ tok, gap });
    gap = 'none';
  }

  /** First boundary token at or after each index: tells a selector from a declaration. */
  const endsWithBlock = new Uint8Array(kept.length + 1);
  for (let k = kept.length - 1; k >= 0; k--) {
    const kind = kept[k]?.tok.kind;
    endsWithBlock[k] =
      kind === 'lbrace'
        ? 1
        : kind === 'semi' || kind === 'rbrace'
          ? 0
          : (endsWithBlock[k + 1] ?? 0);
  }

  const chunks: string[] = [];
  let prev: CssToken | null = null;
  let carriedGap: Entry['gap'] = 'none';
  // The selector or declaration being read, and the blocks around it.
  interface Run {
    chunk: number;
    before: CssToken | null;
    first: CssToken | null;
    second: CssToken | null;
    hasComment: boolean;
  }
  const newRun = (): Run => ({
    chunk: chunks.length,
    before: prev,
    first: null,
    second: null,
    hasComment: false,
  });
  let run = newRun();
  const blocks: { run: Run; bodyChunk: number }[] = [];

  for (let i = 0; i < kept.length; i++) {
    const entry = kept[i];
    if (!entry) continue;
    const { tok } = entry;
    if (tok.kind === 'comment') {
      if (entry.gap !== 'none') carriedGap = 'space';
      else if (carriedGap === 'none') carriedGap = 'comment';
      chunks.push(tok.raw);
      if (run.first) run.hasComment = true;
      else run.chunk = chunks.length;
      continue;
    }

    const between = entry.gap === 'space' || carriedGap === 'space' ? 'space' : entry.gap;
    carriedGap = 'none';
    if (prev && between !== 'none') {
      // `--var: ;` holds a valid empty value.
      const isBlankValue =
        prev.kind === 'colon' && (tok.kind === 'semi' || tok.kind === 'rbrace') && !run.hasComment;
      const context: CssContext =
        (run.first ?? tok).kind === 'at-keyword'
          ? 'at-rule'
          : endsWithBlock[i] === 1
            ? 'selector'
            : 'value';
      const needed =
        between === 'space' ? !canDropSpace(prev, tok, context) : wouldMerge(prev, tok);
      if (isBlankValue || needed) chunks.push(' ');
    }

    if (tok.kind === 'rbrace') {
      const block = blocks.pop();
      if (restructure && block && block.bodyChunk === chunks.length && isRemovable(block.run)) {
        chunks.length = block.run.chunk;
        prev = block.run.before;
        run = newRun();
        continue;
      }
    }

    chunks.push(tok.raw);
    prev = tok;
    if (tok.kind === 'lbrace') blocks.push({ run, bodyChunk: chunks.length });
    if (tok.kind === 'lbrace' || tok.kind === 'rbrace' || tok.kind === 'semi') run = newRun();
    else if (!run.first) run.first = tok;
    else if (!run.second) run.second = tok;
  }

  /** An empty `@layer a {}` or `@keyframes a {}` still has an effect, and `--x: {}` is a value. */
  function isRemovable({ first, second, hasComment }: Run): boolean {
    if (!first || hasComment) return false;
    if (first.kind === 'at-keyword') return /^@(?:media|supports|container)$/i.test(first.raw);
    return !(first.raw.startsWith('--') && second?.kind === 'colon');
  }

  const output = chunks.join('');

  // Verify minified output still lexes cleanly
  if (output.length > 0) {
    const check = tokenizeCss(output);
    if (!check.ok) {
      return check;
    }
  }

  return { ok: true, output, diagnostics: [] };
}
