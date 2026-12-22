import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES, scanJson } from '../json-shared/scan';
import { utf8ByteLength } from '../../workspace/utf8';

export type RepairFormatMode = '2' | '4' | 'compact';

export interface JsonRepairOptions {
  format?: RepairFormatMode;
}

export const REPAIR_MAX_DEPTH = 2_500;
export const REPAIR_MAX_OUTPUT_BYTES = 10 * 1024 * 1024;
export const REPAIR_MAX_CHANGES = 10_000;
export const REPAIR_DISPLAY_CHANGE_LIMIT = 50;

export const JSON_REPAIR_ERROR_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  'INPUT_TOO_LARGE',
  'OUTPUT_TOO_LARGE',
  'REPAIR_UNSUPPORTED_CONSTRUCT',
  'REPAIR_AMBIGUOUS_SYNTAX',
] as const;

export const JSON_REPAIR_WARNING_CODES = [
  ...JSON_WARNING_CODES,
  'REPAIR_APPLIED',
  'REPAIR_CHANGE',
  'REPAIR_CHANGE_LIMIT',
  'REPAIR_NO_CHANGES',
] as const;

export interface RepairChange {
  line: number;
  column: number;
  offset: number;
  kind:
    | 'trailing-comma'
    | 'comment'
    | 'single-quoted-string'
    | 'unquoted-key'
    | 'python-literal'
    | 'control-char-in-string'
    | 'outer-whitespace';
  description: string;
}

export interface RepairReportResult {
  ok: true;
  output: string;
  changes: RepairChange[];
  totalChanges: number;
  diagnostics: Diagnostic[];
}

export interface RepairReportError {
  ok: false;
  diagnostics: Diagnostic[];
}

const NUMBER_RE = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[Ee][+-]?[0-9]+)?/y;
const ESCAPE_HEX_RE = /^[0-9a-fA-F]{4}$/;
const UNQUOTED_KEY_RE = /[A-Za-z_$][A-Za-z0-9_$-]*/y;

function hexEscape(code: number): string {
  if (code === 0x08) return '\\b';
  if (code === 0x09) return '\\t';
  if (code === 0x0a) return '\\n';
  if (code === 0x0c) return '\\f';
  if (code === 0x0d) return '\\r';
  return '\\u' + code.toString(16).padStart(4, '0');
}

/** Sets line/column (same rules as textLocation) for every change in a single pass over the input. */
function locateChanges(input: string, changes: RepairChange[]): void {
  let base = 0;
  let line = 1;
  let column = 1;
  for (const change of [...changes].sort((a, b) => a.offset - b.offset)) {
    const loc = textLocation(input.slice(base, change.offset), change.offset - base);
    column = loc.line === 1 ? column + loc.column - 1 : loc.column;
    line += loc.line - 1;
    base = change.offset;
    change.line = line;
    change.column = column;
  }
}

/**
 * Conservative, deterministic JSON heuristic repairer.
 * Applies ONLY well-defined fixes (trailing commas, `//`/`/* *\/` comments, `'...'` strings,
 * unquoted identifier keys, Python `True`/`False`/`None`, raw control chars inside quotes, NBSP
 * whitespace), logs every change with line/column, refuses ambiguous or missing values, and
 * revalidates 100% of candidate output through the strict shared RFC 8259 scanner (`scanJson`).
 */
export function repairJsonDetailed(
  input: string,
  options: JsonRepairOptions = {},
  ctx?: { progress(done: number, total: number): void },
): RepairReportResult | RepairReportError {
  const mode: RepairFormatMode = options.format ?? '2';
  const hadBom = input.charCodeAt(0) === 0xfeff;
  let i = hadBom ? 1 : 0;
  const out: string[] = [];
  let outBytes = 0;
  const changes: RepairChange[] = [];
  let totalChanges = 0;
  let nextProgress = 0;

  type Phase = 'value' | 'key' | 'colon' | 'separator';
  const frames: { close: '}' | ']'; phase: Phase }[] = [];
  let complete = false;
  let trailingNewline = false;

  const fail = (code: string, message: string, offset = i): RepairReportError => ({
    ok: false,
    diagnostics: [{ severity: 'error', code, message, ...textLocation(input, offset) }],
  });

  const emit = (s: string, offset: number): RepairReportError | null => {
    const len = utf8ByteLength(s);
    if (outBytes + len > REPAIR_MAX_OUTPUT_BYTES) {
      return fail(
        'OUTPUT_TOO_LARGE',
        `Repaired output would exceed the ${formatBytes(REPAIR_MAX_OUTPUT_BYTES)} limit.`,
        offset,
      );
    }
    outBytes += len;
    out.push(s);
    return null;
  };

  const recordChange = (offset: number, kind: RepairChange['kind'], description: string) => {
    totalChanges++;
    if (changes.length >= REPAIR_MAX_CHANGES) return;
    // Line and column are filled in by locateChanges(): resolving each one here rescans the input.
    changes.push({ line: 1, column: 1, offset, kind, description });
  };

  const skipWsAndComments = (): RepairReportError | null => {
    while (i < input.length) {
      const ch = input.charAt(i);
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
        if (complete && (ch === '\r' || ch === '\n')) trailingNewline = true;
        i++;
        continue;
      }
      if (ch === '\u00a0') {
        recordChange(
          i,
          'outer-whitespace',
          'Replaced non-breaking space (U+00A0) with standard whitespace.',
        );
        i++;
        continue;
      }
      if (ch === '/' && input.charAt(i + 1) === '/') {
        const start = i;
        i += 2;
        while (i < input.length && input.charAt(i) !== '\n' && input.charAt(i) !== '\r') i++;
        recordChange(start, 'comment', 'Removed single-line (//) comment.');
        continue;
      }
      if (ch === '/' && input.charAt(i + 1) === '*') {
        const start = i;
        const endIdx = input.indexOf('*/', i + 2);
        if (endIdx < 0) {
          return fail('JSON_COMMENT_NOT_ALLOWED', 'Unterminated block comment (/* ... */).', start);
        }
        i = endIdx + 2;
        recordChange(start, 'comment', 'Removed block (/* ... */) comment.');
        continue;
      }
      break;
    }
    return null;
  };

  while (true) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }
    const wsErr = skipWsAndComments();
    if (wsErr) return wsErr;
    if (i >= input.length) break;

    const c = input.charAt(i);
    const frame = frames.at(-1);

    if (!frame && complete) {
      return fail(
        trailingNewline ? 'JSON_TRAILING_CONTENT' : 'REPAIR_UNSUPPORTED_CONSTRUCT',
        'Multiple top-level JSON values or trailing text cannot be repaired safely without merging records.',
      );
    }

    if (frame && c === frame.close && frame.phase !== 'colon') {
      if (frame.phase === 'value' && frame.close === '}') {
        return fail(
          'REPAIR_AMBIGUOUS_SYNTAX',
          'Expected an object member value before closing brace.',
        );
      }
      frames.pop();
      const err = emit(c, i);
      if (err) return err;
      i++;
      continue;
    }

    if (frame?.phase === 'separator') {
      if (c !== ',') {
        return fail(
          'REPAIR_AMBIGUOUS_SYNTAX',
          'Missing comma or unexpected token between items — cannot repair safely without guessing boundaries.',
        );
      }
      const commaOffset = i++;
      const lookErr = skipWsAndComments();
      if (lookErr) return lookErr;
      const nextChar = input.charAt(i);
      if (nextChar === frame.close) {
        recordChange(
          commaOffset,
          'trailing-comma',
          `Removed trailing comma before '${frame.close}'.`,
        );
        frame.phase = 'separator';
        continue;
      }
      if (!nextChar) {
        return fail('JSON_UNEXPECTED_END', 'Input ended after a comma.');
      }
      const err = emit(',', commaOffset);
      if (err) return err;
      frame.phase = frame.close === '}' ? 'key' : 'value';
      continue;
    }

    if (frame?.phase === 'colon') {
      if (c !== ':') {
        return fail(
          'REPAIR_AMBIGUOUS_SYNTAX',
          "Missing ':' after object key — ambiguous structure.",
        );
      }
      const err = emit(':', i);
      if (err) return err;
      frame.phase = 'value';
      i++;
      continue;
    }

    const expectingKey = frame?.phase === 'key';
    if (frame) frame.phase = expectingKey ? 'colon' : 'separator';
    else complete = true;

    const start = i;
    if (c === '"' || c === "'") {
      const quote = c;
      i++;
      const strChunks: string[] = ['"'];
      let closed = false;
      let fixedControls = false;

      while (i < input.length) {
        const ch = input.charAt(i);
        const code = input.charCodeAt(i);
        if (ch === quote) {
          i++;
          closed = true;
          break;
        }
        if (quote === "'" && ch === '"') {
          strChunks.push('\\"');
          i++;
          continue;
        }
        if (code < 0x20) {
          fixedControls = true;
          strChunks.push(hexEscape(code));
          i++;
          continue;
        }
        if (ch === '\\') {
          const next = input.charAt(i + 1);
          if (!next) {
            return fail('JSON_INVALID_ESCAPE', 'Trailing backslash inside string literal.', i);
          }
          if (quote === "'" && next === "'") {
            strChunks.push("'");
            i += 2;
            continue;
          }
          if (next === 'u') {
            if (!ESCAPE_HEX_RE.test(input.slice(i + 2, i + 6))) {
              return fail('JSON_INVALID_ESCAPE', 'Invalid \\uXXXX escape inside string.', i);
            }
            strChunks.push(input.slice(i, i + 6));
            i += 6;
            continue;
          }
          if ('"\\/bfnrt'.includes(next)) {
            strChunks.push('\\' + next);
            i += 2;
            continue;
          }
          return fail(
            'JSON_INVALID_ESCAPE',
            `Unsupported escape sequence "\\${next}" — cannot guess intended character.`,
            i,
          );
        }
        if (code >= 0xd800 && code <= 0xdfff) {
          const low = input.charCodeAt(i + 1);
          if (code > 0xdbff || !(low >= 0xdc00 && low <= 0xdfff)) {
            return fail('INPUT_INVALID_UNICODE', 'Unpaired UTF-16 surrogate in string.', i);
          }
          strChunks.push(input.slice(i, i + 2));
          i += 2;
          continue;
        }
        strChunks.push(ch);
        i++;
      }

      if (!closed) {
        return fail('JSON_UNTERMINATED_STRING', `Missing closing ${quote} quote for string.`);
      }
      strChunks.push('"');
      if (quote === "'") {
        recordChange(
          start,
          'single-quoted-string',
          `Converted single-quoted ${expectingKey ? 'key' : 'string'} to double quotes.`,
        );
      }
      if (fixedControls) {
        recordChange(
          start,
          'control-char-in-string',
          'Escaped literal control character inside string.',
        );
      }
      const err = emit(strChunks.join(''), start);
      if (err) return err;
      continue;
    }

    if (expectingKey) {
      UNQUOTED_KEY_RE.lastIndex = i;
      const match = UNQUOTED_KEY_RE.exec(input);
      if (!match) {
        return fail('JSON_EXPECTED_KEY', 'Expected a quoted or simple identifier object key.');
      }
      const key = match[0];
      i = UNQUOTED_KEY_RE.lastIndex;
      recordChange(start, 'unquoted-key', `Wrapped unquoted object key "${key}" in double quotes.`);
      const err = emit(JSON.stringify(key), start);
      if (err) return err;
      continue;
    }

    if (c === '{' || c === '[') {
      if (frames.length >= REPAIR_MAX_DEPTH) {
        return fail(
          'INPUT_TOO_DEEP',
          `Nesting exceeds the ${REPAIR_MAX_DEPTH.toLocaleString('en-US')}-level repair cap.`,
        );
      }
      frames.push({ close: c === '{' ? '}' : ']', phase: c === '{' ? 'key' : 'value' });
      const err = emit(c, start);
      if (err) return err;
      i++;
      continue;
    }

    if (c === '-' || /[0-9]/.test(c)) {
      NUMBER_RE.lastIndex = i;
      if (!NUMBER_RE.test(input)) {
        return fail(
          'REPAIR_UNSUPPORTED_CONSTRUCT',
          'Non-standard number literal (e.g. leading zero, hex, bare decimal) — repair refused to avoid changing numeric meaning.',
        );
      }
      i = NUMBER_RE.lastIndex;
      if (/[0-9.EeXxBbOo]/.test(input.charAt(i))) {
        return fail(
          'REPAIR_UNSUPPORTED_CONSTRUCT',
          'Non-standard number continuation — repair refused cleanly.',
        );
      }
      const err = emit(input.slice(start, i), start);
      if (err) return err;
      continue;
    }

    // Python booleans / None vs strict JSON keywords
    const matchWord = /^[A-Za-z_][A-Za-z0-9_]*/.exec(input.slice(i));
    const word = matchWord?.[0] ?? '';
    if (word === 'true' || word === 'false' || word === 'null') {
      i += word.length;
      const err = emit(word, start);
      if (err) return err;
      continue;
    }
    if (word === 'True' || word === 'False' || word === 'None') {
      const replacement = word === 'True' ? 'true' : word === 'False' ? 'false' : 'null';
      i += word.length;
      recordChange(
        start,
        'python-literal',
        `Converted Python literal '${word}' to JSON '${replacement}'.`,
      );
      const err = emit(replacement, start);
      if (err) return err;
      continue;
    }
    if (word === 'NaN' || word === 'Infinity' || word === 'undefined') {
      return fail(
        'REPAIR_UNSUPPORTED_CONSTRUCT',
        `Token '${word}' cannot be losslessly converted to RFC 8259 JSON without altering data semantics.`,
      );
    }

    return fail(
      'REPAIR_AMBIGUOUS_SYNTAX',
      'Unexpected character or missing value — repair refused cleanly.',
    );
  }

  if (frames.length > 0 || !complete) {
    return fail(
      'JSON_UNEXPECTED_END',
      'Unexpected end of input — missing closing braces or value.',
    );
  }

  const rawRepaired = out.join('');
  // Always revalidate 100% of candidate output with strict shared RFC 8259 scanner!
  const verified = scanJson(
    rawRepaired,
    mode === 'compact'
      ? { mode: 'minify', maxDepth: REPAIR_MAX_DEPTH }
      : {
          mode: 'format',
          indentUnit: mode === '4' ? '    ' : '  ',
          maxDepth: REPAIR_MAX_DEPTH,
          maxOutputBytes: REPAIR_MAX_OUTPUT_BYTES,
        },
    ctx,
  );
  if (!verified.ok || verified.output === undefined) {
    return { ok: false, diagnostics: verified.diagnostics };
  }

  locateChanges(input, changes);
  const diagnostics: Diagnostic[] = [...verified.diagnostics];
  if (totalChanges === 0) {
    diagnostics.push({
      severity: 'info',
      code: 'REPAIR_NO_CHANGES',
      message: 'Input is already valid RFC 8259 JSON (0 heuristic repairs applied).',
      line: 1,
      column: 1,
      offset: 0,
    });
  } else {
    diagnostics.push({
      severity: 'warning',
      code: 'REPAIR_APPLIED',
      message: `Applied ${totalChanges.toLocaleString('en-US')} heuristic ${totalChanges === 1 ? 'repair' : 'repairs'} and revalidated against strict RFC 8259 syntax. Review the changes below before accepting or exporting.`,
      line: changes[0]?.line ?? 1,
      column: changes[0]?.column ?? 1,
      offset: changes[0]?.offset ?? 0,
    });
    for (const ch of changes.slice(0, REPAIR_DISPLAY_CHANGE_LIMIT)) {
      diagnostics.push({
        severity: 'info',
        code: 'REPAIR_CHANGE',
        message: `[${ch.kind}] ${ch.description}`,
        line: ch.line,
        column: ch.column,
        offset: ch.offset,
      });
    }
    if (totalChanges > REPAIR_DISPLAY_CHANGE_LIMIT) {
      const capMsg =
        totalChanges > REPAIR_MAX_CHANGES
          ? `Showing first ${REPAIR_DISPLAY_CHANGE_LIMIT} of ${totalChanges.toLocaleString('en-US')} repairs inline (per-line tracking capped at ${REPAIR_MAX_CHANGES.toLocaleString('en-US')}).`
          : `Showing first ${REPAIR_DISPLAY_CHANGE_LIMIT} of ${totalChanges.toLocaleString('en-US')} tracked repairs inline.`;
      diagnostics.push({
        severity: 'info',
        code: 'REPAIR_CHANGE_LIMIT',
        message: `${capMsg} Inspect repaired output before accepting or downloading.`,
        line: changes[REPAIR_DISPLAY_CHANGE_LIMIT - 1]?.line ?? 1,
        column: changes[REPAIR_DISPLAY_CHANGE_LIMIT - 1]?.column ?? 1,
        offset: changes[REPAIR_DISPLAY_CHANGE_LIMIT - 1]?.offset ?? 0,
      });
    }
  }

  return { ok: true, output: verified.output, changes, totalChanges, diagnostics };
}

export const engine: Engine<(JsonRepairOptions & { formatResult?: 'detailed' }) | undefined> = (
  input,
  options,
  ctx,
): EngineResult => {
  const res = repairJsonDetailed(input, options, ctx);
  if (!res.ok) return { ok: false, diagnostics: res.diagnostics };
  if (options?.formatResult === 'detailed') {
    return {
      ok: true,
      output: JSON.stringify({
        output: res.output,
        changes: res.changes,
        totalChanges: res.totalChanges,
      }),
      diagnostics: res.diagnostics,
    };
  }
  return { ok: true, output: res.output, diagnostics: res.diagnostics };
};
