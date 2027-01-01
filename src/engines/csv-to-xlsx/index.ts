/** CSV to an Excel workbook (.xlsx, ECMA-376) with one sheet. */
import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { firstLoneSurrogateOffset, utf8ByteLength } from '../../workspace/utf8';
import {
  CsvSyntaxError,
  DELIMITER_NAMES,
  detectDelimiter,
  readRecords,
  type CsvInputDelimiter,
} from '../csv-to-json';
import { textLocation } from '../json-shared/location';
import {
  columnName,
  dateToSerial,
  escapeXmlText,
  FIRST_SAFE_SERIAL,
  MAX_CELL_CHARS,
  MAX_COLUMNS,
  MAX_ROWS,
  zipDeflated,
} from '../xlsx-shared';

export interface CsvToXlsxOptions {
  delimiter?: CsvInputDelimiter;
  hasHeader?: boolean;
  /** Writes plain numbers and ISO dates as such. Off: every cell is text. */
  detectTypes?: boolean;
  sheetName?: string;
  /** A cell that starts with this character is text, whatever it looks like. For JSON to Excel. */
  textMark?: string;
}

export interface CsvToXlsxData {
  isBinary: true;
  bytes: Uint8Array;
  /** For the size in the status bar. */
  outputByteLength: number;
  sheetName: string;
  rows: number;
  columns: number;
  /** The first rows as they will look, for the preview. */
  preview: { text: string; type: 'text' | 'number' | 'date' }[][];
}

export const XLSX_INPUT_HARD_BYTES = 25_000_000;
const PREVIEW_ROWS = 50;
const PREVIEW_COLUMNS = 30;

export const CSV_TO_XLSX_CODES = [
  'CSV_NO_RECORDS',
  'CSV_UNTERMINATED_QUOTE',
  'CSV_TEXT_AFTER_QUOTE',
  'CSV_DELIMITER_DETECTED',
  'XLSX_TOO_MANY_ROWS',
  'XLSX_TOO_MANY_COLUMNS',
  'XLSX_CELL_TOO_LONG',
  'XLSX_KEPT_AS_TEXT',
  'XLSX_SHEET_NAME_CHANGED',
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
] as const;

/** Excel keeps 15 digits and changes the rest to zeros, so longer numbers are written as text. */
const MAX_DIGITS = 15;
/**
 * A whole number of 12 or more digits is shown as 8.90123E+12, and Excel writes that into the file
 * when somebody saves it as CSV again. They are barcodes and tracking numbers, not amounts.
 */
const MAX_WHOLE_DIGITS = 11;
const NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
const NUMBER_LIKE = /^[-+]?\d[\d.]*$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/;

/** Style numbers in styles.xml below. */
const STYLE = { plain: 0, header: 1, date: 2, dateTime: 3 } as const;

type Cell =
  | { type: 'text'; text: string }
  | { type: 'number'; text: string }
  | { type: 'date'; text: string; serial: number; hasTime: boolean };

function isoSerial(match: RegExpExecArray): number | null {
  const [year, month, day, hour, minute, second] = match.slice(1).map((v) => Number(v ?? 0)) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  if (hour > 23 || minute > 59 || second > 59) return null;
  const utc = Date.UTC(year, month - 1, day, hour, minute, second);
  const date = new Date(utc);
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  const serial = dateToSerial(utc);
  return serial >= FIRST_SAFE_SERIAL ? serial : null;
}

/** Files with semicolons come from countries that write 3,5 and not 3.5. */
function readCell(text: string, decimalComma: boolean): Cell {
  const number = decimalComma ? text.replace(/^(-?\d+),(\d+)$/, '$1.$2') : text;
  const digits = number.replace(/[-.]/g, '').length;
  if (NUMBER.test(number) && digits <= (number.includes('.') ? MAX_DIGITS : MAX_WHOLE_DIGITS))
    return { type: 'number', text: number };
  const match = ISO_DATE.exec(text);
  const serial = match && isoSerial(match);
  return match && serial !== null && serial !== undefined
    ? { type: 'date', text, serial, hasTime: match[4] !== undefined }
    : { type: 'text', text };
}

function cleanSheetName(name: string): string {
  const clean = name
    .replace(/[[\]:*?/\\]/g, ' ')
    .trim()
    .replace(/^'+|'+$/g, '')
    .slice(0, 31);
  // Excel reserves this name for its own use.
  return clean === '' || /^history$/i.test(clean) ? 'Sheet1' : clean;
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const SHEET_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

const STATIC_FILES: Record<string, string> = {
  '[Content_Types].xml':
    `<Types xmlns="${PACKAGE}/content-types">` +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    `<Override PartName="/xl/workbook.xml" ContentType="${SHEET_TYPE}.sheet.main+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="${SHEET_TYPE}.styles+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="${SHEET_TYPE}.worksheet+xml"/>` +
    '</Types>',
  '_rels/.rels':
    `<Relationships xmlns="${PACKAGE}/relationships">` +
    `<Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/>` +
    '</Relationships>',
  'xl/_rels/workbook.xml.rels':
    `<Relationships xmlns="${PACKAGE}/relationships">` +
    `<Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/>` +
    `<Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/>` +
    '</Relationships>',
  'xl/styles.xml':
    `<styleSheet xmlns="${MAIN}">` +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/>' +
    '<numFmt numFmtId="165" formatCode="yyyy\\-mm\\-dd\\ hh:mm:ss"/></numFmts>' +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>',
};

function workbookXml(sheetName: string, filter: string | null): string {
  const quoted = `'${sheetName.replaceAll("'", "''")}'`;
  return (
    `<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>` +
    `<sheet name="${escapeXmlText(sheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
    (filter
      ? '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">' +
        `${escapeXmlText(quoted)}!${filter}</definedName></definedNames>`
      : '') +
    '</workbook>'
  );
}

/** Column widths in characters, wide enough for the content but never a whole screen. */
const width = (chars: number) => Math.min(60, Math.max(9, chars + 2));

export const engine: Engine<CsvToXlsxOptions | undefined> = (input, options, ctx) => {
  const opts = options ?? {};
  const hasHeader = opts.hasHeader !== false;
  const detectTypes = opts.detectTypes !== false;
  type Code = (typeof CSV_TO_XLSX_CODES)[number];
  const at = (
    severity: Diagnostic['severity'],
    code: Code,
    message: string,
    offset: number,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, offset) });
  const fail = (code: Code, message: string, offset = 0): EngineResult => ({
    ok: false,
    diagnostics: [at('error', code, message, offset)],
  });

  if (utf8ByteLength(input) > XLSX_INPUT_HARD_BYTES)
    return fail(
      'INPUT_TOO_LARGE',
      `The CSV is larger than the ${formatBytes(XLSX_INPUT_HARD_BYTES)} limit.`,
    );
  const lone = firstLoneSurrogateOffset(input);
  if (lone >= 0)
    return fail('INPUT_INVALID_UNICODE', 'The text contains half of a character pair.', lone);

  const start = input.charCodeAt(0) === 0xfeff ? 1 : 0;
  const chosen = opts.delimiter ?? 'auto';
  const sep = chosen === 'auto' ? detectDelimiter(input, start) : chosen === 'tab' ? '\t' : chosen;
  const diagnostics: Diagnostic[] = [];
  if (chosen === 'auto' && sep !== ',')
    diagnostics.push(
      at(
        'info',
        'CSV_DELIMITER_DETECTED',
        `This was read as ${DELIMITER_NAMES[sep] ?? sep}-separated text. If that is wrong, choose another delimiter.`,
        start,
      ),
    );

  const widths: number[] = [];
  const preview: CsvToXlsxData['preview'] = [];
  const chunks: string[] = [];
  let rows = 0;
  let keptAsText = 0;
  let firstKept = -1;
  let keptExample = '';
  try {
    for (const { cells, offset } of readRecords(input, start, sep, () => undefined)) {
      if (rows === MAX_ROWS)
        return fail(
          'XLSX_TOO_MANY_ROWS',
          `An Excel sheet holds ${MAX_ROWS.toLocaleString('en-US')} rows, and this file has more. Split it first.`,
          offset,
        );
      if (cells.length > MAX_COLUMNS)
        return fail(
          'XLSX_TOO_MANY_COLUMNS',
          `This row has ${cells.length.toLocaleString('en-US')} columns. An Excel sheet holds ${MAX_COLUMNS.toLocaleString('en-US')}. Check the delimiter.`,
          offset,
        );
      if (rows % 2048 === 0) ctx.progress(offset, input.length);
      const isHeader = hasHeader && rows === 0;
      rows++;
      let xml = `<row r="${rows}">`;
      const shown: CsvToXlsxData['preview'][number] = [];
      for (const [column, raw] of cells.entries()) {
        const marked = opts.textMark !== undefined && raw.startsWith(opts.textMark);
        const text = marked ? raw.slice(1) : raw;
        const cell: Cell =
          detectTypes && !isHeader && !marked
            ? readCell(text, sep === ';')
            : { type: 'text', text };
        if (rows <= PREVIEW_ROWS && column < PREVIEW_COLUMNS) shown.push({ text, type: cell.type });
        if (text === '') continue;
        if (text.length > MAX_CELL_CHARS)
          return fail(
            'XLSX_CELL_TOO_LONG',
            `Cell ${columnName(column)}${rows} has ${text.length.toLocaleString('en-US')} characters. Excel cells hold ${MAX_CELL_CHARS.toLocaleString('en-US')}.`,
            offset,
          );
        if (detectTypes && !isHeader && !marked && cell.type === 'text' && NUMBER_LIKE.test(text)) {
          keptAsText++;
          if (firstKept < 0) [firstKept, keptExample] = [offset, text];
        }
        widths[column] = Math.max(widths[column] ?? 0, Math.min(text.length, 60));
        const ref = `${columnName(column)}${rows}`;
        if (cell.type === 'number') xml += `<c r="${ref}"><v>${cell.text}</v></c>`;
        else if (cell.type === 'date')
          xml += `<c r="${ref}" s="${cell.hasTime ? STYLE.dateTime : STYLE.date}"><v>${cell.serial}</v></c>`;
        else
          xml += `<c r="${ref}" t="inlineStr"${isHeader ? ` s="${STYLE.header}"` : ''}><is><t xml:space="preserve">${escapeXmlText(text.replace(/\r\n?/g, '\n'))}</t></is></c>`;
      }
      chunks.push(`${xml}</row>`);
      if (cells.length > widths.length) widths[cells.length - 1] ??= 0;
      if (rows <= PREVIEW_ROWS) preview.push(shown);
    }
  } catch (error) {
    if (!(error instanceof CsvSyntaxError)) throw error;
    return fail(error.code as Code, error.message, error.offset);
  }
  if (rows === 0) return fail('CSV_NO_RECORDS', 'There are no rows, only blank lines.');

  if (keptAsText > 0)
    diagnostics.push(
      at(
        'info',
        'XLSX_KEPT_AS_TEXT',
        `${keptAsText === 1 ? 'One value' : `${keptAsText.toLocaleString('en-US')} values`} such as ${keptExample.slice(0, 40)} would lose digits or be shown like 8.9E+12 as a number, so Excel gets ${keptAsText === 1 ? 'it' : 'them'} as text.`,
        firstKept,
      ),
    );
  const wanted = opts.sheetName?.trim() || 'Sheet1';
  const sheetName = cleanSheetName(wanted);
  if (sheetName !== wanted)
    diagnostics.push(
      at(
        'info',
        'XLSX_SHEET_NAME_CHANGED',
        `The sheet is called "${sheetName}". Excel allows 31 characters and none of [ ] : * ? / \\.`,
        0,
      ),
    );

  const columns = Math.max(1, widths.length);
  const last = columnName(columns - 1);
  const filter = hasHeader && rows > 1;
  const sheet =
    `<worksheet xmlns="${MAIN}"><dimension ref="A1:${last}${rows}"/>` +
    '<sheetViews><sheetView workbookViewId="0"' +
    (hasHeader
      ? '><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView>'
      : '/>') +
    '</sheetViews><cols>' +
    Array.from({ length: columns }, (_, i) => {
      return `<col min="${i + 1}" max="${i + 1}" width="${width(widths[i] ?? 0)}" customWidth="1"/>`;
    }).join('') +
    `</cols><sheetData>${chunks.join('')}</sheetData>` +
    (filter ? `<autoFilter ref="A1:${last}${rows}"/>` : '') +
    '</worksheet>';
  const files = {
    ...STATIC_FILES,
    'xl/workbook.xml': workbookXml(sheetName, filter ? `$A$1:$${last}$${rows}` : null),
    'xl/worksheets/sheet1.xml': sheet,
  };
  const encoder = new TextEncoder();
  const bytes = zipDeflated(
    Object.entries(files).map(([name, xml]) => ({ name, bytes: encoder.encode(HEAD + xml) })),
  );
  const data: CsvToXlsxData = {
    isBinary: true,
    bytes,
    outputByteLength: bytes.length,
    sheetName,
    rows,
    columns,
    preview,
  };
  return {
    ok: true,
    output: [
      `Excel workbook with one sheet, "${sheetName}"`,
      `${rows.toLocaleString('en-US')} ${rows === 1 ? 'row' : 'rows'}, ${columns.toLocaleString('en-US')} ${columns === 1 ? 'column' : 'columns'}`,
      ...columnTypes(preview, hasHeader),
    ].join('\n'),
    data,
    diagnostics,
  };
};

/** "zip: text", one line per column, from the first rows. */
function columnTypes(preview: CsvToXlsxData['preview'], hasHeader: boolean): string[] {
  const body = hasHeader ? preview.slice(1) : preview;
  return (preview[0] ?? []).map((cell, i) => {
    const types = new Set(body.flatMap((row) => (row[i]?.text ? [row[i].type] : [])));
    const name = hasHeader && cell.text ? cell.text : `Column ${columnName(i)}`;
    return `${name}: ${[...types].join(' and ') || 'empty'}`;
  });
}
