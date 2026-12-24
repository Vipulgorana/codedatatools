/** One sheet of an Excel workbook as CSV. Cells pasted from a spreadsheet work too. */
import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { firstLoneSurrogateOffset, utf8ByteLength } from '../../workspace/utf8';
import { CsvSyntaxError, readRecords } from '../csv-to-json';
import { textLocation } from '../json-shared/location';
import { openWorkbook, WorkbookError, type WorkbookProblem } from '../xlsx-shared/read';

export interface XlsxToCsvOptions {
  /** Name or position of the sheet. Empty: the first visible one. */
  sheet?: string;
  delimiter?: ',' | ';' | 'tab' | '|';
  skipEmptyRows?: boolean;
  /** A byte order mark, which Excel needs to read accented letters in a CSV file. */
  bom?: boolean;
  binaryBytes?: Uint8Array;
}

export const XLSX_READ_HARD_BYTES = 10 * 1024 * 1024;
export const MAX_CSV_BYTES = 20 * 1024 * 1024;

export const XLSX_TO_CSV_CODES = [
  'XLSX_NOT_A_WORKBOOK',
  'XLSX_OLD_FORMAT',
  'XLSX_DAMAGED',
  'XLSX_SHEET_NOT_FOUND',
  'XLSX_OTHER_SHEETS',
  'XLSX_NO_CELLS',
  'CSV_UNTERMINATED_QUOTE',
  'CSV_TEXT_AFTER_QUOTE',
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
  'OUTPUT_TOO_LARGE',
] as const;
type Code = (typeof XLSX_TO_CSV_CODES)[number];

const PROBLEMS: Record<WorkbookProblem, [Code, string]> = {
  'old-format': [
    'XLSX_OLD_FORMAT',
    'This is an old .xls file, or an .xlsx file with a password. Open it in your spreadsheet program and save it as .xlsx without a password.',
  ],
  'not-a-workbook': ['XLSX_NOT_A_WORKBOOK', 'This file is not an .xlsx workbook.'],
  damaged: [
    'XLSX_DAMAGED',
    'The workbook is damaged or incomplete. Try to open it in your spreadsheet program and save it again.',
  ],
  'too-large': ['OUTPUT_TOO_LARGE', 'The sheet is larger than 200 MB once unpacked.'],
};

const quoteList = (names: readonly string[]) => names.map((n) => `"${n}"`).join(', ');

export const engine: Engine<XlsxToCsvOptions | undefined> = (input, options, ctx) => {
  const opts = options ?? {};
  const diagnostics: Diagnostic[] = [];
  const note = (severity: Diagnostic['severity'], code: Code, message: string, offset = 0) =>
    diagnostics.push({ severity, code, message, ...textLocation(input, offset) });
  const fail = (code: Code, message: string, offset = 0): EngineResult => {
    note('error', code, message, offset);
    return { ok: false, diagnostics };
  };

  const file = opts.binaryBytes;
  if ((file?.length ?? utf8ByteLength(input)) > XLSX_READ_HARD_BYTES)
    return fail(
      'INPUT_TOO_LARGE',
      `The ${file ? 'file' : 'text'} is larger than the ${formatBytes(XLSX_READ_HARD_BYTES)} limit.`,
    );

  let rows: string[][];
  if (file) {
    try {
      const workbook = openWorkbook(file);
      const names = workbook.sheets.map((s) => s.name);
      const wanted = opts.sheet?.trim() ?? '';
      let index = workbook.sheets.findIndex((s) => !s.hidden);
      if (index < 0) index = 0;
      if (wanted) {
        index = names.findIndex((n) => n.toLowerCase() === wanted.toLowerCase());
        if (index < 0 && /^\d+$/.test(wanted) && Number(wanted) <= names.length)
          index = Number(wanted) - 1;
        if (index < 0)
          return fail(
            'XLSX_SHEET_NOT_FOUND',
            `There is no sheet "${wanted.slice(0, 60)}". The workbook has ${quoteList(names.slice(0, 50))}.`,
          );
      }
      if (names.length > 1)
        note(
          'info',
          'XLSX_OTHER_SHEETS',
          `This is the sheet "${names[index]}". The workbook also has ${quoteList(names.filter((_, i) => i !== index).slice(0, 50))}. Enter a name under Sheet to convert another one.`,
        );
      rows = workbook.readSheet(index, (done, total) => ctx.progress(done, total));
    } catch (error) {
      if (error instanceof WorkbookError) return fail(...PROBLEMS[error.problem]);
      throw error;
    }
  } else {
    const lone = firstLoneSurrogateOffset(input);
    if (lone >= 0)
      return fail('INPUT_INVALID_UNICODE', 'The text contains half of a character pair.', lone);
    try {
      rows = [...readRecords(input, 0, '\t', () => undefined)].map((r) => r.cells);
    } catch (error) {
      if (!(error instanceof CsvSyntaxError)) throw error;
      return fail(error.code as Code, error.message, error.offset);
    }
  }

  const isEmpty = (row: readonly string[]) => row.every((cell) => !cell);
  while (rows.length > 0 && isEmpty(rows.at(-1) ?? [])) rows.pop();
  if (opts.skipEmptyRows) rows = rows.filter((row) => !isEmpty(row));
  if (rows.length === 0) return fail('XLSX_NO_CELLS', 'There are no filled cells.');

  // Every row gets the same number of fields (RFC 4180, rule 4).
  let columns = 0;
  for (const row of rows) {
    let used = row.length;
    while (used > 0 && !row[used - 1]) used--;
    columns = Math.max(columns, used);
  }
  const separator = opts.delimiter === 'tab' ? '\t' : (opts.delimiter ?? ',');
  const special = new RegExp(`["\\r\\n${separator === '|' ? '\\|' : separator}]|^\\s|\\s$`);
  const lines: string[] = [];
  let size = 0;
  for (const row of rows) {
    let line = '';
    for (let i = 0; i < columns; i++) {
      const cell = row[i] ?? '';
      if (i > 0) line += separator;
      line += special.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
    }
    size += line.length + 1;
    if (size > MAX_CSV_BYTES)
      return fail(
        'OUTPUT_TOO_LARGE',
        `The CSV would be larger than ${formatBytes(MAX_CSV_BYTES)}.`,
      );
    lines.push(line);
  }
  return { ok: true, output: (opts.bom ? '\ufeff' : '') + lines.join('\n') + '\n', diagnostics };
};
