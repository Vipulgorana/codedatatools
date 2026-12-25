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
    | 'outer-whitespace'
    | 'surrounding-text'
    | 'curly-quotes'
    | 'missing-comma'
    | 'missing-bracket'
    | 'number'
    | 'escape'
    | 'cut-off';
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
/** A key with its colon, which shows that a new entry starts here. */
const KEY_AHEAD_RE = /(?:"[^"\\\n]*"|'[^'\\\n]*'|[“”][^“”"\n]*[“”"]|[A-Za-z_$][\w$-]*)\s*:/y;
/** Spellings of a decimal number that JSON refuses although the value is clear: .5, 5. and +5. */
const LOOSE_NUMBER_RE = /[+-]?(?:(?:0|[1-9]\d*)(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?(?![\w.])/y;
const FENCE_RE = /^\s*(?:`{3,}|~{3,})[^\n]*\n/;
const CLOSING_QUOTES: Record<string, string> = {
  '"': '"',
  "'": "'",
  '“': '”“"',
  '”': '”“"',
  '„': '“”"',
  '‘': "’‘'",
  '’': "’‘'",
};

/**
 * Where the JSON starts when other text stands in front of it: a Markdown fence, the sentence of a
 * chatbot, `callback(` or `const data =`. The first bracket has to follow one of these forms;
 * anything else may be a part of the data, and is left for the parser to refuse.
 */
function jsonStart(input: string, from: number): number {
  const text = input.slice(from);
  const fence = FENCE_RE.exec(text);
  if (fence) return from + fence[0].length;
  if (!/^\s*[A-Za-z_$]/.test(text)) return from;
  const bracket = text.search(/[{[]/);
  if (bracket < 0) return from;
  const lead = text.slice(0, bracket);
  const fenceAfter = /\n[ \t]*(?:`{3,}|~{3,})[^\n]*\n\s*$/.test(lead);
  const call = /^\s*(?:[\w$.]+\s*\(|(?:(?:const|let|var|export default)\s+)?[\w$.]*\s*=)\s*$/.test(
    lead,
  );
  const sentence = /\n\s*$/.test(lead) || (/\bjson\b/i.test(lead) && /:\s*$/.test(lead));
  return fenceAfter || call || sentence ? from + bracket : from;
}

/** Text that may follow the JSON: the end of a call or fence, or a sentence without brackets. */
function isTextAfterJson(rest: string, afterLead: boolean, newLine: boolean): boolean {
  if (/^\)?\s*;?\s*$/.test(rest) || /^(?:`{3,}|~{3,})/.test(rest)) return true;
  return (afterLead || newLine) && /^[A-Za-z][^{}[\]"]*$/.test(rest);
}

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
 * Fixes punctuation (commas, brackets, quotes, comments, escapes, text around the JSON) and Python
 * words. It never makes up a value: an entry whose value is missing at the end is dropped, and a
 * missing value elsewhere is refused. Logs every change with line/column, and revalidates 100% of candidate output through the strict shared RFC 8259 scanner (`scanJson`).
 */
export function repairJsonDetailed(
  source: string,
  options: JsonRepairOptions = {},
  ctx?: { progress(done: number, total: number): void },
): RepairReportResult | RepairReportError {
  const mode: RepairFormatMode = options.format ?? '2';
  // Without the white space at the end, a text that was cut off ends where its last word ends.
  let end = source.length;
  while (end > 0 && ' \t\r\n'.includes(source.charAt(end - 1))) end--;
  const input = source.slice(0, end);
  const hadBom = input.charCodeAt(0) === 0xfeff;
  let i = hadBom ? 1 : 0;
  const out: string[] = [];
  let outBytes = 0;
  const changes: RepairChange[] = [];
  let totalChanges = 0;
  let nextProgress = 0;

  type Phase = 'value' | 'key' | 'colon' | 'separator';
  // `entry` is the length of `out` before the current entry and its comma.
  const frames: { close: '}' | ']'; phase: Phase; entry: number }[] = [];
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
        `The repaired JSON would be larger than ${formatBytes(REPAIR_MAX_OUTPUT_BYTES)}.`,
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

  const leadStart = i;
  i = jsonStart(input, i);
  const hasLead = i > leadStart;
  if (hasLead) recordChange(leadStart, 'surrounding-text', 'Removed the text before the JSON.');

  /** The text ends inside an entry: takes out the part of it that is already written. */
  const dropEntry = () => {
    const frame = frames.at(-1);
    if (!frame) return;
    out.length = frame.entry;
    frame.phase = 'separator';
    recordChange(
      Math.max(0, input.length - 1),
      'cut-off',
      'Removed the last entry, because the text ends before its value.',
    );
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
          'Replaced a non-breaking space (U+00A0) with a normal one.',
        );
        i++;
        continue;
      }
      if (ch === '/' && input.charAt(i + 1) === '/') {
        const start = i;
        i += 2;
        while (i < input.length && input.charAt(i) !== '\n' && input.charAt(i) !== '\r') i++;
        recordChange(start, 'comment', 'Removed a // comment.');
        continue;
      }
      if (ch === '/' && input.charAt(i + 1) === '*') {
        const start = i;
        const endIdx = input.indexOf('*/', i + 2);
        if (endIdx < 0) {
          return fail(
            'JSON_COMMENT_NOT_ALLOWED',
            'This comment starts with /* and never ends.',
            start,
          );
        }
        i = endIdx + 2;
        recordChange(start, 'comment', 'Removed a /* */ comment.');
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
      if (isTextAfterJson(input.slice(i), hasLead, trailingNewline)) {
        recordChange(i, 'surrounding-text', 'Removed the text after the JSON.');
        break;
      }
      return fail(
        trailingNewline ? 'JSON_TRAILING_CONTENT' : 'REPAIR_UNSUPPORTED_CONSTRUCT',
        'There is more text after the end of the JSON value. Joining several values would be a guess.',
      );
    }

    if (frame && c === frame.close && frame.phase !== 'colon') {
      if (frame.phase === 'value' && frame.close === '}') {
        return fail('REPAIR_AMBIGUOUS_SYNTAX', 'A key has no value before the closing brace.');
      }
      frames.pop();
      const err = emit(c, i);
      if (err) return err;
      i++;
      continue;
    }

    // The bracket closes an outer level, so the ones in between were forgotten.
    if (
      frame?.phase === 'separator' &&
      (c === '}' || c === ']') &&
      frames.some((outer) => outer.close === c)
    ) {
      frames.pop();
      recordChange(i, 'missing-bracket', `Added the missing ${frame.close}.`);
      const err = emit(frame.close, i);
      if (err) return err;
      continue;
    }

    if (frame?.phase === 'separator') {
      if (c !== ',') {
        KEY_AHEAD_RE.lastIndex = i;
        const gap = /[\s}\]]/.test(input.charAt(i - 1)) || input.startsWith('*/', i - 2);
        const newEntry =
          frame.close === '}' ? KEY_AHEAD_RE.test(input) : /["'“‘„{[\d-]|[A-Za-z]/.test(c);
        if (gap && newEntry) {
          recordChange(i, 'missing-comma', 'Added a comma between two entries.');
          frame.entry = out.length;
          const err = emit(',', i);
          if (err) return err;
          frame.phase = frame.close === '}' ? 'key' : 'value';
          continue;
        }
        return fail(
          'REPAIR_AMBIGUOUS_SYNTAX',
          'A comma may be missing here. Where one item ends and the next begins would be a guess.',
        );
      }
      const commaOffset = i++;
      const lookErr = skipWsAndComments();
      if (lookErr) return lookErr;
      const nextChar = input.charAt(i);
      if (nextChar === frame.close) {
        recordChange(commaOffset, 'trailing-comma', `Removed the comma before '${frame.close}'.`);
        frame.phase = 'separator';
        continue;
      }
      if (!nextChar) {
        recordChange(commaOffset, 'trailing-comma', 'Removed the comma at the end.');
        break;
      }
      frame.entry = out.length;
      const err = emit(',', commaOffset);
      if (err) return err;
      frame.phase = frame.close === '}' ? 'key' : 'value';
      continue;
    }

    if (frame?.phase === 'colon') {
      if (c !== ':') {
        return fail(
          'REPAIR_AMBIGUOUS_SYNTAX',
          'A colon is missing after this key. What belongs to it would be a guess.',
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
    const closers = CLOSING_QUOTES[c];
    if (closers) {
      const quote = c;
      i++;
      const strChunks: string[] = ['"'];
      let closed = false;
      let fixedControls = false;

      while (i < input.length) {
        const ch = input.charAt(i);
        const code = input.charCodeAt(i);
        if (closers.includes(ch)) {
          i++;
          closed = true;
          break;
        }
        if (ch === '"') {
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
          // Half an escape at the very end belongs to the part that was cut off.
          if (!next || (next === 'u' && i + 6 > input.length)) {
            i = input.length;
            break;
          }
          if (next === "'") {
            if (quote !== "'") recordChange(i, 'escape', "Removed the backslash before '.");
            strChunks.push("'");
            i += 2;
            continue;
          }
          if (next === 'u') {
            if (!ESCAPE_HEX_RE.test(input.slice(i + 2, i + 6))) {
              return fail('JSON_INVALID_ESCAPE', 'Four hex digits must follow \\u.', i);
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
          recordChange(i, 'escape', `Doubled the backslash before "${next}".`);
          strChunks.push('\\\\');
          i++;
          continue;
        }
        if (code >= 0xd800 && code <= 0xdfff) {
          const low = input.charCodeAt(i + 1);
          if (code > 0xdbff || !(low >= 0xdc00 && low <= 0xdfff)) {
            return fail(
              'INPUT_INVALID_UNICODE',
              'The string contains half of a character (an unpaired surrogate).',
              i,
            );
          }
          strChunks.push(input.slice(i, i + 2));
          i += 2;
          continue;
        }
        strChunks.push(ch);
        i++;
      }

      if (!closed) {
        // Over several lines, the quote was forgotten somewhere in between and not at the end.
        if (fixedControls || !frame) {
          return fail('JSON_UNTERMINATED_STRING', `This string has no closing ${quote}.`, start);
        }
        if (expectingKey) {
          dropEntry();
          break;
        }
        recordChange(start, 'cut-off', 'Closed the last string, which ends in the middle.');
      }
      strChunks.push('"');
      if (quote === "'") {
        recordChange(
          start,
          'single-quoted-string',
          `Changed the single quotes around a ${expectingKey ? 'key' : 'string'} to double quotes.`,
        );
      } else if (quote !== '"') {
        recordChange(
          start,
          'curly-quotes',
          `Changed the curly quotes around a ${expectingKey ? 'key' : 'string'} to straight ones.`,
        );
      }
      if (fixedControls) {
        recordChange(
          start,
          'control-char-in-string',
          'Escaped a control character inside a string.',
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
        return fail('JSON_EXPECTED_KEY', 'Expected a key here.');
      }
      const key = match[0];
      i = UNQUOTED_KEY_RE.lastIndex;
      recordChange(start, 'unquoted-key', `Added quotes around the key "${key}".`);
      const err = emit(JSON.stringify(key), start);
      if (err) return err;
      continue;
    }

    if (c === '{' || c === '[') {
      if (frames.length >= REPAIR_MAX_DEPTH) {
        return fail(
          'INPUT_TOO_DEEP',
          `Nesting exceeds the ${REPAIR_MAX_DEPTH.toLocaleString('en-US')} levels that this tool can repair.`,
        );
      }
      frames.push({
        close: c === '{' ? '}' : ']',
        phase: c === '{' ? 'key' : 'value',
        entry: out.length + 1,
      });
      const err = emit(c, start);
      if (err) return err;
      i++;
      continue;
    }

    if (/[-+.0-9]/.test(c)) {
      NUMBER_RE.lastIndex = i;
      const strict =
        NUMBER_RE.test(input) && !/[0-9.EeXxBbOo]/.test(input.charAt(NUMBER_RE.lastIndex));
      LOOSE_NUMBER_RE.lastIndex = i;
      const loose = strict ? null : LOOSE_NUMBER_RE.exec(input);
      if (loose && /\d/.test(loose[0])) {
        const written = loose[0];
        const fixed = written
          .replace(/^\+/, '')
          .replace(/^(-?)\./, '$10.')
          .replace(/\.(?=$|[Ee])/, '');
        i += written.length;
        recordChange(start, 'number', `Wrote ${written} as ${fixed}.`);
        const err = emit(fixed, start);
        if (err) return err;
        continue;
      }
      NUMBER_RE.lastIndex = i;
      if (!NUMBER_RE.test(input)) {
        return fail(
          'REPAIR_UNSUPPORTED_CONSTRUCT',
          'This number is not valid JSON, for example because of a leading zero or a hex prefix. Changing it could change its value.',
        );
      }
      i = NUMBER_RE.lastIndex;
      if (/[0-9.EeXxBbOo]/.test(input.charAt(i))) {
        return fail(
          'REPAIR_UNSUPPORTED_CONSTRUCT',
          'This number is followed by characters that do not belong to it.',
        );
      }
      const err = emit(input.slice(start, i), start);
      if (err) return err;
      continue;
    }

    // Python booleans / None vs strict JSON keywords
    const matchWord = /^[A-Za-z_][A-Za-z0-9_]*/.exec(input.slice(i));
    const word = matchWord?.[0] ?? '';
    if (
      word &&
      frame &&
      i + word.length === input.length &&
      /^(?:t|tr|tru|f|fa|fal|fals|n|nu|nul)$/.test(word)
    ) {
      dropEntry();
      break;
    }
    if (word === 'true' || word === 'false' || word === 'null') {
      i += word.length;
      const err = emit(word, start);
      if (err) return err;
      continue;
    }
    if (word === 'True' || word === 'False' || word === 'None') {
      const replacement = word === 'True' ? 'true' : word === 'False' ? 'false' : 'null';
      i += word.length;
      recordChange(start, 'python-literal', `Changed ${word} (Python) to ${replacement}.`);
      const err = emit(replacement, start);
      if (err) return err;
      continue;
    }
    if (word === 'NaN' || word === 'Infinity' || word === 'undefined') {
      return fail('REPAIR_UNSUPPORTED_CONSTRUCT', `JSON has nothing that means '${word}'.`);
    }

    return fail('REPAIR_AMBIGUOUS_SYNTAX', 'Expected a value here.');
  }

  if (!complete) {
    return fail('JSON_UNEXPECTED_END', 'The text ends before the JSON is complete.');
  }
  if (frames.length > 0) {
    const last = frames.at(-1);
    // A key without its value: nobody can know what stood there.
    if (last && (last.phase === 'colon' || (last.phase === 'value' && last.close === '}')))
      dropEntry();
    const closing = frames
      .map((frame) => frame.close)
      .reverse()
      .join('');
    recordChange(
      Math.max(0, input.length - 1),
      'cut-off',
      `Added ${closing.length > 20 ? `${closing.length} closing brackets` : closing} at the end. If the text was cut off, the rest is still missing.`,
    );
    const err = emit(closing, input.length);
    if (err) return err;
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
      message: 'This is already valid JSON. Nothing was changed.',
      line: 1,
      column: 1,
      offset: 0,
    });
  } else {
    diagnostics.push({
      severity: 'warning',
      code: 'REPAIR_APPLIED',
      message: `Changed ${totalChanges.toLocaleString('en-US')} ${totalChanges === 1 ? 'thing' : 'things'} to make this valid JSON. Check the list before you use the result.`,
      line: changes[0]?.line ?? 1,
      column: changes[0]?.column ?? 1,
      offset: changes[0]?.offset ?? 0,
    });
    for (const ch of changes.slice(0, REPAIR_DISPLAY_CHANGE_LIMIT)) {
      diagnostics.push({
        severity: 'info',
        code: 'REPAIR_CHANGE',
        message: ch.description,
        line: ch.line,
        column: ch.column,
        offset: ch.offset,
      });
    }
    if (totalChanges > REPAIR_DISPLAY_CHANGE_LIMIT) {
      const capMsg =
        totalChanges > REPAIR_MAX_CHANGES
          ? `Showing first ${REPAIR_DISPLAY_CHANGE_LIMIT} of ${totalChanges.toLocaleString('en-US')} changes (positions are recorded for the first ${REPAIR_MAX_CHANGES.toLocaleString('en-US')}).`
          : `Showing first ${REPAIR_DISPLAY_CHANGE_LIMIT} of ${totalChanges.toLocaleString('en-US')} changes.`;
      diagnostics.push({
        severity: 'info',
        code: 'REPAIR_CHANGE_LIMIT',
        message: `${capMsg} Look through the result before you use it.`,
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
