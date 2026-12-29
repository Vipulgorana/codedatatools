import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { parseJsonAst, type JsonAstNode } from '../json-shared/ast';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { writeToml, type TomlWriteOptions } from '../toml-shared/write';

export type { TomlWriteOptions };
export const JSON_TO_TOML_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  ...JSON_WARNING_CODES,
  'TOML_NEEDS_OBJECT',
  'TOML_NULL_DROPPED',
  'TOML_INTEGER_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
] as const;

function tooLarge(node: JsonAstNode): { raw: string; offset: number } | null {
  if (node.kind === 'number') {
    if (/[.eE]/.test(node.raw)) return null;
    const value = BigInt(node.raw);
    return BigInt.asIntN(64, value) === value ? null : node;
  }
  const children =
    node.kind === 'array'
      ? node.items
      : node.kind === 'object'
        ? node.members.map((m) => m.value)
        : [];
  for (const child of children) {
    const found = tooLarge(child);
    if (found) return found;
  }
  return null;
}

export const engine: Engine<TomlWriteOptions | undefined> = (input, options, ctx): EngineResult => {
  const parsed = parseJsonAst(input, { maxDepth: 100, maxNodes: 5_000_000 }, ctx);
  if (!parsed.ok) return parsed;
  const { root } = parsed;
  const note = (
    severity: Diagnostic['severity'],
    code: (typeof JSON_TO_TOML_CODES)[number],
    message: string,
    offset: number,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, offset) });
  if (root.kind !== 'object')
    return {
      ok: false,
      diagnostics: [
        note(
          'error',
          'TOML_NEEDS_OBJECT',
          root.kind === 'array'
            ? 'A TOML file is always one table, so a list needs a name. Wrap it, as in {"items": [...]}.'
            : 'A TOML file is always one table, so the JSON has to be an object in { }.',
          root.offset,
        ),
      ],
    };
  const large = tooLarge(root);
  if (large)
    return {
      ok: false,
      diagnostics: [
        note(
          'error',
          'TOML_INTEGER_TOO_LARGE',
          `${large.raw} does not fit in the 64 bits of a TOML integer. Put it in quotes.`,
          large.offset,
        ),
      ],
    };
  const nulls: number[] = [];
  const output = writeToml(root, options ?? {}, (offset) => nulls.push(offset));
  const diagnostics = [...parsed.diagnostics];
  const [first] = nulls;
  if (first !== undefined)
    diagnostics.push(
      note(
        'warning',
        'TOML_NULL_DROPPED',
        nulls.length === 1
          ? 'TOML has no null, so this value is left out.'
          : `TOML has no null, so ${nulls.length} values are left out. This is the first.`,
        first,
      ),
    );
  return { ok: true, output, diagnostics };
};
