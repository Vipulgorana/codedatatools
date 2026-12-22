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
      i += 2;
      while (i < n && isIdentCont(input.charCodeAt(i))) i++;
      tokens.push({ kind: 'at-keyword', raw: input.slice(start, i), offset: start });
      continue;
    }

    // #hash
    if (code === 0x23 && isIdentCont(input.charCodeAt(i + 1))) {
      const start = i;
      i += 2;
      while (i < n && isIdentCont(input.charCodeAt(i))) i++;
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

    // Identifier / custom property (--foo)
    if (
      isIdentStart(code) &&
      !(
        code === 0x2d &&
        !isIdentStart(input.charCodeAt(i + 1)) &&
        !isDigit(input.charCodeAt(i + 1))
      )
    ) {
      const start = i;
      i++;
      while (i < n && isIdentCont(input.charCodeAt(i))) i++;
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

function isSelectorSpaceSensitive(a: CssToken, b: CssToken): boolean {
  // Never collapse whitespace between ancestor selector and pseudo-class/element (`div :hover` vs `div:hover`)
  const aSel =
    a.kind === 'ident' ||
    a.kind === 'hash' ||
    a.kind === 'rbracket' ||
    a.kind === 'rparen' ||
    a.raw === '*';
  const bSel =
    b.kind === 'ident' ||
    b.kind === 'hash' ||
    b.kind === 'lbracket' ||
    b.kind === 'colon' ||
    b.raw === '.' ||
    b.raw === '*';
  if (aSel && bSel) return true;
  if (a.raw === '.' && b.kind === 'ident') return false;
  return false;
}

function needsMinifiedSpace(prev: CssToken, next: CssToken, inMathParen: boolean): boolean {
  // Critical CSS media query rule: `@media screen and (` cannot become `and(`
  if (prev.kind === 'ident' && next.kind === 'lparen' && /^(and|or|not|only)$/i.test(prev.raw)) {
    return true;
  }
  // CSS calc() / min() / max() / clamp(): preserve spaces around + and -
  if (
    inMathParen &&
    ((prev.kind === 'op' && (prev.raw === '+' || prev.raw === '-')) ||
      (next.kind === 'op' && (next.raw === '+' || next.raw === '-')) ||
      (next.kind === 'number' && (next.raw.startsWith('+') || next.raw.startsWith('-'))))
  ) {
    // Allow minus immediately after '(' or ',' without extra leading space, otherwise keep space around +/-
    if (prev.kind === 'lparen' || prev.kind === 'comma') return false;
    return true;
  }
  // Separate adjacent word/number/hash/url/string/rparen value tokens cleanly
  if (
    (prev.kind === 'ident' ||
      prev.kind === 'at-keyword' ||
      prev.kind === 'hash' ||
      prev.kind === 'number' ||
      prev.kind === 'string' ||
      prev.kind === 'url' ||
      prev.kind === 'rparen' ||
      prev.kind === 'rbracket') &&
    (next.kind === 'ident' ||
      next.kind === 'hash' ||
      next.kind === 'number' ||
      next.kind === 'string' ||
      next.kind === 'url' ||
      next.kind === 'lbracket' ||
      next.raw === '*')
  ) {
    return true;
  }
  // Keep space between selector atom and pseudo-class/combinator `.btn :hover`
  if (isSelectorSpaceSensitive(prev, next)) return true;
  // Preserve space after '!' only if next isn't 'important' — actually '!important' works without space, kept safe
  return false;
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
  };

  const appendToken = (tok: CssToken, tokIndex: number) => {
    if (cur.length === 0) {
      append(tok.raw);
    } else if (tok.kind === 'colon') {
      // Declaration colon (`prop: value`) vs selector space before pseudo (`a :hover`) vs (`a:hover`, `a::before`)
      append(hadWsBeforeCurrent && !curHasColon && lastSignificant?.kind !== 'colon' ? ' :' : ':');
    } else if (tok.kind === 'semi' || tok.kind === 'rparen' || tok.kind === 'rbracket') {
      append(tok.raw);
    } else if (tok.kind === 'comma') {
      append(', ');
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
    } else if (
      hadWsBeforeCurrent ||
      (lastSignificant && needsMinifiedSpace(lastSignificant, tok, true))
    ) {
      append(` ${tok.raw}`);
    } else {
      append(tok.raw);
    }
    lastSignificant = tok;
    hadWsBeforeCurrent = false;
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
        const lastTok = lastSignificant as CssToken | null;
        if (cur.trim().length > 0 && lastTok?.kind !== 'semi') {
          flushCur();
        }
        if (cur.trim().length > 0) flushCur();
        pushLine(`${indentUnit.repeat(depth)}${tok.raw}`);
        hadWsBeforeCurrent = false;
        lastSignificant = null;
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
          append(';');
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

  // Drop non-important comments first while tracking whether whitespace separated remaining tokens
  const kept: { tok: CssToken; hadWsBefore: boolean }[] = [];
  let pendingWs = false;
  for (const tok of lex.tokens) {
    if (tok.kind === 'ws') {
      pendingWs = true;
      continue;
    }
    if (tok.kind === 'comment' && !tok.importantComment) {
      pendingWs = true;
      continue;
    }
    kept.push({ tok, hadWsBefore: pendingWs });
    pendingWs = false;
  }

  const filtered = restructure
    ? (() => {
        // Optional structural cleanup: drop empty selector `{}` blocks and redundant ';' immediately before '}'
        const pass1: { tok: CssToken; hadWsBefore: boolean }[] = [];
        for (let i = 0; i < kept.length; i++) {
          const item = kept[i];
          if (!item) continue;
          if (item.tok.kind === 'semi' && kept[i + 1]?.tok.kind === 'rbrace') {
            continue;
          }
          pass1.push(item);
        }
        return pass1;
      })()
    : kept;

  const chunks: string[] = [];
  let parenDepth = 0;
  let mathParenDepth = 0;
  const parenTypes: boolean[] = [];
  let prev: CssToken | null = null;

  for (let i = 0; i < filtered.length; i++) {
    const entry = filtered[i];
    if (!entry) continue;
    const { tok, hadWsBefore } = entry;

    // Optional empty rule drop in restructure mode (`selector{}`) when selector ends at lbrace followed directly by rbrace
    if (restructure && tok.kind === 'lbrace' && filtered[i + 1]?.tok.kind === 'rbrace') {
      // Remove preceding selector tokens back to previous '}' / ';' / comment / start
      while (chunks.length > 0) {
        const last = chunks[chunks.length - 1];
        if (last === '}' || last === ';' || last?.endsWith('*/')) break;
        chunks.pop();
      }
      i++; // skip '}'
      prev = filtered[i]?.tok ?? prev;
      continue;
    }

    if (prev && prev.kind !== 'comment' && tok.kind !== 'comment') {
      // Custom property blank fallback preservation (`--var: ;`)
      const isCustomPropEmptyColon =
        prev.kind === 'colon' && hadWsBefore && (tok.kind === 'semi' || tok.kind === 'rbrace');

      if (
        isCustomPropEmptyColon ||
        (hadWsBefore && needsMinifiedSpace(prev, tok, mathParenDepth > 0))
      ) {
        chunks.push(' ');
      }
    }

    if (tok.kind === 'lparen') {
      const isMath = prev?.kind === 'ident' && /^(calc|min|max|clamp|sin|cos|tan)$/i.test(prev.raw);
      parenDepth++;
      const enterMath = isMath || mathParenDepth > 0;
      parenTypes.push(enterMath);
      if (enterMath) mathParenDepth++;
    } else if (tok.kind === 'rparen') {
      parenDepth = Math.max(0, parenDepth - 1);
      const wasMath = parenTypes.pop();
      if (wasMath) mathParenDepth = Math.max(0, mathParenDepth - 1);
    }

    chunks.push(tok.raw);
    prev = tok;
  }

  void parenDepth;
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
