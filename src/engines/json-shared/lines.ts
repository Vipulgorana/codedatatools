/** JSON Lines (also called NDJSON): one JSON value per line, common in logs and exports. */
import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import { parseJsonAst, type JsonAstNode, type JsonAstResult, type ParseAstOptions } from './ast';
import { scanJson, type JsonScanConfig } from './scan';

export const JSON_LINES_CODE = 'JSON_LINES';

interface JsonLine {
  /** Position in the input. */
  start: number;
  /** Number of the line in the input, from 1. */
  number: number;
  text: string;
}

/**
 * The lines with content, or `undefined` unless this is JSON Lines: the first of them is a complete
 * object or array, and the next one starts another. A single document is never split.
 */
function jsonLines(input: string): JsonLine[] | undefined {
  const lines: JsonLine[] = [];
  let start = input.charCodeAt(0) === 0xfeff ? 1 : 0;
  for (let number = 1; start <= input.length; number++) {
    let end = input.indexOf('\n', start);
    if (end < 0) end = input.length;
    const text = input.slice(start, end);
    if (text.trim()) {
      if (lines.length < 2 && !/^[ \t]*[[{]/.test(text)) return undefined;
      if (lines.length === 0 && !scanJson(text, { mode: 'validate' }).ok) return undefined;
      lines.push({ start, number, text });
    }
    start = end + 1;
  }
  return lines.length > 1 ? lines : undefined;
}

/** Moves a message about one line to its place in the input. */
function inInput(d: Diagnostic, line: JsonLine, record: number): Diagnostic {
  return {
    ...d,
    message: `Record ${record.toLocaleString('en-US')}: ${d.message}`,
    line: line.number,
    offset: line.start + d.offset,
    ...(d.fix && {
      fix: {
        ...d.fix,
        edits: d.fix.edits.map((e) => ({
          ...e,
          from: line.start + e.from,
          to: line.start + e.to,
        })),
      },
    }),
  };
}

const notice = (records: number, more: string): Diagnostic => ({
  severity: 'info',
  code: JSON_LINES_CODE,
  message: `Read as JSON Lines: ${records.toLocaleString('en-US')} records, one per line.${more}`,
  line: 1,
  column: 1,
  offset: 0,
});

/** `scanJson` for one document or for JSON Lines. */
export function scanDocuments(
  input: string,
  config: JsonScanConfig,
  ctx?: EngineContext,
): EngineResult {
  const single = scanJson(input, config, ctx);
  if (single.ok || single.diagnostics[0]?.code !== 'JSON_TRAILING_CONTENT') return single;
  const lines = jsonLines(input);
  if (!lines) return single;

  const outputs: string[] = [];
  const warnings: Diagnostic[] = [];
  const maxBytes = config.mode === 'format' ? config.maxOutputBytes : Infinity;
  let bytes = 0;
  for (const [i, line] of lines.entries()) {
    if (i % 1_000 === 0) ctx?.progress(line.start, input.length);
    const result = scanJson(line.text, config);
    const problems = result.diagnostics.map((d) => inInput(d, line, i + 1));
    if (!result.ok) return { ok: false, diagnostics: problems };
    // As with one document, only the first repeated name is reported.
    if (warnings.length === 0) warnings.push(...problems);
    if (config.mode === 'validate') continue;
    bytes += utf8ByteLength(result.output ?? '') + 1;
    if (bytes > maxBytes)
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'OUTPUT_TOO_LARGE',
            message: `Formatted output would exceed the ${formatBytes(maxBytes)} limit. Split the file into smaller parts.`,
            line: line.number,
            column: 1,
            offset: line.start,
          },
        ],
      };
    outputs.push(result.output ?? '');
  }

  if (config.mode === 'validate')
    return {
      ok: true,
      output: [
        'Valid JSON Lines (one JSON value per line)',
        `Records: ${lines.length.toLocaleString('en-US')}`,
        'Each record is valid JSON (RFC 8259). The file as a whole is not one JSON document.',
        'Scope: syntax check only — does not validate against JSON Schema.',
      ].join('\n'),
      diagnostics: warnings,
    };
  const more =
    config.mode === 'format'
      ? ' The formatted records are easier to read, but no longer JSON Lines.'
      : '';
  return {
    ok: true,
    output: outputs.join('\n'),
    diagnostics: [...warnings, notice(lines.length, more)],
  };
}

/** Moves every position in the tree by one character to the left. */
function shiftBack(root: JsonAstNode): void {
  const stack = [root];
  for (let node = stack.pop(); node; node = stack.pop()) {
    node.offset = Math.max(0, node.offset - 1);
    if (node.kind === 'array') for (const item of node.items) stack.push(item);
    else if (node.kind === 'object')
      for (const m of node.members) {
        m.offset--;
        stack.push(m.value);
      }
  }
}

/** `parseJsonAst` for one document, or for JSON Lines, which become one array of records. */
export function parseDocuments(
  input: string,
  options: ParseAstOptions = {},
  ctx?: EngineContext,
): JsonAstResult {
  const single = parseJsonAst(input, options, ctx);
  if (single.ok || single.diagnostics[0]?.code !== 'JSON_TRAILING_CONTENT') return single;
  const lines = jsonLines(input);
  if (!lines) return single;

  const warnings: Diagnostic[] = [];
  for (const [i, line] of lines.entries()) {
    const checked = scanJson(line.text, { mode: 'validate' });
    const problems = checked.diagnostics.map((d) => inInput(d, line, i + 1));
    if (!checked.ok) return { ok: false, diagnostics: problems };
    if (warnings.length === 0) warnings.push(...problems);
  }
  // Every record keeps its distance to the others, so positions are off by the first bracket only.
  let array = '[';
  let at = 0;
  for (const [i, line] of lines.entries()) {
    const between = input.slice(at, line.start);
    array += i === 0 ? ' '.repeat(between.length) : between.replace('\n', ',');
    array += line.text;
    at = line.start + line.text.length;
  }
  const parsed = parseJsonAst(array + ']', options, ctx);
  // Each record is valid, so only a limit can be exceeded here.
  if (!parsed.ok) return parsed;
  shiftBack(parsed.root);
  return { ...parsed, diagnostics: [...warnings, notice(lines.length, '')] };
}
