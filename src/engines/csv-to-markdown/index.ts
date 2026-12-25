import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import {
  CsvSyntaxError,
  DELIMITER_NAMES,
  detectDelimiter,
  readRecords,
  type CsvInputDelimiter,
} from '../csv-to-json';
import { textLocation } from '../json-shared/location';

export interface CsvToMarkdownOptions {
  delimiter?: CsvInputDelimiter;
  hasHeader?: boolean;
  /** `auto` puts number columns on the right. */
  align?: 'auto' | 'left' | 'center' | 'right';
  /** Pads the cells so that the source lines up. */
  pretty?: boolean;
}
export const CSV_TO_MARKDOWN_CODES = [
  'CSV_NO_RECORDS',
  'CSV_UNTERMINATED_QUOTE',
  'CSV_TEXT_AFTER_QUOTE',
  'CSV_DELIMITER_DETECTED',
  'MD_UNEVEN_ROWS',
  'INPUT_TOO_LARGE',
] as const;
const HARD_BYTES = 5 * 1024 * 1024;

const NUMBER = /^[-+]?[$€£]?\d[\d.,\s]*\s?[%€$£]?$/;
const cell = (text: string) =>
  text
    .trim()
    .replaceAll('\\', '\\\\')
    .replaceAll('|', '\\|')
    .replace(/\r\n?|\n/g, '<br>');

/** Columns that a text takes in an editor: East Asian letters and emoji take two. */
function screenWidth(text: string): number {
  let width = 0;
  for (const c of text)
    width +=
      /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]|\p{Extended_Pictographic}/u.test(
        c,
      )
        ? 2
        : /\p{M}/u.test(c)
          ? 0
          : 1;
  return width;
}

export const engine: Engine<CsvToMarkdownOptions | undefined> = (input, options): EngineResult => {
  const diagnostics: Diagnostic[] = [];
  const at = (
    severity: Diagnostic['severity'],
    code: (typeof CSV_TO_MARKDOWN_CODES)[number],
    message: string,
    offset = 0,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, offset) });
  if (utf8ByteLength(input) > HARD_BYTES)
    return {
      ok: false,
      diagnostics: [
        at('error', 'INPUT_TOO_LARGE', `The CSV is larger than ${formatBytes(HARD_BYTES)}.`),
      ],
    };
  const start = input.charCodeAt(0) === 0xfeff ? 1 : 0;
  const chosen = options?.delimiter ?? 'auto';
  const separator =
    chosen === 'auto' ? detectDelimiter(input, start) : chosen === 'tab' ? '\t' : chosen;
  if (chosen === 'auto' && separator !== ',')
    diagnostics.push(
      at(
        'info',
        'CSV_DELIMITER_DETECTED',
        `Read the text as ${DELIMITER_NAMES[separator] ?? separator}-separated. Choose another delimiter if that is wrong.`,
        start,
      ),
    );
  const rows: string[][] = [];
  let width = 0;
  let uneven = -1;
  try {
    for (const { cells, offset } of readRecords(input, start, separator, () => undefined)) {
      if (rows.length > 0 && cells.length !== width && uneven < 0) uneven = offset;
      width = Math.max(width, cells.length);
      rows.push(cells.map(cell));
    }
  } catch (error) {
    if (!(error instanceof CsvSyntaxError)) throw error;
    return {
      ok: false,
      diagnostics: [
        at(
          'error',
          error.code as (typeof CSV_TO_MARKDOWN_CODES)[number],
          error.message,
          error.offset,
        ),
      ],
    };
  }
  if (rows.length === 0)
    return {
      ok: false,
      diagnostics: [at('error', 'CSV_NO_RECORDS', 'There are no rows, only blank lines.')],
    };
  if (uneven >= 0)
    diagnostics.push(
      at(
        'warning',
        'MD_UNEVEN_ROWS',
        'This row has more or fewer cells than the first. Missing cells stay empty.',
        uneven,
      ),
    );
  // A Markdown table always has a header, so without one it gets an empty one.
  const header = options?.hasHeader === false ? [] : (rows.shift() ?? []);
  const align = Array.from({ length: width }, (_, i) => {
    if (options?.align && options.align !== 'auto') return options.align;
    const filled = rows.map((row) => row[i] ?? '').filter(Boolean);
    return filled.length > 0 && filled.every((text) => NUMBER.test(text)) ? 'right' : 'left';
  });
  const pretty = options?.pretty !== false;
  const widths = Array.from({ length: width }, (_, i) =>
    pretty
      ? Math.max(
          3,
          screenWidth(header[i] ?? ''),
          ...rows.slice(0, 5000).map((row) => screenWidth(row[i] ?? '')),
        )
      : 3,
  );
  const line = (cells: readonly string[]) =>
    `| ${widths
      .map((size, i) => {
        const text = cells[i] ?? '';
        const gap = pretty ? Math.max(0, size - screenWidth(text)) : 0;
        if (align[i] === 'right') return ' '.repeat(gap) + text;
        if (align[i] === 'center')
          return ' '.repeat(Math.floor(gap / 2)) + text + ' '.repeat(Math.ceil(gap / 2));
        return text + ' '.repeat(gap);
      })
      .join(' | ')} |`;
  const rule = `| ${widths
    .map((size, i) =>
      align[i] === 'right'
        ? `${'-'.repeat(size - 1)}:`
        : align[i] === 'center'
          ? `:${'-'.repeat(size - 2)}:`
          : '-'.repeat(size),
    )
    .join(' | ')} |`;
  return { ok: true, output: [line(header), rule, ...rows.map(line), ''].join('\n'), diagnostics };
};
