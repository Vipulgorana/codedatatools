/** Cuts a CSV file into smaller ones, between records, and packs them into a ZIP file. */
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { firstLoneSurrogateOffset, utf8ByteLength } from '../../workspace/utf8';
import { CsvSyntaxError, detectDelimiter, readRecords } from '../csv-to-json';
import { textLocation } from '../json-shared/location';
import { zipDeflated } from '../xlsx-shared';

export interface CsvSplitOptions {
  rows?: string | number;
  hasHeader?: boolean;
}

export interface ZipData {
  isBinary: true;
  bytes: Uint8Array;
  outputByteLength: number;
  /** One line per file, for the list beside the download. */
  files: string[];
}

export const CSV_SPLIT_HARD_BYTES = 20 * 1024 * 1024;
export const MAX_PARTS = 1000;

export const CSV_SPLIT_CODES = [
  'CSV_NO_RECORDS',
  'CSV_UNTERMINATED_QUOTE',
  'CSV_TEXT_AFTER_QUOTE',
  'SPLIT_BAD_SIZE',
  'SPLIT_TOO_MANY_PARTS',
  'INPUT_INVALID_UNICODE',
  'INPUT_TOO_LARGE',
] as const;

export const engine: Engine<CsvSplitOptions | undefined> = (input, options, ctx) => {
  const fail = (code: (typeof CSV_SPLIT_CODES)[number], message: string, offset = 0) => ({
    ok: false as const,
    diagnostics: [
      { severity: 'error', code, message, ...textLocation(input, offset) } satisfies Diagnostic,
    ],
  });
  const size = Number(options?.rows ?? 1000);
  if (!Number.isInteger(size) || size < 1)
    return fail('SPLIT_BAD_SIZE', 'Give the number of rows per file as a whole number from 1.');
  if (utf8ByteLength(input) > CSV_SPLIT_HARD_BYTES)
    return fail(
      'INPUT_TOO_LARGE',
      `The file is larger than the ${formatBytes(CSV_SPLIT_HARD_BYTES)} limit.`,
    );
  const lone = firstLoneSurrogateOffset(input);
  if (lone >= 0)
    return fail('INPUT_INVALID_UNICODE', 'The text contains half of a character pair.', lone);

  const start = input.charCodeAt(0) === 0xfeff ? 1 : 0;
  const offsets: number[] = [];
  try {
    for (const record of readRecords(input, start, detectDelimiter(input, start), () => undefined))
      offsets.push(record.offset);
  } catch (error) {
    if (!(error instanceof CsvSyntaxError)) throw error;
    return fail(error.code as 'CSV_UNTERMINATED_QUOTE', error.message, error.offset);
  }
  const hasHeader = options?.hasHeader !== false;
  const first = hasHeader ? 1 : 0;
  const count = offsets.length - first;
  if (count < 1) return fail('CSV_NO_RECORDS', 'There are no rows to split.');
  const parts = Math.ceil(count / size);
  if (parts > MAX_PARTS)
    return fail(
      'SPLIT_TOO_MANY_PARTS',
      `That makes ${parts.toLocaleString('en-US')} files. Put more rows in each, for at most ${MAX_PARTS.toLocaleString('en-US')} files.`,
    );

  const eol = input.includes('\r\n') ? '\r\n' : '\n';
  const header = hasHeader ? input.slice(offsets[0], offsets[1]).replace(/[\r\n]+$/, '') + eol : '';
  const encoder = new TextEncoder();
  const width = String(parts).length;
  const lines: string[] = [];
  const files = Array.from({ length: parts }, (_, i) => {
    const from = first + i * size;
    const to = Math.min(from + size, offsets.length);
    const body =
      input.slice(offsets[from], offsets[to] ?? input.length).replace(/[\r\n]+$/, '') + eol;
    const name = `part-${String(i + 1).padStart(width, '0')}.csv`;
    lines.push(
      `${name}: ${(to - from).toLocaleString('en-US')} ${to - from === 1 ? 'row' : 'rows'}`,
    );
    ctx.progress(i + 1, parts);
    return { name, bytes: encoder.encode((start ? '\ufeff' : '') + header + body) };
  });
  const bytes = zipDeflated(files);
  const data: ZipData = { isBinary: true, bytes, outputByteLength: bytes.length, files: lines };
  return {
    ok: true,
    output: [`ZIP file with ${parts} CSV ${parts === 1 ? 'file' : 'files'}`, ...lines].join('\n'),
    data,
    diagnostics: [],
  };
};
