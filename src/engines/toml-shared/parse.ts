import type { Diagnostic } from '../../workspace/contracts';
import { textLocation } from '../json-shared/location';

export const TOML_CODES = [
  'TOML_SYNTAX',
  'TOML_KEY',
  'TOML_DUPLICATE_KEY',
  'TOML_TABLE_CONFLICT',
  'TOML_STRING',
  'TOML_NUMBER',
  'TOML_DATE',
  'TOML_VALUE',
  'TOML_CONTROL_CHARACTER',
  'INPUT_TOO_COMPLEX',
] as const;
export type TomlCode = (typeof TOML_CODES)[number];

export interface TomlTable {
  kind: 'table';
  entries: Map<string, TomlValue>;
  /**
   * How the table came to be, because TOML allows adding to it only in some cases: `implicit` is
   * the `a` of `[a.b]`, `dotted` the `a` of `a.b = 1`, `closed` an inline table.
   */
  origin: 'implicit' | 'header' | 'dotted' | 'closed';
}
export type TomlValue =
  | TomlTable
  | { kind: 'array'; items: TomlValue[]; ofTables: boolean }
  | { kind: 'string'; value: string }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'integer'; value: bigint; offset: number }
  /** `text` is a JSON number, or `nan`, `inf` or `-inf`. */
  | { kind: 'float'; text: string; offset: number }
  | { kind: 'date'; value: string };

class TomlError extends Error {
  constructor(
    readonly code: TomlCode,
    message: string,
    readonly offset: number,
  ) {
    super(message);
  }
}

const MAX_DEPTH = 100;
const MAX_VALUES = 5_000_000;
const INT64_MAX = 2n ** 63n - 1n;

const DATE_TIME =
  /^(\d{4})-(\d\d)-(\d\d)(?:[Tt ](\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?([Zz]|[-+]\d\d:\d\d)?)?$/;
const TIME = /^(\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?$/;
const INTEGER = /^[-+]?(?:0|[1-9](?:_?\d)*)$/;
const PREFIXED = /^0(?:x[\dA-Fa-f](?:_?[\dA-Fa-f])*|o[0-7](?:_?[0-7])*|b[01](?:_?[01])*)$/;
const FLOAT =
  /^[-+]?(?:0|[1-9](?:_?\d)*)(?:\.\d(?:_?\d)*(?:[eE][-+]?\d(?:_?\d)*)?|[eE][-+]?\d(?:_?\d)*)$/;

const ESCAPES: Record<string, string> = {
  b: '\b',
  t: '\t',
  n: '\n',
  f: '\f',
  r: '\r',
  e: '\u001b',
  '"': '"',
  '\\': '\\',
};

const newTable = (origin: TomlTable['origin']): TomlTable => ({
  kind: 'table',
  entries: new Map(),
  origin,
});

/** Reads TOML 1.1, which includes every TOML 1.0 file. */
class Parser {
  private at = 0;
  private values = 0;
  private readonly root = newTable('header');

  constructor(private readonly text: string) {}

  private fail(code: TomlCode, message: string, offset = this.at): never {
    throw new TomlError(code, message, offset);
  }

  /** Spaces and tabs. */
  private blanks(): void {
    while (this.text[this.at] === ' ' || this.text[this.at] === '\t') this.at++;
  }

  private newline(): boolean {
    if (this.text[this.at] === '\n') this.at++;
    else if (this.text.startsWith('\r\n', this.at)) this.at += 2;
    else return false;
    return true;
  }

  private checkControl(offset: number): void {
    const code = this.text.charCodeAt(offset);
    if ((code < 32 && code !== 9) || code === 127)
      this.fail(
        'TOML_CONTROL_CHARACTER',
        code === 13
          ? 'There is a carriage return without a line feed. Lines end with LF or CRLF.'
          : `The control character U+${code.toString(16).toUpperCase().padStart(4, '0')} is not allowed here.`,
        offset,
      );
  }

  private comment(): void {
    if (this.text[this.at] !== '#') return;
    while (
      this.at < this.text.length &&
      this.text[this.at] !== '\n' &&
      !this.text.startsWith('\r\n', this.at)
    ) {
      this.checkControl(this.at);
      this.at++;
    }
  }

  /** Blanks, comments and line ends, as allowed inside arrays and inline tables. */
  private space(): void {
    do {
      this.blanks();
      this.comment();
    } while (this.newline());
  }

  private endOfLine(after: string): void {
    this.blanks();
    this.comment();
    if (this.at >= this.text.length || this.newline()) return;
    this.checkControl(this.at);
    this.fail('TOML_SYNTAX', `After ${after}, the line has to end. A comment starts with #.`);
  }

  parse(): TomlTable {
    if (this.text.startsWith('\ufeff')) this.at = 1;
    let current = this.root;
    for (;;) {
      this.space();
      if (this.at >= this.text.length) return this.root;
      if (this.text[this.at] === '[') current = this.header();
      else {
        this.keyValue(current, 0);
        this.endOfLine('a value');
      }
    }
  }

  private header(): TomlTable {
    const start = this.at;
    const many = this.text.startsWith('[[', start);
    this.at += many ? 2 : 1;
    this.blanks();
    const path = this.key();
    this.blanks();
    if (!this.text.startsWith(many ? ']]' : ']', this.at))
      this.fail('TOML_SYNTAX', `The table name has to end with ${many ? ']]' : ']'}.`);
    this.at += many ? 2 : 1;
    this.endOfLine('a table name');

    const name = path.join('.');
    let table = this.root;
    for (const part of path.slice(0, -1)) {
      let next = table.entries.get(part);
      if (!next) {
        next = newTable('implicit');
        table.entries.set(part, next);
      }
      if (next.kind === 'array' && next.ofTables) next = next.items.at(-1);
      if (next?.kind !== 'table' || next.origin === 'closed')
        this.fail(
          'TOML_TABLE_CONFLICT',
          `[${name}] cannot be added, because "${part}" already has a value that is complete.`,
          start,
        );
      table = next;
    }
    const last = path.at(-1) ?? '';
    const existing = table.entries.get(last);
    if (many) {
      const created = newTable('header');
      if (!existing) table.entries.set(last, { kind: 'array', items: [created], ofTables: true });
      else if (existing.kind === 'array' && existing.ofTables) existing.items.push(created);
      else
        this.fail(
          'TOML_TABLE_CONFLICT',
          `[[${name}]] starts a list of tables, but "${name}" is already defined as something else.`,
          start,
        );
      return created;
    }
    if (!existing) {
      const created = newTable('header');
      table.entries.set(last, created);
      return created;
    }
    if (existing.kind === 'table' && existing.origin === 'implicit') {
      existing.origin = 'header';
      return existing;
    }
    return this.fail(
      existing.kind === 'table' ? 'TOML_DUPLICATE_KEY' : 'TOML_TABLE_CONFLICT',
      `"${name}" is defined twice. Put all its keys under one [${name}].`,
      start,
    );
  }

  private keyValue(table: TomlTable, depth: number): void {
    const start = this.at;
    const path = this.key();
    this.blanks();
    if (this.text[this.at] !== '=')
      this.fail('TOML_SYNTAX', `There has to be a = after the key "${path.join('.')}".`);
    this.at++;
    this.blanks();
    let target = table;
    for (const part of path.slice(0, -1)) {
      let next = target.entries.get(part);
      if (!next) {
        next = newTable('dotted');
        target.entries.set(part, next);
      }
      if (next.kind !== 'table' || next.origin !== 'dotted')
        this.fail(
          'TOML_TABLE_CONFLICT',
          `"${path.join('.')}" cannot be added, because "${part}" is already defined elsewhere.`,
          start,
        );
      target = next;
    }
    const last = path.at(-1) ?? '';
    if (target.entries.has(last))
      this.fail('TOML_DUPLICATE_KEY', `The key "${path.join('.')}" is defined twice.`, start);
    target.entries.set(last, this.value(depth));
  }

  private key(): string[] {
    const parts: string[] = [];
    for (;;) {
      const quote = this.text[this.at];
      if (quote === '"' || quote === "'") {
        if (this.text.startsWith(quote.repeat(3), this.at))
          this.fail('TOML_KEY', 'A key cannot be a text with three quotes.');
        parts.push(this.string());
      } else {
        const start = this.at;
        while (/[\w-]/.test(this.text[this.at] ?? '')) this.at++;
        if (this.at === start) {
          this.checkControl(this.at);
          this.fail(
            'TOML_KEY',
            'A key is missing here. Keys have letters A to Z, digits, _ and -. Put other keys in quotes.',
          );
        }
        parts.push(this.text.slice(start, this.at));
      }
      const end = this.at;
      this.blanks();
      if (this.text[this.at] !== '.') {
        this.at = end;
        return parts;
      }
      this.at++;
      this.blanks();
    }
  }

  private value(depth: number): TomlValue {
    if (depth > MAX_DEPTH || ++this.values > MAX_VALUES)
      this.fail(
        'INPUT_TOO_COMPLEX',
        `The file has more than ${MAX_DEPTH} levels or ${MAX_VALUES.toLocaleString('en')} values.`,
      );
    const c = this.text[this.at];
    if (c === '"' || c === "'") return { kind: 'string', value: this.string() };
    if (c === '[') return this.array(depth);
    if (c === '{') return this.inlineTable(depth);
    return this.scalar();
  }

  private array(depth: number): TomlValue {
    const start = this.at++;
    const items: TomlValue[] = [];
    for (;;) {
      this.space();
      if (this.text[this.at] === ']') break;
      if (this.at >= this.text.length)
        this.fail('TOML_SYNTAX', 'This list is not closed. A ] is missing.', start);
      items.push(this.value(depth + 1));
      this.space();
      if (this.text[this.at] === ',') this.at++;
      else if (this.text[this.at] !== ']')
        this.fail('TOML_SYNTAX', 'There has to be a comma or a ] after a value in a list.');
    }
    this.at++;
    return { kind: 'array', items, ofTables: false };
  }

  private inlineTable(depth: number): TomlValue {
    const start = this.at++;
    const table = newTable('dotted');
    for (;;) {
      this.space();
      if (this.text[this.at] === '}') break;
      if (this.at >= this.text.length)
        this.fail('TOML_SYNTAX', 'This table is not closed. A } is missing.', start);
      this.keyValue(table, depth + 1);
      this.space();
      if (this.text[this.at] === ',') this.at++;
      else if (this.text[this.at] !== '}')
        this.fail('TOML_SYNTAX', 'There has to be a comma or a } after a value in { }.');
    }
    this.at++;
    const close = (t: TomlTable) => {
      t.origin = 'closed';
      for (const v of t.entries.values()) if (v.kind === 'table' && v.origin === 'dotted') close(v);
    };
    close(table);
    return table;
  }

  private string(): string {
    const start = this.at;
    const quote = this.text[start] ?? '"';
    const literal = quote === "'";
    const many = this.text.startsWith(quote.repeat(3), start);
    const end = many ? quote.repeat(3) : quote;
    this.at += end.length;
    if (many) this.newline();
    let out = '';
    for (;;) {
      if (this.at >= this.text.length)
        this.fail('TOML_STRING', `This text is not closed. ${end} is missing.`, start);
      if (this.text.startsWith(end, this.at)) {
        this.at += end.length;
        // Up to two quotes may stand directly before the closing three.
        for (let i = 0; many && i < 2 && this.text[this.at] === quote; i++) {
          out += quote;
          this.at++;
        }
        return out;
      }
      const c = this.text[this.at] ?? '';
      if (c === '\n' || this.text.startsWith('\r\n', this.at)) {
        if (!many)
          this.fail(
            'TOML_STRING',
            `This text is not closed on its line. ${end} is missing. Text with several lines needs three quotes.`,
            start,
          );
        this.newline();
        out += '\n';
      } else if (c === '\\' && !literal) out += this.escape(many);
      else {
        this.checkControl(this.at);
        out += c;
        this.at++;
      }
    }
  }

  private escape(many: boolean): string {
    const start = this.at++;
    const c = this.text[this.at] ?? '';
    const length = { x: 2, u: 4, U: 8 }[c];
    if (length) {
      const hex = this.text.slice(this.at + 1, this.at + 1 + length);
      const code = /^[\dA-Fa-f]+$/.test(hex) ? Number.parseInt(hex, 16) : Number.NaN;
      if (
        hex.length < length ||
        Number.isNaN(code) ||
        code > 0x10ffff ||
        (code >= 0xd800 && code <= 0xdfff)
      )
        this.fail(
          'TOML_STRING',
          `\\${c} needs the ${length} hex digits of a Unicode character.`,
          start,
        );
      this.at += 1 + length;
      return String.fromCodePoint(code);
    }
    const plain = Object.hasOwn(ESCAPES, c) ? ESCAPES[c] : undefined;
    if (plain !== undefined) {
      this.at++;
      return plain;
    }
    if (many) {
      // A backslash at the end of a line drops the line end and the space after it.
      this.blanks();
      if (this.newline()) {
        do this.blanks();
        while (this.newline());
        return '';
      }
    }
    return this.fail(
      'TOML_STRING',
      `\\${c} is not an escape in TOML. Write \\\\ for a backslash, or use single quotes, as in 'C:\\Users'.`,
      start,
    );
  }

  private scalar(): TomlValue {
    const start = this.at;
    while (/[\w+\-.:]/.test(this.text[this.at] ?? '')) this.at++;
    // A space may separate the date and the time.
    if (
      /^\d{4}-\d\d-\d\d$/.test(this.text.slice(start, this.at)) &&
      /^ \d\d:/.test(this.text.slice(this.at, this.at + 4))
    ) {
      this.at++;
      while (/[\w+\-.:]/.test(this.text[this.at] ?? '')) this.at++;
    }
    const word = this.text.slice(start, this.at);
    if (word === '') {
      this.checkControl(this.at);
      this.fail('TOML_VALUE', 'A value is missing here.', start);
    }
    if (word === 'true' || word === 'false') return { kind: 'boolean', value: word === 'true' };
    if (/^[-+]?(?:inf|nan)$/.test(word))
      return {
        kind: 'float',
        text: word.endsWith('nan') ? 'nan' : word.replace('+', ''),
        offset: start,
      };
    const digits = word.replaceAll('_', '').replace(/^\+/, '');
    if (INTEGER.test(word) || PREFIXED.test(word)) {
      const value = digits.startsWith('-') ? -BigInt(digits.slice(1)) : BigInt(digits);
      if (value > INT64_MAX || value < -INT64_MAX - 1n)
        this.fail('TOML_NUMBER', `${word} is too large. TOML integers have 64 bits.`, start);
      return { kind: 'integer', value, offset: start };
    }
    if (FLOAT.test(word)) return { kind: 'float', text: digits, offset: start };
    const date = this.date(word, start);
    if (date) return date;
    if (/^[-+]?[\d.]/.test(word))
      this.fail(
        'TOML_NUMBER',
        /^[-+]?0\d/.test(word)
          ? `${word} starts with a zero. Put it in quotes, or remove the zero.`
          : `${word} is not a number. Put it in quotes if it is text.`,
        start,
      );
    return this.fail(
      'TOML_VALUE',
      /^(?:true|false)$/i.test(word)
        ? `Write ${word.toLowerCase()} in small letters.`
        : word === 'null'
          ? 'TOML has no null. Leave the key out instead.'
          : `Text needs quotes, as in "${word}".`,
      start,
    );
  }

  private date(word: string, start: number): TomlValue | null {
    const full = DATE_TIME.exec(word);
    const time = full ? null : TIME.exec(word);
    if (!full && !time) return null;
    const [, year = '', month = '', day = ''] = full ?? [];
    const [hour, minute, second, fraction = '', zone = ''] = (
      full ? full.slice(4) : (time?.slice(1) ?? [])
    ) as (string | undefined)[];
    const wrong = (what: string) =>
      this.fail('TOML_DATE', `${word} is not a real date or time: ${what}.`, start);
    if (full) {
      const days = new Date(Date.UTC(2000, Number(month), 0)).getUTCDate();
      const y = Number(year);
      const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
      if (Number(month) < 1 || Number(month) > 12) wrong('months go from 01 to 12');
      if (Number(day) < 1 || Number(day) > (month === '02' && !leap ? 28 : days))
        wrong('this month does not have that day');
    }
    if (Number(hour ?? 0) > 23 || Number(minute ?? 0) > 59 || Number(second ?? 0) > 60)
      wrong('times go from 00:00:00 to 23:59:59');
    if (/\d/.test(zone) && (Number(zone.slice(1, 3)) > 23 || Number(zone.slice(4)) > 59))
      wrong('the offset at the end is too large');
    const clock =
      hour === undefined
        ? ''
        : `${hour}:${minute ?? ''}:${second ?? '00'}${fraction}${zone.toUpperCase()}`;
    return {
      kind: 'date',
      value: full ? `${year}-${month}-${day}${clock && `T${clock}`}` : clock,
    };
  }
}

export type TomlResult =
  { ok: true; root: TomlTable } | { ok: false; diagnostics: [Diagnostic & { code: TomlCode }] };

export function parseToml(text: string): TomlResult {
  try {
    return { ok: true, root: new Parser(text).parse() };
  } catch (error) {
    if (!(error instanceof TomlError)) throw error;
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: error.code,
          message: error.message,
          ...textLocation(text, error.offset),
        },
      ],
    };
  }
}
