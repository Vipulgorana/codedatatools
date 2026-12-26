/** Splits an Excel workbook into one file per sheet, or one sheet into files of a set number of rows. */
import type { Diagnostic, Engine, EngineContext } from '../../workspace/contracts';
import { engine as writeXlsx, type CsvToXlsxData } from '../csv-to-xlsx';
import { engine as splitCsv, type ZipData } from '../csv-split';
import { engine as readSheet, XLSX_TO_CSV_CODES } from '../xlsx-to-csv';
import { zipDeflated } from '../xlsx-shared';
import { openWorkbook, WorkbookError } from '../xlsx-shared/read';
import { readRecords } from '../csv-to-json';

export interface XlsxSplitOptions {
  mode?: 'sheets' | 'rows';
  sheet?: string;
  rows?: string | number;
  binaryBytes?: Uint8Array;
}

export const XLSX_SPLIT_CODES = [
  ...XLSX_TO_CSV_CODES,
  'SPLIT_NEEDS_FILE',
  'SPLIT_ONE_SHEET',
  'SPLIT_BAD_SIZE',
  'SPLIT_TOO_MANY_PARTS',
] as const;

const error = (code: (typeof XLSX_SPLIT_CODES)[number], message: string): Diagnostic => ({
  severity: 'error',
  code,
  message,
  line: 1,
  column: 1,
  offset: 0,
});

/** File names keep the sheet names, without the characters that file systems refuse. */
const fileName = (name: string, used: Set<string>) => {
  const base = name.replace(/[\\/:*?"<>|\p{Cc}]+/gu, '_').trim() || 'sheet';
  let result = base;
  for (let n = 2; used.has(result.toLowerCase()); n++) result = `${base} (${n})`;
  used.add(result.toLowerCase());
  return `${result}.xlsx`;
};

function workbook(csv: string, sheetName: string, ctx: EngineContext) {
  const made = writeXlsx(csv, { delimiter: ',', sheetName }, ctx);
  return made.ok ? (made.data as CsvToXlsxData).bytes : null;
}

export const engine: Engine<XlsxSplitOptions | undefined> = (input, options, ctx) => {
  const file = options?.binaryBytes;
  const fail = (d: Diagnostic[]) => ({ ok: false as const, diagnostics: d });
  // Cells pasted from a spreadsheet can be split by rows; only a workbook has sheets.
  const mode = options?.mode ?? 'rows';
  if (!file && (mode === 'sheets' || !input.trim()))
    return fail([error('SPLIT_NEEDS_FILE', 'Choose an .xlsx file to split.')]);
  const sheetCsv = (sheet: string) =>
    readSheet(input, file ? { binaryBytes: file, sheet } : {}, ctx);

  const files: { name: string; bytes: Uint8Array }[] = [];
  const lines: string[] = [];
  const used = new Set<string>();
  const add = (name: string, csv: string, sheetName: string, rows: number) => {
    const bytes = workbook(csv, sheetName, ctx);
    if (!bytes) return false;
    const label = fileName(name, used);
    files.push({ name: label, bytes });
    lines.push(`${label}: ${rows.toLocaleString('en-US')} ${rows === 1 ? 'row' : 'rows'}`);
    return true;
  };
  const records = (csv: string) => [...readRecords(csv, 0, ',', () => undefined)].length;

  if (mode === 'rows' || !file) {
    const size = Number(options?.rows ?? 1000);
    if (!Number.isInteger(size) || size < 1)
      return fail([
        error('SPLIT_BAD_SIZE', 'Give the number of rows per file as a whole number from 1.'),
      ]);
    const csv = sheetCsv(options?.sheet ?? '');
    if (!csv.ok) return csv;
    const parts = splitCsv(csv.output ?? '', { rows: size }, ctx);
    if (!parts.ok)
      return fail(parts.diagnostics.map((d) => ({ ...d, line: 1, column: 1, offset: 0 })));
    const text = csv.output ?? '';
    const rows = [...readRecords(text, 0, ',', () => undefined)].map((r) => r.offset);
    for (let i = 1, part = 1; i < rows.length; i += size, part++) {
      const end = rows[i + size] ?? text.length;
      const body = text.slice(rows[0], rows[1]) + text.slice(rows[i], end);
      if (!add(`part-${part}`, body, 'Sheet1', Math.min(size, rows.length - i)))
        return fail([error('XLSX_DAMAGED', 'A part could not be written.')]);
    }
  } else {
    let names: string[];
    try {
      names = openWorkbook(file).sheets.map((s) => s.name);
    } catch (problem) {
      if (!(problem instanceof WorkbookError)) throw problem;
      return sheetCsv('');
    }
    if (names.length < 2)
      return fail([
        error(
          'SPLIT_ONE_SHEET',
          'This workbook has one sheet. Choose "Every set number of rows" to split it.',
        ),
      ]);
    for (const [i, name] of names.entries()) {
      const csv = sheetCsv(String(name));
      // A sheet without cells gives no file.
      if (!csv.ok) continue;
      add(name, csv.output ?? '', name, records(csv.output ?? ''));
      ctx.progress(i + 1, names.length);
    }
  }
  if (files.length === 0) return fail([error('XLSX_NO_CELLS', 'There are no filled cells.')]);
  const bytes = zipDeflated(files);
  const data: ZipData = { isBinary: true, bytes, outputByteLength: bytes.length, files: lines };
  return {
    ok: true,
    output: [
      `ZIP file with ${files.length} Excel ${files.length === 1 ? 'file' : 'files'}`,
      ...lines,
    ].join('\n'),
    data,
    diagnostics: [],
  };
};
