/** One sheet of an Excel workbook as XML, one element per row, named after the header row. */
import type { Engine } from '../../workspace/contracts';
import { readRecords } from '../csv-to-json';
import { engine as readSheet, XLSX_TO_CSV_CODES, type XlsxToCsvOptions } from '../xlsx-to-csv';
import { escapeXmlText } from '../xlsx-shared';

export interface XlsxToXmlOptions {
  sheet?: string;
  rootName?: string;
  rowName?: string;
  binaryBytes?: Uint8Array;
}

export const XLSX_TO_XML_CODES = XLSX_TO_CSV_CODES;

/** A valid XML name made from any text. */
export function xmlName(text: string, fallback: string): string {
  const name = text
    .trim()
    .replace(/[^\p{L}\p{N}_.-]+/gu, '_')
    .replace(/^_+|_+$/g, '');
  if (!name) return fallback;
  return /^[\p{L}_]/u.test(name) && !/^xml/i.test(name) ? name : `_${name}`;
}

export const engine: Engine<XlsxToXmlOptions | undefined> = (input, options, ctx) => {
  const opts: XlsxToCsvOptions = { sheet: options?.sheet ?? '', skipEmptyRows: true };
  if (options?.binaryBytes) opts.binaryBytes = options.binaryBytes;
  const csv = readSheet(input, opts, ctx);
  if (!csv.ok) return csv;
  const [header, ...rows] = [...readRecords(csv.output ?? '', 0, ',', () => undefined)].map(
    (r) => r.cells,
  );
  const used = new Set<string>();
  const names = (header ?? []).map((cell, i) => {
    const base = xmlName(cell, `column${i + 1}`);
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base}_${n}`;
    used.add(name);
    return name;
  });
  const root = xmlName(options?.rootName ?? '', 'rows');
  const row = xmlName(options?.rowName ?? '', 'row');
  const body = rows.map(
    (cells) =>
      `  <${row}>\n` +
      names
        .map((name, i) => {
          const value = cells[i] ?? '';
          return value ? `    <${name}>${escapeXmlText(value)}</${name}>\n` : `    <${name}/>\n`;
        })
        .join('') +
      `  </${row}>\n`,
  );
  return {
    ok: true,
    output: `<?xml version="1.0" encoding="UTF-8"?>\n<${root}>\n${body.join('')}</${root}>\n`,
    diagnostics: csv.diagnostics,
  };
};
