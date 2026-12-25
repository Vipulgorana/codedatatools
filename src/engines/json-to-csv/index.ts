import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { serializeCompactJson, type JsonAstNode } from '../json-shared/ast';
import { JSON_LINES_CODE, parseDocuments } from '../json-shared/lines';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { utf8ByteLength } from '../../workspace/utf8';

export type CsvDelimiter = ',' | ';' | 'tab';
export type CsvNestedMode = 'flatten' | 'json';
export type CsvLineEnding = 'lf' | 'crlf';

export interface JsonToCsvOptions {
  delimiter?: CsvDelimiter;
  includeHeader?: boolean;
  nestedObjects?: CsvNestedMode;
  lineEnding?: CsvLineEnding;
  protectFormulas?: boolean;
  /** Changes the texts of the JSON, but not its numbers. For JSON to Excel. */
  mapText?: (text: string) => string;
}

export const CSV_MAX_DEPTH = 2_500;
export const CSV_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;
export const CSV_MAX_COLUMNS = 5_000;

export const JSON_TO_CSV_ERROR_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  'CSV_UNSUPPORTED_SHAPE',
  'OUTPUT_TOO_LARGE',
] as const;

export const JSON_TO_CSV_WARNING_CODES = [
  ...JSON_WARNING_CODES,
  JSON_LINES_CODE,
  'CSV_FORMULA_INJECTION',
] as const;

const FORMULA_LEAD_RE = /^[=+\-@\t\r]/;

function delimiterChar(d: CsvDelimiter): string {
  return d === 'tab' ? '\t' : d;
}

function encodeCsvCell(value: string, sep: string): string {
  if (value.includes(sep) || value.includes('"') || value.includes('\n') || value.includes('\r')) {
    return '"' + value.replaceAll('"', '""') + '"';
  }
  return value;
}

/**
 * Converts a JSON array of objects (or a single JSON object as one row) to RFC 4180 CSV.
 * Preserves numeric spelling via lossless AST, maintains left-to-right key first-appearance order,
 * preserves duplicate keys with disambiguated headers, and warns on formula-prefix cells.
 */
export const engine: Engine<JsonToCsvOptions | undefined> = (input, options, ctx) => {
  const opts = options ?? {};
  const sep = delimiterChar(opts.delimiter ?? ',');
  const includeHeader = opts.includeHeader !== false;
  const nestedMode: CsvNestedMode = opts.nestedObjects ?? 'flatten';
  const eol = opts.lineEnding === 'crlf' ? '\r\n' : '\n';
  const protectFormulas = opts.protectFormulas === true;

  const parsed = parseDocuments(input, { maxDepth: CSV_MAX_DEPTH }, ctx);
  if (!parsed.ok) return parsed;

  const fail = (code: string, message: string, offset: number): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, ...textLocation(input, offset) }],
  });

  const rowsInput: Extract<JsonAstNode, { kind: 'object' }>[] = [];
  if (parsed.root.kind === 'object') {
    rowsInput.push(parsed.root);
  } else if (parsed.root.kind === 'array') {
    if (parsed.root.items.length === 0) {
      return fail(
        'CSV_UNSUPPORTED_SHAPE',
        'The list is empty, so there are no rows to write.',
        parsed.root.offset,
      );
    }
    for (let idx = 0; idx < parsed.root.items.length; idx++) {
      const item = parsed.root.items[idx];
      if (!item || item.kind !== 'object') {
        return fail(
          'CSV_UNSUPPORTED_SHAPE',
          `Item ${idx} of the list is not an object but ${item?.kind ?? 'something else'}. Every row needs an object.`,
          item?.offset ?? parsed.root.offset,
        );
      }
      rowsInput.push(item);
    }
  } else {
    return fail(
      'CSV_UNSUPPORTED_SHAPE',
      `A ${parsed.root.kind} cannot become a table. Paste a list of objects, or one object.`,
      parsed.root.offset,
    );
  }

  const columns: string[] = [];
  const columnSet = new Set<string>();
  const flatRows: Map<string, string>[] = [];
  let formulaOffset = -1;

  const addColumn = (col: string): boolean => {
    if (columnSet.has(col)) return true;
    if (columns.length >= CSV_MAX_COLUMNS) return false;
    columnSet.add(col);
    columns.push(col);
    return true;
  };

  interface PendingMember {
    colName: string;
    value: JsonAstNode;
    offset: number;
  }

  const pushObjectMembers = (
    stack: PendingMember[],
    prefix: string,
    members: Extract<JsonAstNode, { kind: 'object' }>['members'],
  ) => {
    const seen = new Map<string, number>();
    const expanded: PendingMember[] = [];
    for (const member of members) {
      const occ = (seen.get(member.key) ?? 0) + 1;
      seen.set(member.key, occ);
      const keyLabel = occ === 1 ? member.key : `${member.key} (${occ})`;
      expanded.push({
        colName: prefix ? `${prefix}.${keyLabel}` : keyLabel,
        value: member.value,
        offset: member.offset,
      });
    }
    for (let idx = expanded.length - 1; idx >= 0; idx--) {
      const item = expanded[idx];
      if (item) stack.push(item);
    }
  };

  for (const rowNode of rowsInput) {
    const rowMap = new Map<string, string>();
    const stack: PendingMember[] = [];
    pushObjectMembers(stack, '', rowNode.members);

    while (stack.length > 0) {
      const entry = stack.pop();
      if (!entry) break;
      const val = entry.value;
      if (nestedMode === 'flatten' && val.kind === 'object' && val.members.length > 0) {
        pushObjectMembers(stack, entry.colName, val.members);
        continue;
      }
      let targetCol = entry.colName;
      if (rowMap.has(targetCol)) {
        let suffix = 2;
        while (rowMap.has(`${entry.colName} (${suffix})`)) suffix++;
        targetCol = `${entry.colName} (${suffix})`;
      }
      if (!addColumn(targetCol)) {
        return fail(
          'OUTPUT_TOO_LARGE',
          `The table would have more than ${CSV_MAX_COLUMNS.toLocaleString('en-US')} columns.`,
          entry.offset,
        );
      }
      let cellText: string;
      if (val.kind === 'null') cellText = '';
      else if (val.kind === 'string') cellText = opts.mapText ? opts.mapText(val.value) : val.value;
      else if (val.kind === 'number' || val.kind === 'boolean') cellText = val.raw;
      else cellText = serializeCompactJson(val);

      if (FORMULA_LEAD_RE.test(cellText)) {
        if (formulaOffset < 0) formulaOffset = val.offset;
        if (protectFormulas) cellText = "'" + cellText;
      }
      rowMap.set(targetCol, cellText);
    }
    flatRows.push(rowMap);
  }

  const lines: string[] = [];
  let outputBytes = 0;
  const pushLine = (line: string): boolean => {
    const bytes = utf8ByteLength(line) + (lines.length > 0 ? eol.length : 0);
    if (outputBytes + bytes > CSV_MAX_OUTPUT_BYTES) return false;
    outputBytes += bytes;
    lines.push(line);
    return true;
  };

  if (includeHeader) {
    const headerCells = columns.map((c) => {
      const safeHeader = protectFormulas && FORMULA_LEAD_RE.test(c) ? "'" + c : c;
      return encodeCsvCell(safeHeader, sep);
    });
    if (!pushLine(headerCells.join(sep))) {
      return fail(
        'OUTPUT_TOO_LARGE',
        `The CSV would be larger than ${formatBytes(CSV_MAX_OUTPUT_BYTES)}.`,
        0,
      );
    }
  }

  for (let r = 0; r < flatRows.length; r++) {
    const rowMap = flatRows[r];
    if (!rowMap) continue;
    const rowCells = columns.map((col) => encodeCsvCell(rowMap.get(col) ?? '', sep));
    if (!pushLine(rowCells.join(sep))) {
      return fail(
        'OUTPUT_TOO_LARGE',
        `The CSV would be larger than ${formatBytes(CSV_MAX_OUTPUT_BYTES)}.`,
        rowsInput[r]?.offset ?? 0,
      );
    }
  }

  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  if (formulaOffset >= 0) {
    diagnostics.push({
      severity: 'warning',
      code: 'CSV_FORMULA_INJECTION',
      message: protectFormulas
        ? 'A cell starts with =, +, - or @, which a spreadsheet would run as a formula. An apostrophe was put in front of it.'
        : 'A cell starts with =, +, - or @, which a spreadsheet may run as a formula. Turn on Protect formulas before you open the file in Excel or Google Sheets.',
      ...textLocation(input, formulaOffset),
    });
  }

  return { ok: true, output: lines.join(eol), diagnostics };
};
