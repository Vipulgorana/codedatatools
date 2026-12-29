import { formatBytes } from '../../workspace/format';
import type { Engine, EngineResult } from '../../workspace/contracts';

export const JSONL_VIEW_CODES = ['JSONL_EMPTY', 'JSONL_TOO_LARGE'] as const;
export const MAX_CHARS = 50_000_000;
const MAX_COLUMNS = 50;
/** The page reads the lines itself, so very many short ones would stop it from answering. */
const MAX_LINES = 2_000_000;

export interface JsonlRecord {
  /** Number of the line in the file, from 1. */
  line: number;
  text: string;
  /** What is wrong with this line, when it is not JSON. */
  problem?: string;
  value?: unknown;
}
export interface JsonlData {
  records: JsonlRecord[];
  /** Field names, in the order they first appear. */
  columns: string[];
  invalid: number;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** One cell of the table: text as it is, everything else as JSON. */
export function cell(value: unknown, column: string): string {
  if (!isObject(value) || !Object.hasOwn(value, column)) return '';
  const found = value[column];
  return typeof found === 'string' ? found : JSON.stringify(found);
}

/** Reads each line on its own, so one broken line does not hide the others. */
export const engine: Engine = (input): EngineResult => {
  const fail = (code: (typeof JSONL_VIEW_CODES)[number], message: string): EngineResult => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, line: 1, column: 1, offset: 0 }],
  });
  if (input.length > MAX_CHARS)
    return fail('JSONL_TOO_LARGE', `The file is larger than ${formatBytes(MAX_CHARS)}.`);
  const lines = input.replace(/^\uFEFF/, '').split('\n');
  if (lines.length > MAX_LINES)
    return fail(
      'JSONL_TOO_LARGE',
      `The file has more than ${MAX_LINES.toLocaleString('en-US')} lines. Split it first.`,
    );
  const columns = new Set<string>();
  const records: JsonlRecord[] = [];
  lines.forEach((raw, i) => {
    const text = raw.trim();
    if (!text) return;
    try {
      const value: unknown = JSON.parse(text);
      if (isObject(value))
        for (const key of Object.keys(value)) if (columns.size < MAX_COLUMNS) columns.add(key);
      records.push({ line: i + 1, text, value });
    } catch (error) {
      const problem = error instanceof Error ? error.message : 'Not JSON';
      records.push({ line: i + 1, text, problem });
    }
  });
  if (records.length === 0)
    return fail('JSONL_EMPTY', 'Paste or open JSON Lines: one value per line.');
  const invalid = records.filter((r) => r.problem).length;
  return {
    ok: true,
    output: `${records.length} records, ${invalid} invalid`,
    data: { records, columns: [...columns], invalid } satisfies JsonlData,
    diagnostics: [],
  };
};
