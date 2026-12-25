import type { Engine, EngineResult } from '../../workspace/contracts';

export interface AsciiRow {
  code: number;
  hex: string;
  octal: string;
  binary: string;
  /** The character, or the short name of a control character such as LF. */
  char: string;
  name: string;
  /** How to write it in most programming languages, for control characters. */
  escape?: string;
  html?: string;
}

const CONTROL =
  'NUL Null|SOH Start of heading|STX Start of text|ETX End of text (Ctrl+C)|EOT End of transmission (Ctrl+D)|ENQ Enquiry|ACK Acknowledge|BEL Bell|' +
  'BS Backspace|HT Horizontal tab|LF Line feed|VT Vertical tab|FF Form feed|CR Carriage return|SO Shift out|SI Shift in|DLE Data link escape|' +
  'DC1 Device control 1 (XON)|DC2 Device control 2|DC3 Device control 3 (XOFF)|DC4 Device control 4|NAK Negative acknowledge|SYN Synchronous idle|' +
  'ETB End of block|CAN Cancel|EM End of medium|SUB Substitute (Ctrl+Z)|ESC Escape|FS File separator|GS Group separator|RS Record separator|US Unit separator';
const SIGNS =
  'Space|Exclamation mark|Quotation mark|Number sign|Dollar sign|Percent sign|Ampersand|Apostrophe|Left parenthesis|Right parenthesis|' +
  'Asterisk|Plus sign|Comma|Hyphen or minus|Full stop|Slash';
const AFTER_9 =
  'Colon|Semicolon|Less-than sign|Equals sign|Greater-than sign|Question mark|At sign';
const AFTER_Z = 'Left square bracket|Backslash|Right square bracket|Caret|Underscore|Backtick';
const LAST = 'Left curly bracket|Vertical bar|Right curly bracket|Tilde';
const DIGITS = 'zero one two three four five six seven eight nine'.split(' ');
const ESCAPES: Record<number, string> = {
  0: '\\0',
  7: '\\a',
  8: '\\b',
  9: '\\t',
  10: '\\n',
  11: '\\v',
  12: '\\f',
  13: '\\r',
  27: '\\x1b',
  34: '\\"',
  39: "\\'",
  92: '\\\\',
};
const HTML: Record<number, string> = {
  34: '&quot;',
  38: '&amp;',
  39: '&apos;',
  60: '&lt;',
  62: '&gt;',
};

function nameOf(code: number): string {
  if (code < 32) return (CONTROL.split('|')[code] ?? '').replace(/^\S+ /, '');
  if (code === 127) return 'Delete';
  if (code < 48) return SIGNS.split('|')[code - 32] ?? '';
  if (code < 58) return `Digit ${DIGITS[code - 48]}`;
  if (code < 65) return AFTER_9.split('|')[code - 58] ?? '';
  if (code < 91) return `Capital letter ${String.fromCharCode(code)}`;
  if (code < 97) return AFTER_Z.split('|')[code - 91] ?? '';
  if (code < 123) return `Small letter ${String.fromCharCode(code)}`;
  return LAST.split('|')[code - 123] ?? '';
}

export const ASCII: readonly AsciiRow[] = Array.from({ length: 128 }, (_, code) => {
  const escape = ESCAPES[code];
  const html = HTML[code];
  return {
    code,
    hex: code.toString(16).toUpperCase().padStart(2, '0'),
    octal: code.toString(8).padStart(3, '0'),
    binary: code.toString(2).padStart(8, '0'),
    char:
      code < 32
        ? ((CONTROL.split('|')[code] ?? '').split(' ')[0] ?? '')
        : code === 32
          ? 'SP'
          : code === 127
            ? 'DEL'
            : String.fromCharCode(code),
    name: nameOf(code),
    ...(escape && { escape }),
    ...(html && { html }),
  };
});

export const ASCII_CODES = ['ASCII_NOTHING_FOUND'] as const;

/** Rows that fit a search: a character, a code in any base, a name or an escape. */
export function searchAscii(query: string): AsciiRow[] {
  const text = query === ' ' ? ' ' : query.trim();
  if (text === '') return [...ASCII];
  // One character means itself, so that "7" finds the digit first and then code 7.
  const exact = [...text].length === 1 ? ASCII.filter((r) => r.code === text.charCodeAt(0)) : [];
  const lower = text.toLowerCase();
  const number = /^(?:0x|\\x|&#x|u\+)?([0-9a-f]{1,4});?$/i.exec(text);
  const marked = /^(?:0x|\\x|&#x|u\+)/i.test(text);
  const others = ASCII.filter(
    (r) =>
      !exact.includes(r) &&
      ((number && marked && Number.parseInt(number[1] ?? '', 16) === r.code) ||
        (!marked &&
          /^\d+$/.test(text) &&
          (Number(text) === r.code || r.binary === text || r.octal === text)) ||
        (!marked && text.length === 2 && r.hex === text.toUpperCase()) ||
        r.escape === text ||
        r.html === lower ||
        `&#${r.code};` === lower ||
        r.char.toLowerCase() === lower ||
        (lower.length > 1 && !/^\d+$/.test(text) && r.name.toLowerCase().includes(lower))),
  );
  return [...exact, ...others];
}

export const engine: Engine<unknown> = (input): EngineResult => {
  const rows = searchAscii(input);
  if (rows.length === 0)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'ASCII_NOTHING_FOUND',
          message: `Nothing in ASCII fits "${input.trim().slice(0, 40)}". ASCII ends at 127, so letters such as é are not in it.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  return {
    ok: true,
    output: rows
      .slice(0, 128)
      .map(
        (r) =>
          `${r.char}  decimal ${r.code}, hex ${r.hex}, octal ${r.octal}, binary ${r.binary}  ${r.name}`,
      )
      .join('\n'),
    data: rows,
    diagnostics: [],
  };
};
