import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { firstLoneSurrogateOffset, utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';

export type CsvInputDelimiter = 'auto' | ',' | ';' | 'tab' | '|';
export type CsvJsonShape = 'objects' | 'arrays';
export type CsvJsonIndent = '2' | '4' | 'compact';

export interface CsvToJsonOptions {
  delimiter?: CsvInputDelimiter;
  hasHeader?: boolean;
  shape?: CsvJsonShape;
  detectTypes?: boolean;
  emptyAsNull?: boolean;
  /** Turns the header `user.city` into a `city` inside an object `user`. */
  nested?: boolean;
  indent?: CsvJsonIndent;
}

export const CSV_INPUT_HARD_BYTES = 10 * 1024 * 1024;
export const CSV_JSON_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;
export const CSV_JSON_MAX_COLUMNS = 5_000;

export const CSV_TO_JSON_ERROR_CODES = [
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
  'OUTPUT_TOO_LARGE',
  'CSV_NO_RECORDS',
  'CSV_UNTERMINATED_QUOTE',
  'CSV_TEXT_AFTER_QUOTE',
  'CSV_TOO_MANY_COLUMNS',
] as const;

export const CSV_TO_JSON_WARNING_CODES = [
  'INPUT_BOM_STRIPPED',
  'CSV_DELIMITER_DETECTED',
  'CSV_DUPLICATE_HEADER',
  'CSV_EMPTY_HEADER',
  'CSV_ROW_LENGTH_MISMATCH',
  'CSV_QUOTE_IN_UNQUOTED_FIELD',
  'CSV_NO_DATA_ROWS',
  'CSV_NESTED_CONFLICT',
] as const;

const DELIMITERS = [',', ';', '\t', '|'] as const;
export const DELIMITER_NAMES: Record<string, string> = {
  ',': 'comma',
  ';': 'semicolon',
  '\t': 'tab',
  '|': 'pipe',
};

/** Digits a double always round-trips, so a JSON parser cannot change the value. */
const MAX_NUMBER_DIGITS = 15;
const PLAIN_NUMBER_RE = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;

/** Picks the candidate that occurs most often outside quotes in the first non-blank line. */
export function detectDelimiter(input: string, start: number): string {
  const counts = new Map<string, number>();
  let inQuotes = false;
  let seenText = false;
  for (let i = start; i < input.length; i++) {
    const ch = input.charAt(i);
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && (ch === '\n' || ch === '\r')) {
      if (seenText) break;
      continue;
    } else if (!inQuotes) counts.set(ch, (counts.get(ch) ?? 0) + 1);
    seenText = true;
  }
  let best: string = ',';
  for (const d of DELIMITERS) if ((counts.get(d) ?? 0) > (counts.get(best) ?? 0)) best = d;
  return best;
}

export interface CsvRecord {
  cells: string[];
  offset: number;
}

export class CsvSyntaxError extends Error {
  constructor(
    readonly code: (typeof CSV_TO_JSON_ERROR_CODES)[number],
    message: string,
    readonly offset: number,
  ) {
    super(message);
  }
}

/** Yields RFC 4180 records with LF, CRLF or CR line endings. Blank lines are skipped. */
export function* readRecords(
  input: string,
  start: number,
  sep: string,
  onBareQuote: (offset: number) => void,
): Generator<CsvRecord> {
  const sepCode = sep.charCodeAt(0);
  const end = input.length;
  let i = start;
  while (i < end) {
    const first = input.charCodeAt(i);
    if (first === 10 || first === 13) {
      i++;
      continue;
    }
    const record: CsvRecord = { cells: [], offset: i };
    for (;;) {
      if (input.charCodeAt(i) === 34) {
        const open = i;
        let value = '';
        i++;
        for (;;) {
          const close = input.indexOf('"', i);
          if (close < 0) {
            throw new CsvSyntaxError(
              'CSV_UNTERMINATED_QUOTE',
              'A quoted field is never closed. Add the missing " or double any quote inside the field ("").',
              open,
            );
          }
          value += input.slice(i, close);
          i = close + 1;
          if (input.charCodeAt(i) !== 34) break;
          value += '"';
          i++;
        }
        record.cells.push(value);
        if (i < end) {
          const next = input.charCodeAt(i);
          if (next !== sepCode && next !== 10 && next !== 13) {
            throw new CsvSyntaxError(
              'CSV_TEXT_AFTER_QUOTE',
              'There is text after a closing quote. Write a quote inside a quoted field twice ("").',
              i,
            );
          }
        }
      } else {
        const from = i;
        let bareQuote = -1;
        while (i < end) {
          const c = input.charCodeAt(i);
          if (c === sepCode || c === 10 || c === 13) break;
          if (c === 34 && bareQuote < 0) bareQuote = i;
          i++;
        }
        if (bareQuote >= 0) onBareQuote(bareQuote);
        record.cells.push(input.slice(from, i));
      }
      if (i < end && input.charCodeAt(i) === sepCode) {
        i++;
        continue;
      }
      break;
    }
    yield record;
  }
}

/** JSON text for one cell. Numbers keep their exact spelling; unsafe ones stay strings. */
function cellToJson(cell: string, detectTypes: boolean, emptyAsNull: boolean): string {
  if (cell === '') return emptyAsNull ? 'null' : '""';
  if (detectTypes) {
    const c = cell.charCodeAt(0);
    if (c === 45 || (c >= 48 && c <= 57)) {
      if (
        cell.length <= MAX_NUMBER_DIGITS + 2 &&
        PLAIN_NUMBER_RE.test(cell) &&
        cell.replace(/[-.]/g, '').length <= MAX_NUMBER_DIGITS
      )
        return cell;
    } else if (cell.length <= 5) {
      const lower = cell.toLowerCase();
      if (lower === 'true' || lower === 'false') return lower;
    }
  }
  return JSON.stringify(cell);
}

interface RowTemplate {
  /** In the order they are written: the JSON text before the value, and the column it comes from. */
  parts: { before: string; column: number }[];
  after: string;
  /** The first name with dots that had to stay one key. */
  conflict: string | undefined;
}

type KeyTree = Map<string, KeyTree | number>;

/** The fixed text around the values of a row, so that writing a row is only joining strings. */
function rowTemplate(names: readonly string[], nested: boolean, unit: string): RowTemplate {
  const root: KeyTree = new Map();
  let conflict: string | undefined;
  const paths = nested ? names.map((name) => name.split('.')) : [];
  // Values first, so that `a` and `a.b` in either order keep `a` as the value.
  const values = new Set(names);
  names.forEach((name, column) => {
    const path = paths[column] ?? [name];
    const clashes =
      path.includes('') || path.some((_, i) => i > 0 && values.has(path.slice(0, i).join('.')));
    if (path.length === 1 || clashes) {
      if (path.length > 1) conflict ??= name;
      root.set(name, column);
      return;
    }
    let node = root;
    for (const key of path.slice(0, -1)) {
      let child = node.get(key);
      if (!(child instanceof Map)) {
        child = new Map();
        node.set(key, child);
      }
      node = child;
    }
    node.set(path.at(-1) ?? '', column);
  });

  const parts: RowTemplate['parts'] = [];
  const line = (depth: number) => (unit ? `\n${unit.repeat(depth)}` : '');
  let text = '';
  const write = (node: KeyTree, depth: number) => {
    let first = true;
    for (const [key, value] of node) {
      text += `${first ? '' : ','}${line(depth)}${JSON.stringify(key)}:${unit ? ' ' : ''}`;
      first = false;
      if (value instanceof Map) {
        text += '{';
        write(value, depth + 1);
        text += `${line(depth)}}`;
      } else {
        parts.push({ before: text, column: value });
        text = '';
      }
    }
  };
  write(root, 2);
  return { parts, after: text, conflict };
}

/**
 * Converts RFC 4180 CSV (comma, semicolon, tab or pipe separated) to a JSON array. Writes JSON
 * text directly, so numbers are never rounded and "__proto__" headers stay ordinary keys.
 */
export const engine: Engine<CsvToJsonOptions | undefined> = (input, options, ctx) => {
  const opts = options ?? {};
  const hasHeader = opts.hasHeader !== false;
  const asArrays = opts.shape === 'arrays';
  const detectTypes = opts.detectTypes !== false;
  const emptyAsNull = opts.emptyAsNull === true;
  const nested = opts.nested === true;
  const unit = opts.indent === 'compact' ? '' : opts.indent === '4' ? '    ' : '  ';

  const at = (
    severity: Diagnostic['severity'],
    code: string,
    message: string,
    offset: number,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, offset) });
  const fail = (code: string, message: string, offset: number): EngineResult => ({
    ok: false,
    diagnostics: [at('error', code, message, offset)],
  });

  if (utf8ByteLength(input) > CSV_INPUT_HARD_BYTES) {
    return fail(
      'INPUT_TOO_LARGE',
      `The file is larger than the ${formatBytes(CSV_INPUT_HARD_BYTES)} limit.`,
      0,
    );
  }
  const lone = firstLoneSurrogateOffset(input);
  if (lone >= 0) {
    return fail(
      'INPUT_INVALID_UNICODE',
      'The text contains half of a character (an unpaired surrogate).',
      lone,
    );
  }

  const diagnostics: Diagnostic[] = [];
  const start = input.charCodeAt(0) === 0xfeff ? 1 : 0;
  if (start > 0) {
    diagnostics.push(
      at('info', 'INPUT_BOM_STRIPPED', 'Removed the byte order mark before the first field.', 0),
    );
  }

  const chosen = opts.delimiter ?? 'auto';
  const sep = chosen === 'auto' ? detectDelimiter(input, start) : chosen === 'tab' ? '\t' : chosen;
  if (chosen === 'auto' && sep !== ',') {
    diagnostics.push(
      at(
        'info',
        'CSV_DELIMITER_DETECTED',
        `This was read as ${DELIMITER_NAMES[sep] ?? sep}-separated text. If that is wrong, choose another delimiter.`,
        start,
      ),
    );
  }

  let bareQuote = -1;
  const records = readRecords(input, start, sep, (offset) => {
    if (bareQuote < 0) bareQuote = offset;
  });

  // Column names, extended when a row is wider than the header.
  const keys: string[] = [];
  const used = new Set<string>();
  const nextSuffix = new Map<string, number>(); // keeps thousands of equal headers linear
  const addKey = (name: string) => {
    let key = name;
    if (used.has(name)) {
      let n = nextSuffix.get(name) ?? 2;
      do key = `${name} (${n++})`;
      while (used.has(key));
      nextSuffix.set(name, n);
    }
    used.add(key);
    keys.push(key);
    return key === name;
  };

  const newline = unit ? '\n' : '';
  const rowOpen = `${newline}${unit}${asArrays ? '[' : '{'}`;
  const cellOpen = `${newline}${unit}${unit}`;
  const rowClose = `${newline}${unit}${asArrays ? ']' : '}'}`;

  let template: RowTemplate | undefined;
  let conflict: string | undefined;

  const chunks: string[] = [];
  let outputBytes = 2 + newline.length;
  let headerWidth = -1;
  let mismatches = 0;
  let mismatchOffset = 0;
  let recordCount = 0;

  try {
    for (const { cells, offset } of records) {
      recordCount++;
      if (recordCount % 5_000 === 0) ctx.progress(offset, input.length);
      if (cells.length > CSV_JSON_MAX_COLUMNS) {
        return fail(
          'CSV_TOO_MANY_COLUMNS',
          `A row has ${cells.length.toLocaleString('en-US')} columns; the limit is ${CSV_JSON_MAX_COLUMNS.toLocaleString('en-US')}.`,
          offset,
        );
      }

      if (headerWidth < 0) {
        headerWidth = cells.length;
        if (!asArrays && hasHeader) {
          let duplicate = '';
          let emptyColumn = 0;
          // Named headers claim their names first, so a generated name never displaces one.
          const named = new Set(cells);
          cells.forEach((cell, index) => {
            if (cell === '') {
              emptyColumn ||= index + 1;
              let name = `column_${index + 1}`;
              while (named.has(name)) name += '_';
              addKey(name);
            } else if (!addKey(cell)) duplicate ||= cell;
          });
          if (duplicate) {
            diagnostics.push(
              at(
                'warning',
                'CSV_DUPLICATE_HEADER',
                `Header "${duplicate}" appears more than once. Later columns are numbered, such as "${duplicate} (2)".`,
                offset,
              ),
            );
          }
          if (emptyColumn) {
            diagnostics.push(
              at(
                'warning',
                'CSV_EMPTY_HEADER',
                `Column ${emptyColumn} has no header. Columns without one are named by position, such as "column_${emptyColumn}".`,
                offset,
              ),
            );
          }
          continue;
        }
      }

      if (cells.length !== headerWidth) {
        if (mismatches === 0) mismatchOffset = offset;
        mismatches++;
      }

      let row = chunks.length > 0 ? ',' : '';
      row += rowOpen;
      if (asArrays) {
        cells.forEach((cell, c) => {
          row += (c > 0 ? ',' : '') + cellOpen + cellToJson(cell, detectTypes, emptyAsNull);
        });
      } else {
        const width = Math.max(cells.length, headerWidth);
        if (template?.parts.length !== width) {
          while (keys.length < width) addKey(`column_${keys.length + 1}`);
          template = rowTemplate(keys.slice(0, width), nested, unit);
          conflict ??= template.conflict;
        }
        for (const { before, column } of template.parts)
          row += before + cellToJson(cells[column] ?? '', detectTypes, emptyAsNull);
        row += template.after;
      }
      row += rowClose;
      outputBytes += utf8ByteLength(row);
      if (outputBytes > CSV_JSON_MAX_OUTPUT_BYTES) {
        return fail(
          'OUTPUT_TOO_LARGE',
          `The JSON would be larger than ${formatBytes(CSV_JSON_MAX_OUTPUT_BYTES)}.`,
          offset,
        );
      }
      chunks.push(row);
    }
  } catch (err) {
    if (err instanceof CsvSyntaxError) return fail(err.code, err.message, err.offset);
    throw err;
  }

  if (recordCount === 0) {
    return fail('CSV_NO_RECORDS', 'There are only blank lines here.', 0);
  }
  if (conflict !== undefined) {
    diagnostics.push(
      at(
        'warning',
        'CSV_NESTED_CONFLICT',
        `Column "${conflict}" stays one key, because it has an empty part or another column already holds the value it would go into.`,
        start,
      ),
    );
  }
  if (bareQuote >= 0) {
    diagnostics.push(
      at(
        'warning',
        'CSV_QUOTE_IN_UNQUOTED_FIELD',
        'A field contains " without being quoted. The quote was kept as ordinary text.',
        bareQuote,
      ),
    );
  }
  if (mismatches > 0) {
    diagnostics.push(
      at(
        'warning',
        'CSV_ROW_LENGTH_MISMATCH',
        `${mismatches.toLocaleString('en-US')} row${mismatches === 1 ? ' does' : 's do'} not have ${headerWidth.toLocaleString('en-US')} column${headerWidth === 1 ? '' : 's'} like the first row. ${asArrays ? 'Their arrays differ in length.' : 'Missing cells are empty and extra cells are named by position.'}`,
        mismatchOffset,
      ),
    );
  }
  if (chunks.length === 0) {
    diagnostics.push(
      at('warning', 'CSV_NO_DATA_ROWS', 'Only a header row was found, so the array is empty.', 0),
    );
    return { ok: true, output: '[]', diagnostics };
  }
  return { ok: true, output: `[${chunks.join('')}${newline}]`, diagnostics };
};
