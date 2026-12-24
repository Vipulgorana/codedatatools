/** Runs a JSONPath expression (RFC 9535) on a JSON document. Values keep their exact spelling. */
import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { serializeCompactJson, type JsonAstNode } from '../json-shared/ast';
import { JSON_LINES_CODE, parseDocuments } from '../json-shared/lines';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { evaluate, JsonPathError, normalizedPath, parseQuery, TooManyMatches } from './query';

export interface JsonPathOptions {
  path?: string;
  /** The matching values, where they are, or both. */
  show?: 'values' | 'paths' | 'both';
}

export const JSON_PATH_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  ...JSON_WARNING_CODES,
  JSON_LINES_CODE,
  'JSONPATH_INVALID',
  'JSONPATH_MATCHES',
  'JSONPATH_NO_MATCH',
  'JSONPATH_ANCHOR',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  'OUTPUT_TOO_LARGE',
] as const;

/** The path that the page starts with, and that examples use. */
export const DEFAULT_PATH = '$..*';
const MAX_MATCHES = 100_000;
const MAX_OUTPUT = 10 * 1024 * 1024;
const MAX_PATH_CHARS = 5_000;

function pretty(node: JsonAstNode, indent: string): string {
  if (node.kind === 'array' && node.items.length > 0) {
    const inner = `${indent}  `;
    return `[\n${node.items.map((item) => inner + pretty(item, inner)).join(',\n')}\n${indent}]`;
  }
  if (node.kind === 'object' && node.members.length > 0) {
    const inner = `${indent}  `;
    return `{\n${node.members.map((m) => `${inner}${m.rawKey}: ${pretty(m.value, inner)}`).join(',\n')}\n${indent}}`;
  }
  return serializeCompactJson(node);
}

export const engine: Engine<JsonPathOptions | undefined> = (input, options, ctx): EngineResult => {
  // An example on the page is the expression, a line break and the document.
  const example = options?.path === undefined ? /^(\$.*)\n([^]*)$/.exec(input) : null;
  const path = (options?.path ?? example?.[1] ?? DEFAULT_PATH).trim();
  const text = example?.[2] ?? input;
  const note = (
    severity: Diagnostic['severity'],
    code: (typeof JSON_PATH_CODES)[number],
    message: string,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, 0) });

  const parsed = parseDocuments(text, { maxDepth: 500, maxNodes: 1_000_000 }, ctx);
  if (!parsed.ok) return parsed;
  const diagnostics = [...parsed.diagnostics];
  const fail = (diagnostic: Diagnostic): EngineResult => ({ ok: false, diagnostics: [diagnostic] });
  try {
    if (path.length > MAX_PATH_CHARS)
      throw new JsonPathError('The expression is longer than 5,000 characters.', MAX_PATH_CHARS);
    const matches = evaluate(parseQuery(path), parsed.root, MAX_MATCHES);
    if (/\b(?:match|search)\([^)]*['"](?:\^|[^'"]*\$['"])/.test(path))
      diagnostics.push(
        note(
          'info',
          'JSONPATH_ANCHOR',
          'In JSONPath patterns, ^ and $ are ordinary characters. match() always compares the whole text, and search() any part of it.',
        ),
      );
    if (matches.length === 0)
      diagnostics.push(
        note('info', 'JSONPATH_NO_MATCH', 'Nothing in this document matches the expression.'),
      );
    else
      diagnostics.push(
        note(
          'info',
          'JSONPATH_MATCHES',
          matches.length === 1 ? '1 match.' : `${matches.length.toLocaleString('en-US')} matches.`,
        ),
      );
    const show = options?.show ?? 'values';
    const lines: string[] = [];
    let size = 0;
    for (const match of matches) {
      const where = show === 'values' ? '' : JSON.stringify(normalizedPath(match));
      const line =
        show === 'values'
          ? `  ${pretty(match.node, '  ')}`
          : show === 'paths'
            ? `  ${where}`
            : `  {\n    "path": ${where},\n    "value": ${pretty(match.node, '    ')}\n  }`;
      size += line.length;
      if (size > MAX_OUTPUT)
        return fail(
          note(
            'error',
            'OUTPUT_TOO_LARGE',
            `The result is larger than ${formatBytes(MAX_OUTPUT)}. Make the expression narrower.`,
          ),
        );
      lines.push(line);
    }
    return {
      ok: true,
      output: lines.length ? `[\n${lines.join(',\n')}\n]\n` : '[]\n',
      diagnostics,
    };
  } catch (error) {
    if (error instanceof JsonPathError)
      return fail(
        note('error', 'JSONPATH_INVALID', `JSONPath, character ${error.at + 1}: ${error.message}`),
      );
    if (error instanceof TooManyMatches)
      return fail(
        note(
          'error',
          'OUTPUT_TOO_LARGE',
          `More than ${MAX_MATCHES.toLocaleString('en-US')} matches. Make the expression narrower.`,
        ),
      );
    throw error;
  }
};
