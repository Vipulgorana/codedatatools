import type { Engine, EngineResult } from '../../workspace/contracts';
import { engine as csvToXlsx } from '../csv-to-xlsx';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { JSON_LINES_CODE } from '../json-shared/lines';
import { engine as jsonToCsv } from '../json-to-csv';

export interface JsonToXlsxOptions {
  sheetName?: string;
  nestedObjects?: 'flatten' | 'json';
  /** Texts such as 2025-11-03 become Excel dates. */
  dates?: boolean;
}
export const JSON_TO_XLSX_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  ...JSON_WARNING_CODES,
  JSON_LINES_CODE,
  'CSV_UNSUPPORTED_SHAPE',
  'XLSX_TOO_MANY_ROWS',
  'XLSX_CELL_TOO_LONG',
  'XLSX_KEPT_AS_TEXT',
  'XLSX_SHEET_NAME_CHANGED',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  'OUTPUT_TOO_LARGE',
] as const;

/** Marks texts on their way through the table. JSON text cannot hold it unescaped. */
const MARK = '\u0001';
const DATE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?)?$/;

export const engine: Engine<JsonToXlsxOptions | undefined> = (
  input,
  options,
  ctx,
): EngineResult => {
  const dates = options?.dates !== false;
  const table = jsonToCsv(
    input,
    {
      nestedObjects: options?.nestedObjects ?? 'flatten',
      // A text stays a text: "00712" and "12" are not numbers in the JSON either.
      mapText: (text) => (text === '' || (dates && DATE.test(text)) ? text : MARK + text),
    },
    ctx,
  );
  if (!table.ok) return table;
  const notes = table.diagnostics.filter((d) => d.code !== 'CSV_FORMULA_INJECTION');
  const result = csvToXlsx(
    table.output ?? '',
    { delimiter: ',', textMark: MARK, ...(options?.sheetName && { sheetName: options.sheetName }) },
    ctx,
  );
  // Places in the table mean nothing in the JSON.
  const moved = result.diagnostics.map((d) => ({ ...d, line: 1, column: 1, offset: 0 }));
  return { ...result, diagnostics: [...notes, ...moved] };
};
