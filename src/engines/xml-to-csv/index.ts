/** XML to CSV: the repeating element becomes the rows. */
import type { Engine } from '../../workspace/contracts';
import { engine as writeCsv, type CsvDelimiter } from '../json-to-csv';
import { XML_TO_JSON_ERROR_CODES, XML_TO_JSON_WARNING_CODES } from '../xml-to-json';
import { readXmlTable, tableNote } from './table';

export interface XmlToCsvOptions {
  delimiter?: CsvDelimiter;
  protectFormulas?: boolean;
}

export const XML_TO_CSV_CODES = [
  ...XML_TO_JSON_ERROR_CODES,
  ...XML_TO_JSON_WARNING_CODES,
  'XML_TABLE_ELEMENT',
  'CSV_FORMULA_INJECTION',
] as const;

export const engine: Engine<XmlToCsvOptions | undefined> = (input, options, ctx) => {
  const table = readXmlTable(input, ctx);
  if (!table.ok) return table.result;
  const csv = writeCsv(JSON.stringify(table.rows), { ...options }, ctx);
  // Positions of the inner step point into its own text, not into the XML.
  const inner = csv.diagnostics.map((d) => ({ ...d, line: 1, column: 1, offset: 0 }));
  if (!csv.ok) return { ok: false, diagnostics: inner };
  return {
    ok: true,
    output: csv.output ?? '',
    diagnostics: [
      tableNote(input, table.element, table.rows.length),
      ...table.diagnostics,
      ...inner,
    ],
  };
};
