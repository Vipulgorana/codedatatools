import type { Engine, EngineResult } from '../../workspace/contracts';
import { engine as toJson, type CsvInputDelimiter } from '../csv-to-json';

export const CSV_VIEW_CODES = [
  'INPUT_TOO_LARGE',
  'CSV_NO_RECORDS',
  'CSV_UNTERMINATED_QUOTE',
  'CSV_TOO_MANY_COLUMNS',
] as const;

/** The page reads the table itself, so very many short rows would stop it from answering. */
const MAX_ROWS = 2_000_000;

export interface CsvViewData {
  /** Every row as it was written, the first one included. */
  rows: string[][];
  columns: number;
}

/** Reads the table with the CSV to JSON reader, so both tools agree on quotes and delimiters. */
export const engine: Engine<{ delimiter?: CsvInputDelimiter } | undefined> = (
  input,
  options,
  ctx,
): EngineResult => {
  let lines = 1;
  for (let at = input.indexOf('\n'); at >= 0; at = input.indexOf('\n', at + 1)) lines++;
  if (lines > MAX_ROWS)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `The file has more than ${MAX_ROWS.toLocaleString('en-US')} lines. Split it first, for example with the CSV Splitter.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  const result = toJson(
    input,
    {
      delimiter: options?.delimiter ?? 'auto',
      hasHeader: false,
      shape: 'arrays',
      detectTypes: false,
      indent: 'compact',
    },
    ctx,
  );
  if (!result.ok || result.output === undefined) return result;
  const rows = JSON.parse(result.output) as string[][];
  const columns = rows.reduce((max, row) => Math.max(max, row.length), 0);
  return {
    ok: true,
    output: `${rows.length} rows, ${columns} columns`,
    data: { rows, columns } satisfies CsvViewData,
    diagnostics: result.diagnostics,
  };
};

/** Numbers sort by value and before text; empty cells go last. */
export function compareCells(a: string, b: string): number {
  if (a === b) return 0;
  if (a === '') return 1;
  if (b === '') return -1;
  const x = Number(a);
  const y = Number(b);
  const xn = !Number.isNaN(x);
  const yn = !Number.isNaN(y);
  if (xn && yn) return x - y;
  if (xn !== yn) return xn ? -1 : 1;
  return a.localeCompare(b, 'en', { numeric: true });
}
