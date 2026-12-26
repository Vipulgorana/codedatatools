/** XML to an Excel workbook: the repeating element becomes the rows of one sheet. */
import type { Engine } from '../../workspace/contracts';
import { CSV_TO_XLSX_CODES, engine as writeXlsx } from '../csv-to-xlsx';
import { engine as writeCsv } from '../json-to-csv';
import { readXmlTable, tableNote } from '../xml-to-csv/table';
import { XML_TO_CSV_CODES } from '../xml-to-csv';

export interface XmlToXlsxOptions {
  detectTypes?: boolean;
  sheetName?: string;
}

export const XML_TO_XLSX_CODES = [...XML_TO_CSV_CODES, ...CSV_TO_XLSX_CODES] as const;

export const engine: Engine<XmlToXlsxOptions | undefined> = (input, options, ctx) => {
  const table = readXmlTable(input, ctx);
  if (!table.ok) return table.result;
  const csv = writeCsv(JSON.stringify(table.rows), {}, ctx);
  const moved = (list: typeof csv.diagnostics) =>
    list.map((d) => ({ ...d, line: 1, column: 1, offset: 0 }));
  if (!csv.ok) return { ok: false, diagnostics: moved(csv.diagnostics) };
  const book = writeXlsx(
    csv.output ?? '',
    { ...options, delimiter: ',', sheetName: options?.sheetName || table.element },
    ctx,
  );
  if (!book.ok) return { ok: false, diagnostics: moved(book.diagnostics) };
  return {
    ...book,
    diagnostics: [
      tableNote(input, table.element, table.rows.length),
      ...table.diagnostics,
      ...moved(book.diagnostics).filter((d) => d.code !== 'XLSX_SHEET_NAME_CHANGED'),
    ],
  };
};
