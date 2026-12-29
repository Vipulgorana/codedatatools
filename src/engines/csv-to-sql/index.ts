import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import {
  CsvSyntaxError,
  DELIMITER_NAMES,
  detectDelimiter,
  readRecords,
  type CsvInputDelimiter,
} from '../csv-to-json';
import { textLocation } from '../json-shared/location';

export type SqlDialect = 'postgresql' | 'mysql' | 'sqlite' | 'sqlserver';
export interface CsvToSqlOptions {
  delimiter?: CsvInputDelimiter;
  dialect?: SqlDialect;
  tableName?: string;
  hasHeader?: boolean;
  createTable?: boolean;
  /** Empty cells become NULL. Off: an empty text in text columns. */
  emptyIsNull?: boolean;
}
export const CSV_TO_SQL_CODES = [
  'CSV_NO_RECORDS',
  'CSV_UNTERMINATED_QUOTE',
  'CSV_TEXT_AFTER_QUOTE',
  'CSV_DELIMITER_DETECTED',
  'SQL_UNEVEN_ROW',
  'SQL_COLUMN_RENAMED',
  'SQL_NUL_REMOVED',
  'SQL_TABLE_TOO_WIDE',
  'INPUT_TOO_LARGE',
  'OUTPUT_TOO_LARGE',
] as const;
const HARD_BYTES = 50_000_000;
/** Every row is held in memory until the types of all columns are known. */
const MAX_ROWS = 5_000_000;
const MAX_OUTPUT = 200_000_000;
/** SQL Server takes at most 1,000 rows in one INSERT. */
const ROWS_PER_INSERT = 500;
/** The longest name a database keeps. PostgreSQL counts bytes and cuts silently. */
const NAME_LIMIT: Record<SqlDialect, { length: number; bytes?: true }> = {
  postgresql: { length: 63, bytes: true },
  mysql: { length: 64 },
  sqlite: { length: Infinity },
  sqlserver: { length: 128 },
};
/** MySQL and SQL Server keep one row in about 8 KB of a page, and MySQL declares at most 65,535. */
const PAGE_ROW_BYTES = 8000;
const MYSQL_DECLARED_BYTES = 65_535;
const VARCHAR_SIZES = [50, 100, 255, 1000, 4000];
/** SQLite keeps a decimal number as a float, which is exact up to 15 digits. */
const SQLITE_DIGITS = 15;

function shorten(name: string, dialect: SqlDialect, room = 0): string {
  const limit = NAME_LIMIT[dialect];
  let out = '';
  let size = room;
  // MariaDB refuses emoji and other characters outside the basic plane in names.
  for (const char of dialect === 'mysql' ? name.replace(/[\u{10000}-\u{10ffff}]/gu, '_') : name) {
    size += limit.bytes ? utf8ByteLength(char) : char.length;
    if (size > limit.length) break;
    out += char;
  }
  return out.trimEnd();
}

type Kind = 'integer' | 'bigint' | 'decimal' | 'boolean' | 'date' | 'timestamp' | 'text';
const TYPES: Record<SqlDialect, Record<Kind, string>> = {
  postgresql: {
    integer: 'integer',
    bigint: 'bigint',
    decimal: 'numeric',
    boolean: 'boolean',
    date: 'date',
    timestamp: 'timestamp',
    text: 'text',
  },
  mysql: {
    integer: 'INT',
    bigint: 'BIGINT',
    decimal: 'DECIMAL',
    boolean: 'BOOLEAN',
    date: 'DATE',
    timestamp: 'DATETIME',
    text: 'VARCHAR',
  },
  sqlite: {
    integer: 'INTEGER',
    bigint: 'INTEGER',
    decimal: 'NUMERIC',
    boolean: 'INTEGER',
    date: 'TEXT',
    timestamp: 'TEXT',
    text: 'TEXT',
  },
  sqlserver: {
    integer: 'INT',
    bigint: 'BIGINT',
    decimal: 'DECIMAL',
    boolean: 'BIT',
    date: 'DATE',
    timestamp: 'DATETIME2',
    text: 'NVARCHAR',
  },
};

const INTEGER = /^-?(?:0|[1-9]\d{0,17})$/;
const DECIMAL = /^-?(?:0|[1-9]\d{0,17})\.\d{1,12}$/;
const DATE = /^(\d{4})-(\d\d)-(\d\d)$/;
const TIMESTAMP = /^(\d{4}-\d\d-\d\d)[T ](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/;

function isDate(text: string): boolean {
  const match = DATE.exec(text);
  if (!match || Number(match[1]) < 1000) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

function kindOf(text: string): Kind {
  if (INTEGER.test(text)) return Math.abs(Number(text)) <= 2_147_483_647 ? 'integer' : 'bigint';
  if (DECIMAL.test(text)) return 'decimal';
  if (/^(?:true|false)$/i.test(text)) return 'boolean';
  if (isDate(text)) return 'date';
  const time = TIMESTAMP.exec(text);
  return time && isDate(time[1] ?? '') ? 'timestamp' : 'text';
}

/** The type that holds both. */
function join(a: Kind | undefined, b: Kind): Kind {
  if (a === undefined || a === b) return b;
  const numbers: Kind[] = ['integer', 'bigint', 'decimal'];
  if (numbers.includes(a) && numbers.includes(b))
    return numbers[Math.max(numbers.indexOf(a), numbers.indexOf(b))] ?? 'text';
  return 'text';
}

function quoteName(name: string, dialect: SqlDialect): string {
  if (dialect === 'mysql') return `\`${name.replaceAll('`', '``')}\``;
  if (dialect === 'sqlserver') return `[${name.replaceAll(']', ']]')}]`;
  return `"${name.replaceAll('"', '""')}"`;
}

function literal(text: string, kind: Kind, dialect: SqlDialect): string {
  if (kind === 'integer' || kind === 'bigint' || kind === 'decimal') return text;
  if (kind === 'boolean') {
    const yes = text.toLowerCase() === 'true';
    return dialect === 'postgresql' || dialect === 'mysql'
      ? String(yes).toUpperCase()
      : yes
        ? '1'
        : '0';
  }
  if (kind === 'timestamp' && dialect !== 'sqlite') {
    // One spelling with seconds, which every server reads whatever its language is.
    const whole = /T\d\d:\d\d$| \d\d:\d\d$/.test(text) ? `${text}:00` : text;
    return `'${dialect === 'sqlserver' ? whole.replace(' ', 'T') : whole.replace('T', ' ')}'`;
  }
  // MySQL reads a backslash as the start of an escape, the others as a character.
  const slashed =
    dialect === 'mysql'
      ? text.replaceAll('\\', '\\\\')
      : // SQL Server drops a backslash and the line break after it, so both are written twice.
        dialect === 'sqlserver'
        ? text.replace(/\\(\r?\n)/g, '\\\\$1$1')
        : text;
  const escaped = slashed.replaceAll("'", "''");
  return `${dialect === 'sqlserver' && kind === 'text' ? 'N' : ''}'${escaped}'`;
}

export const engine: Engine<CsvToSqlOptions | undefined> = (input, options, ctx): EngineResult => {
  const dialect = options?.dialect ?? 'postgresql';
  const hasHeader = options?.hasHeader !== false;
  const emptyIsNull = options?.emptyIsNull !== false;
  const diagnostics: Diagnostic[] = [];
  const at = (
    severity: Diagnostic['severity'],
    code: (typeof CSV_TO_SQL_CODES)[number],
    message: string,
    offset = 0,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, offset) });
  const fail = (
    code: (typeof CSV_TO_SQL_CODES)[number],
    message: string,
    offset = 0,
  ): EngineResult => ({
    ok: false,
    diagnostics: [at('error', code, message, offset)],
  });
  if (utf8ByteLength(input) > HARD_BYTES)
    return fail('INPUT_TOO_LARGE', `The CSV is larger than ${formatBytes(HARD_BYTES)}.`);

  const start = input.charCodeAt(0) === 0xfeff ? 1 : 0;
  // No database but MySQL can hold the zero character in a text, and SQL text cannot carry it.
  const nul = input.indexOf('\0');
  if (nul >= 0) {
    diagnostics.push(
      at(
        'warning',
        'SQL_NUL_REMOVED',
        'Zero characters were removed, because SQL cannot hold them.',
        nul,
      ),
    );
    input = input.replaceAll('\0', '');
  }
  const chosen = options?.delimiter ?? 'auto';
  const separator =
    chosen === 'auto' ? detectDelimiter(input, start) : chosen === 'tab' ? '\t' : chosen;
  if (chosen === 'auto' && separator !== ',')
    diagnostics.push(
      at(
        'info',
        'CSV_DELIMITER_DETECTED',
        `Read the text as ${DELIMITER_NAMES[separator] ?? separator}-separated. Choose another delimiter if that is wrong.`,
        start,
      ),
    );
  const rows: { cells: string[]; offset: number }[] = [];
  try {
    for (const row of readRecords(input, start, separator, () => undefined)) {
      if (rows.length > MAX_ROWS)
        return fail(
          'INPUT_TOO_LARGE',
          `The CSV has more than ${MAX_ROWS.toLocaleString('en-US')} rows. Split it first.`,
        );
      rows.push(row);
    }
  } catch (error) {
    if (!(error instanceof CsvSyntaxError)) throw error;
    return fail(error.code as (typeof CSV_TO_SQL_CODES)[number], error.message, error.offset);
  }
  const header = hasHeader ? rows.shift() : undefined;
  const width = header?.cells.length ?? Math.max(0, ...rows.slice(0, 1).map((r) => r.cells.length));
  if (width === 0) return fail('CSV_NO_RECORDS', 'There are no rows, only blank lines.');

  const uneven = rows.find((row) => row.cells.length !== width);
  if (uneven)
    return fail(
      'SQL_UNEVEN_ROW',
      `This row has ${uneven.cells.length} ${uneven.cells.length === 1 ? 'value' : 'values'} and the first one ${width}. A text with a comma needs quotes around it.`,
      uneven.offset,
    );

  const used = new Set<string>();
  let renamed = '';
  const names = Array.from({ length: width }, (_, i) => {
    const wanted = header?.cells[i]?.trim() || `column_${i + 1}`;
    const short = shorten(wanted, dialect);
    let name = short;
    // Databases do not tell NAME from name inside one table.
    for (let n = 2; used.has(name.toLowerCase()); n++)
      name = `${shorten(wanted, dialect, `_${n}`.length)}_${n}`;
    if (name !== short)
      renamed ||= `"${short}" occurs twice, so the second one is called "${name}".`;
    else if (short !== wanted)
      renamed ||= `A column name is longer than this database allows and was cut to "${short}".`;
    used.add(name.toLowerCase());
    return name;
  });
  if (renamed) diagnostics.push(at('warning', 'SQL_COLUMN_RENAMED', renamed, header?.offset));

  const kinds: (Kind | undefined)[] = Array.from({ length: width }, () => undefined);
  const sizes = Array.from({ length: width }, () => ({
    chars: 0,
    whole: 1,
    decimals: 0,
    fraction: 0,
    empty: false,
  }));
  for (const { cells } of rows)
    for (const [i, text] of cells.entries()) {
      const size = sizes[i];
      if (!size) continue;
      if (text === '') size.empty = true;
      else {
        const kind = kindOf(text);
        kinds[i] = join(kinds[i], kind);
        size.chars = Math.max(size.chars, text.length);
        if (kind === 'integer' || kind === 'bigint' || kind === 'decimal') {
          const [whole = '', decimals = ''] = text.replace('-', '').split('.');
          size.whole = Math.max(size.whole, whole.length);
          size.decimals = Math.max(size.decimals, decimals.length);
        } else if (kind === 'timestamp') {
          size.fraction = Math.max(size.fraction, /\.(\d+)$/.exec(text)?.[1]?.length ?? 0);
        }
      }
    }

  if (dialect === 'sqlite')
    for (const [i, size] of sizes.entries())
      if (kinds[i] === 'decimal' && size.whole + size.decimals > SQLITE_DIGITS) kinds[i] = 'text';
  const widths = sizes.map((size, i) =>
    (kinds[i] ?? 'text') === 'text' ? VARCHAR_SIZES.find((n) => n >= size.chars) : undefined,
  );
  // A column of up to 255 bytes stays in the row; a longer one can leave a pointer there.
  const inRow = (i: number, bytes: number) =>
    (kinds[i] ?? 'text') !== 'text' ? 8 : bytes <= 255 ? bytes + 1 : 41;
  const mysqlText =
    dialect === 'mysql' &&
    (widths.reduce<number>((sum, w) => sum + (w ?? 0) * 4 + 2, 0) > MYSQL_DECLARED_BYTES ||
      widths.reduce<number>((sum, w, i) => sum + inRow(i, (w ?? 16_000) * 4), 0) > PAGE_ROW_BYTES);
  const tooWide =
    (dialect === 'mysql' &&
      widths.reduce<number>(
        (sum, w, i) => sum + inRow(i, mysqlText ? 1000 : (w ?? 16_000) * 4),
        0,
      ) > PAGE_ROW_BYTES) ||
    (dialect === 'sqlserver' &&
      rows[0] !== undefined &&
      rows.some(
        (row) =>
          row.cells.reduce(
            (sum, c, i) => sum + Math.min(c.length * 2, inRow(i, 1000) === 41 ? 24 : 8),
            0,
          ) > PAGE_ROW_BYTES,
      ));
  if (tooWide)
    diagnostics.push(
      at(
        'warning',
        'SQL_TABLE_TOO_WIDE',
        'This table may be wider than the database can hold in one row. If the import fails, split the columns over two tables.',
      ),
    );

  const typeOf = (i: number): string => {
    const kind = kinds[i] ?? 'text';
    const size = sizes[i];
    const name = TYPES[dialect][kind];
    if (!size) return name;
    // Without the number of places, MySQL rounds a fraction of a second away.
    if (kind === 'timestamp' && dialect === 'mysql' && size.fraction > 0)
      return `${name}(${size.fraction})`;
    if (kind === 'decimal' && (dialect === 'mysql' || dialect === 'sqlserver'))
      return `${name}(${size.whole + size.decimals + 2}, ${size.decimals})`;
    if (kind === 'text' && (dialect === 'mysql' || dialect === 'sqlserver')) {
      if (mysqlText) return size.chars > 16_000 ? 'LONGTEXT' : 'TEXT';
      const room = widths[i];
      if (room) return `${name}(${room})`;
      return dialect === 'mysql' ? 'LONGTEXT' : 'NVARCHAR(MAX)';
    }
    return name;
  };

  const table = (options?.tableName?.trim() || 'my_table')
    .split('.')
    .map((part) => quoteName(shorten(part, dialect), dialect))
    .join('.');
  const columns = names.map((name) => quoteName(name, dialect));
  const chunks: string[] = [];
  if (options?.createTable !== false)
    chunks.push(
      `CREATE TABLE ${table} (\n${columns
        .map(
          (name, i) =>
            `  ${name} ${typeOf(i)}${rows.length > 0 && !(sizes[i]?.empty && (emptyIsNull || kinds[i] !== 'text')) ? ' NOT NULL' : ''}`,
        )
        .join(',\n')}\n);\n`,
    );
  let length = 0;
  for (let from = 0; from < rows.length; from += ROWS_PER_INSERT) {
    ctx.progress(from, rows.length);
    const values = rows.slice(from, from + ROWS_PER_INSERT).map(
      ({ cells }) =>
        `  (${cells
          .map((text, i) => {
            const kind = kinds[i] ?? 'text';
            if (text === '' && (emptyIsNull || kind !== 'text')) return 'NULL';
            return literal(text, kind, dialect);
          })
          .join(', ')})`,
    );
    const chunk = `INSERT INTO ${table} (${columns.join(', ')}) VALUES\n${values.join(',\n')};\n`;
    length += chunk.length;
    if (length > MAX_OUTPUT)
      return fail(
        'OUTPUT_TOO_LARGE',
        `The SQL would be larger than ${formatBytes(MAX_OUTPUT)}. Split the CSV first.`,
      );
    chunks.push(chunk);
  }
  return { ok: true, output: chunks.join('\n'), diagnostics };
};
