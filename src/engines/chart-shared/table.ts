/** Reads what people paste or drop for a chart: CSV, cells from a spreadsheet, JSON or an .xlsx file. */
import type { Diagnostic } from '../../workspace/contracts';
import { firstLoneSurrogateOffset } from '../../workspace/utf8';
import { CsvSyntaxError, detectDelimiter, readRecords } from '../csv-to-json';
import { parseJsonAst, serializeCompactJson, type JsonAstNode } from '../json-shared/ast';
import { textLocation } from '../json-shared/location';
import { openWorkbook, WorkbookError, type WorkbookProblem } from '../xlsx-shared/read';
import { numberStyle, readNumber } from './numbers';

export interface TableOptions {
  /** `auto` decides from the data whether the first row holds names. */
  header?: 'auto' | 'yes' | 'no';
  sheet?: string;
  binaryBytes?: Uint8Array;
}

export interface Table {
  columns: string[];
  rows: string[][];
  /** A comma can be a decimal sign only where it does not separate the cells. */
  separator: string;
}

export type TableResult = { ok: true; table: Table } | { ok: false };

const FILE_PROBLEMS: Record<WorkbookProblem, string> = {
  'old-format':
    'This is an old .xls file, or an .xlsx file with a password. Save it as .xlsx without a password.',
  'not-a-workbook': 'This file is neither text nor an .xlsx workbook.',
  damaged:
    'The workbook is damaged or incomplete. Open it in your spreadsheet program and save it again.',
  'too-large': 'The sheet is larger than 200 MB once unpacked.',
};
const MAX_COLUMNS = 1_000;

const cellText = (node: JsonAstNode): string =>
  node.kind === 'string'
    ? node.value
    : node.kind === 'null'
      ? ''
      : node.kind === 'number' || node.kind === 'boolean'
        ? node.raw
        : serializeCompactJson(node);

/** `{"a":{"b":1}}` has the column `a.b`. */
function flatten(
  node: Extract<JsonAstNode, { kind: 'object' }>,
  prefix: string,
  into: Map<string, string>,
  depth = 0,
): void {
  for (const { key, value } of node.members) {
    const name = prefix + key;
    if (value.kind === 'object' && value.members.length > 0 && depth < 5)
      flatten(value, `${name}.`, into, depth + 1);
    else into.set(name, cellText(value));
  }
}

function tableFromJson(root: JsonAstNode): Omit<Table, 'separator'> | null {
  if (root.kind === 'array') {
    if (root.items.length === 0) return null;
    if (root.items.every((item) => item.kind === 'array')) {
      const rows = root.items.map((item) =>
        item.kind === 'array' ? item.items.map(cellText) : [],
      );
      return withHeader(rows, 'auto', '');
    }
    if (root.items.some((item) => item.kind === 'object')) {
      const columns = new Map<string, number>();
      const records = root.items.map((item) => {
        const cells = new Map<string, string>();
        if (item.kind === 'object') flatten(item, '', cells);
        for (const name of cells.keys())
          if (!columns.has(name) && columns.size < MAX_COLUMNS) columns.set(name, columns.size);
        return cells;
      });
      const names = [...columns.keys()];
      return { columns: names, rows: records.map((r) => names.map((n) => r.get(n) ?? '')) };
    }
    return { columns: ['Value'], rows: root.items.map((item) => [cellText(item)]) };
  }
  if (root.kind !== 'object') return null;
  const { members } = root;
  // An answer of an API: the rows are in one of its fields.
  const list = members.find(
    ({ value }) => value.kind === 'array' && value.items.some((i) => i.kind === 'object'),
  );
  if (list) return tableFromJson(list.value);
  const lists = members.filter(({ value }) => value.kind === 'array');
  if (lists.length > 0) {
    const columns = lists.map(({ value }) =>
      value.kind === 'array' ? value.items.map(cellText) : [],
    );
    const length = columns.reduce((max, c) => Math.max(max, c.length), 0);
    return {
      columns: lists.map((l) => l.key),
      rows: Array.from({ length }, (_, i) => columns.map((c) => c[i] ?? '')),
    };
  }
  const objects = members.filter(({ value }) => value.kind === 'object');
  if (objects.length === members.length && members.length > 0) {
    // {"Berlin": {"2024": 1}, "Paris": {"2024": 2}}
    const inner = tableFromJson({ kind: 'array', items: members.map((m) => m.value), offset: 0 });
    if (!inner) return null;
    return {
      columns: ['Name', ...inner.columns],
      rows: inner.rows.map((row, i) => [members[i]?.key ?? '', ...row]),
    };
  }
  if (members.length === 0) return null;
  return { columns: ['Name', 'Value'], rows: members.map((m) => [m.key, cellText(m.value)]) };
}

/** Names from the first row, or `Column 1` and so on. Every name is used once. */
function withHeader(
  all: string[][],
  header: 'auto' | 'yes' | 'no',
  separator: string,
): Omit<Table, 'separator'> | null {
  const rows = all.filter((row) => row.some((cell) => cell.trim() !== ''));
  const first = rows[0];
  if (!first) return null;
  let width = 0;
  for (const row of rows) width = Math.max(width, Math.min(row.length, MAX_COLUMNS));
  const numeric = (row: readonly string[] | undefined, c: number) => {
    const cell = row?.[c] ?? '';
    return readNumber(cell, numberStyle([cell], separator)) !== null;
  };
  const hasHeader =
    header === 'yes' ||
    (header === 'auto' &&
      rows.length > 1 &&
      ((first[0] ?? '').trim() === '' ||
        Array.from({ length: width }, (_, c) => c).some(
          (c) => (first[c] ?? '').trim() !== '' && !numeric(first, c) && numeric(rows[1], c),
        ) ||
        // Without any numbers a header cannot be told from a row, but several names are usual.
        (width > 1 && !first.some((_, c) => numeric(first, c)))));
  const used = new Set<string>();
  const columns = Array.from({ length: width }, (_, c) => {
    const base = (hasHeader ? (first[c] ?? '').trim() : '') || `Column ${c + 1}`;
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base} (${n})`;
    used.add(name);
    return name;
  });
  const body = hasHeader ? rows.slice(1) : rows;
  return { columns, rows: body.map((row) => columns.map((_, c) => (row[c] ?? '').trim())) };
}

export function readTable(
  input: string,
  options: TableOptions,
  report: (
    severity: Diagnostic['severity'],
    code: string,
    message: string,
    offset?: number,
  ) => void,
): TableResult {
  const fail = (code: string, message: string, offset = 0): TableResult => {
    report('error', code, message, offset);
    return { ok: false };
  };
  const header = options.header ?? 'auto';
  let text = input;
  const bytes = options.binaryBytes;
  if (bytes) {
    if (bytes[0] === 0x50 || bytes[0] === 0xd0) {
      try {
        const workbook = openWorkbook(bytes);
        const names = workbook.sheets.map((s) => s.name);
        const wanted = options.sheet?.trim().toLowerCase() ?? '';
        let index = Math.max(
          0,
          workbook.sheets.findIndex((s) => !s.hidden),
        );
        if (wanted) {
          index = names.findIndex((n) => n.toLowerCase() === wanted);
          if (index < 0 && /^\d+$/.test(wanted) && Number(wanted) <= names.length)
            index = Number(wanted) - 1;
          if (index < 0)
            return fail(
              'CHART_SHEET_NOT_FOUND',
              `There is no sheet with that name. The workbook has ${names
                .slice(0, 20)
                .map((n) => `"${n}"`)
                .join(', ')}.`,
            );
        }
        if (names.length > 1)
          report(
            'info',
            'CHART_OTHER_SHEETS',
            `This is the sheet "${names[index]}", one of ${names.length}. Enter another name under Sheet to use that one.`,
          );
        const table = withHeader(
          workbook.readSheet(index, () => undefined),
          header,
          '',
        );
        if (!table) return fail('CHART_EMPTY', 'There are no filled cells.');
        return { ok: true, table: { ...table, separator: '' } };
      } catch (error) {
        if (error instanceof WorkbookError)
          return fail('CHART_FILE_UNREADABLE', FILE_PROBLEMS[error.problem]);
        throw error;
      }
    }
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      return fail(
        'CHART_FILE_UNREADABLE',
        'This file is neither UTF-8 text nor an .xlsx workbook. Save it as "CSV UTF-8" or .xlsx.',
      );
    }
  }
  const lone = firstLoneSurrogateOffset(text);
  if (lone >= 0)
    return fail('CHART_TEXT_BROKEN', 'The text contains half of a character pair.', lone);
  const start = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const begin = /\S/.exec(text.slice(start))?.[0];
  if (begin === undefined) return fail('CHART_EMPTY', 'There is no data yet.');
  if (begin === '[' || begin === '{') {
    const parsed = parseJsonAst(text, { maxNodes: 1_000_000 });
    if (!parsed.ok) {
      const error = parsed.diagnostics.find((d) => d.severity === 'error');
      return fail('CHART_JSON_INVALID', error?.message ?? 'The JSON has an error.', error?.offset);
    }
    const table = tableFromJson(parsed.root);
    if (!table || table.rows.length === 0)
      return fail('CHART_JSON_NO_ROWS', 'There is no list or object with values in this JSON.');
    return { ok: true, table: { ...table, separator: 'json' } };
  }
  const separator = detectDelimiter(text, start);
  try {
    const rows = [...readRecords(text, start, separator, () => undefined)].map((r) => r.cells);
    const table = withHeader(rows, header, separator);
    if (!table || table.rows.length === 0)
      return fail('CHART_EMPTY', 'There are column names but no rows below them.');
    return { ok: true, table: { ...table, separator } };
  } catch (error) {
    if (!(error instanceof CsvSyntaxError)) throw error;
    return fail('CHART_CSV_INVALID', error.message, error.offset);
  }
}

export const locate = (input: string, offset: number) => textLocation(input, offset);
