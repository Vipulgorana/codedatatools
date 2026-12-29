import type { Diagnostic, EngineContext } from '../../workspace/contracts';
import { hiddenProblem } from './hidden';
import { textLocation } from './location';

export type JsonAstNode =
  | { kind: 'string'; value: string; raw: string; offset: number }
  | { kind: 'number'; raw: string; offset: number }
  | { kind: 'boolean'; value: boolean; raw: string; offset: number }
  | { kind: 'null'; raw: string; offset: number }
  | { kind: 'array'; items: JsonAstNode[]; offset: number }
  | {
      kind: 'object';
      members: { key: string; rawKey: string; offset: number; value: JsonAstNode }[];
      offset: number;
    };

export interface JsonAstSuccess {
  ok: true;
  root: JsonAstNode;
  diagnostics: Diagnostic[];
  maxDepthSeen: number;
  nodeCount: number;
  hadBom: boolean;
}

export interface JsonAstFailure {
  ok: false;
  diagnostics: Diagnostic[];
}

export type JsonAstResult = JsonAstSuccess | JsonAstFailure;

export interface ParseAstOptions {
  maxDepth?: number;
  maxNodes?: number;
}

const NUMBER_RE = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[Ee][+-]?[0-9]+)?/y;
const ESCAPE_HEX_RE = /^[0-9a-fA-F]{4}$/;

interface AstFrame {
  kind: 'array' | 'object';
  phase: 'value' | 'key' | 'colon' | 'separator';
  comma: number;
  node: Extract<JsonAstNode, { kind: 'array' | 'object' }>;
  keys: Set<string> | undefined;
  pendingKey?: { key: string; rawKey: string; offset: number };
}

/**
 * Iterative, lossless RFC 8259 JSON parser producing an AST that preserves raw numeric text,
 * exact member order, and duplicate object keys.
 */
export function parseJsonAst(
  input: string,
  options: ParseAstOptions = {},
  ctx?: EngineContext,
): JsonAstResult {
  const maxDepth = options.maxDepth ?? 2_500;
  const maxNodes = options.maxNodes ?? 5_000_000;
  const frames: AstFrame[] = [];
  const hadBom = input.charCodeAt(0) === 0xfeff;
  let i = hadBom ? 1 : 0;
  let root: JsonAstNode | undefined;
  let trailingNewline = false;
  let nextProgress = 0;
  let duplicateOffset = -1;
  let maxDepthSeen = 0;
  let nodeCount = 0;

  const fail = (
    code: string,
    message: string,
    offset = i,
    fix?: Diagnostic['fix'],
  ): JsonAstFailure => {
    const hidden = fix
      ? null
      : hiddenProblem(input, offset, code === 'JSON_CONTROL_CHARACTER_IN_STRING');
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code,
          message,
          ...textLocation(input, offset),
          ...(fix && { fix }),
          ...hidden,
        },
      ],
    };
  };

  const attach = (node: JsonAstNode): JsonAstFailure | null => {
    nodeCount++;
    if (nodeCount > maxNodes) {
      return fail(
        'INPUT_TOO_COMPLEX',
        `The document has more than ${maxNodes.toLocaleString('en-US')} values, which is more than this tool can take.`,
        node.offset,
      );
    }
    const parent = frames.at(-1);
    if (!parent) {
      root = node;
      return null;
    }
    if (parent.node.kind === 'array') {
      parent.node.items.push(node);
    } else if (parent.pendingKey) {
      parent.node.members.push({ ...parent.pendingKey, value: node });
      delete parent.pendingKey;
    }
    return null;
  };

  while (i < input.length) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }
    const c = input.charAt(i);
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') {
      do {
        if (root !== undefined && (input.charAt(i) === '\r' || input.charAt(i) === '\n')) {
          trailingNewline = true;
        }
        i++;
      } while (i < input.length && ' \t\r\n'.includes(input.charAt(i)));
      continue;
    }

    const frame = frames.at(-1);
    if (!frame && root !== undefined) {
      return fail(
        'JSON_TRAILING_CONTENT',
        trailingNewline && (c === '{' || c === '[')
          ? 'Expected one JSON value. This looks like several values, one after the other.'
          : 'Expected one JSON value. More follows after the first one.',
      );
    }
    if (c === '/' && (input[i + 1] === '/' || input[i + 1] === '*')) {
      return fail('JSON_COMMENT_NOT_ALLOWED', 'Remove the comment. JSON does not allow comments.');
    }

    if (
      frame &&
      ((frame.kind === 'object' && c === '}') || (frame.kind === 'array' && c === ']')) &&
      frame.phase !== 'colon'
    ) {
      if (frame.comma >= 0 && frame.phase !== 'separator') {
        return fail('JSON_TRAILING_COMMA', 'Remove the trailing comma.', frame.comma, {
          label: 'Remove trailing comma',
          edits: [{ from: frame.comma, to: frame.comma + 1, insert: '' }],
        });
      }
      if (frame.phase === 'value' && frame.kind === 'object') {
        return fail('JSON_UNEXPECTED_CHARACTER', 'Expected a value before the closing brace.');
      }
      frames.pop();
      i++;
      continue;
    }

    if (frame?.phase === 'separator') {
      if (c !== ',') {
        return fail('JSON_MISSING_COMMA', 'Expected a comma or a closing bracket.');
      }
      frame.comma = i++;
      frame.phase = frame.kind === 'object' ? 'key' : 'value';
      continue;
    }

    if (frame?.phase === 'colon') {
      if (c !== ':') {
        return fail('JSON_MISSING_COLON', 'Expected a colon after the key.');
      }
      frame.phase = 'value';
      frame.comma = -1;
      i++;
      continue;
    }

    const expectingKey = frame?.phase === 'key';
    if (expectingKey && c !== '"') {
      return fail('JSON_EXPECTED_KEY', 'Expected a key in double quotes.');
    }

    const start = i;
    if (c === '"') {
      i++;
      let closed = false;
      while (i < input.length) {
        const ch = input.charCodeAt(i++);
        if (ch === 34) {
          closed = true;
          break;
        }
        if (ch < 32) {
          return fail(
            'JSON_CONTROL_CHARACTER_IN_STRING',
            'A string cannot contain a real line break, tab or other control character. Write \\n or \\t instead.',
            i - 1,
          );
        }
        if (ch === 92) {
          const esc = input.charAt(i++);
          if (esc === 'u') {
            if (!ESCAPE_HEX_RE.test(input.slice(i, i + 4))) {
              return fail('JSON_INVALID_ESCAPE', 'Four hex digits must follow \\u.', i - 2);
            }
            i += 4;
          } else if (!esc || !'"\\/bfnrt'.includes(esc)) {
            return fail(
              'JSON_INVALID_ESCAPE',
              'JSON does not know this escape. After a backslash it allows " \\ / b f n r t and u.',
              i - 2,
            );
          }
        } else if (ch >= 0xd800 && ch <= 0xdfff) {
          const low = input.charCodeAt(i);
          if (ch > 0xdbff || !(low >= 0xdc00 && low <= 0xdfff)) {
            return fail(
              'INPUT_INVALID_UNICODE',
              'The string contains half of a character (an unpaired surrogate).',
              i - 1,
            );
          }
          i++;
        }
      }
      if (!closed) {
        return fail('JSON_UNTERMINATED_STRING', 'This string has no closing quote.');
      }
      const raw = input.slice(start, i);
      const decoded: string = JSON.parse(raw);
      if (expectingKey && frame) {
        frame.phase = 'colon';
        frame.keys ??= new Set();
        if (frame.keys.has(decoded)) {
          if (duplicateOffset < 0) duplicateOffset = start;
        } else {
          frame.keys.add(decoded);
        }
        frame.pendingKey = { key: decoded, rawKey: raw, offset: start };
      } else {
        if (frame) frame.phase = 'separator';
        const err = attach({ kind: 'string', value: decoded, raw, offset: start });
        if (err) return err;
      }
    } else if (c === '{' || c === '[') {
      if (frames.length >= maxDepth) {
        return fail(
          'INPUT_TOO_DEEP',
          `The document is nested more than ${maxDepth.toLocaleString('en-US')} levels deep.`,
        );
      }
      if (frame) frame.phase = 'separator';
      const container: JsonAstNode =
        c === '{'
          ? { kind: 'object', members: [], offset: start }
          : { kind: 'array', items: [], offset: start };
      const err = attach(container);
      if (err) return err;
      frames.push({
        kind: container.kind,
        phase: container.kind === 'object' ? 'key' : 'value',
        comma: -1,
        node: container,
        keys: undefined,
      });
      if (frames.length > maxDepthSeen) maxDepthSeen = frames.length;
      i++;
    } else if (c === '-' || /[0-9]/.test(c)) {
      NUMBER_RE.lastIndex = i;
      if (!NUMBER_RE.test(input)) return fail('JSON_INVALID_NUMBER', 'Expected a number.');
      i = NUMBER_RE.lastIndex;
      if (/[0-9.EeXxBbOo]/.test(input.charAt(i))) {
        return fail(
          'JSON_INVALID_NUMBER',
          'This number is followed by a character that does not belong to it.',
        );
      }
      if (frame) frame.phase = 'separator';
      const err = attach({ kind: 'number', raw: input.slice(start, i), offset: start });
      if (err) return err;
    } else if (c === '+' || c === '.') {
      return fail(
        'JSON_INVALID_NUMBER',
        c === '+'
          ? 'A JSON number cannot start with a plus sign.'
          : 'A JSON number needs a digit before the point, as in 0.5.',
      );
    } else if (input.startsWith('NaN', i) || input.startsWith('Infinity', i)) {
      return fail('JSON_INVALID_NUMBER', 'JSON does not allow NaN or Infinity.');
    } else {
      const literal = c === 't' ? 'true' : c === 'f' ? 'false' : c === 'n' ? 'null' : '';
      if (!literal || !input.startsWith(literal, i)) {
        return fail('JSON_UNEXPECTED_CHARACTER', 'Expected a value.');
      }
      i += literal.length;
      if (frame) frame.phase = 'separator';
      const err = attach(
        literal === 'null'
          ? { kind: 'null', raw: literal, offset: start }
          : { kind: 'boolean', value: literal === 'true', raw: literal, offset: start },
      );
      if (err) return err;
    }
  }

  if (frames.length > 0 || root === undefined) {
    return fail('JSON_UNEXPECTED_END', 'The text ends before the JSON is complete.');
  }

  const diagnostics: Diagnostic[] =
    duplicateOffset < 0
      ? []
      : [
          {
            severity: 'warning',
            code: 'JSON_DUPLICATE_KEY',
            message: 'This key is used twice in the same object. Both are kept.',
            ...textLocation(input, duplicateOffset),
          },
        ];

  return { ok: true, root, diagnostics, maxDepthSeen, nodeCount, hadBom };
}

/** Re-emits a lossless AST node as compact RFC 8259 JSON without losing precision or key order. */
export function serializeCompactJson(node: JsonAstNode): string {
  switch (node.kind) {
    case 'string':
    case 'number':
    case 'boolean':
    case 'null':
      return node.raw;
    case 'array':
      return '[' + node.items.map(serializeCompactJson).join(',') + ']';
    case 'object':
      return (
        '{' +
        node.members.map((m) => `${m.rawKey}:${serializeCompactJson(m.value)}`).join(',') +
        '}'
      );
  }
}
