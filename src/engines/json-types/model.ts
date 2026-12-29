/** Finds the types in a JSON sample, for the tools that turn JSON into classes. */
import type { Diagnostic, EngineContext, EngineResult } from '../../workspace/contracts';
import type { JsonAstNode } from '../json-shared/ast';
import { JSON_LINES_CODE, parseDocuments } from '../json-shared/lines';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';

export const JSON_TYPES_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  ...JSON_WARNING_CODES,
  JSON_LINES_CODE,
  'TYPES_NO_OBJECT',
  'TYPES_MIXED',
  'TYPES_ONLY_NULL',
  'INPUT_TOO_COMPLEX',
] as const;

/** `big` is a whole number beyond 64 bits, and `any` a mix of types or nothing but null. */
export type ScalarKind = 'string' | 'date' | 'int' | 'long' | 'big' | 'double' | 'boolean' | 'any';
export type FieldType = { nullable: boolean } & (
  | { kind: ScalarKind }
  | { kind: 'list' | 'map'; item: FieldType }
  | { kind: 'object'; shape: Shape }
);
export interface Field {
  /** The name in the JSON. */
  key: string;
  type: FieldType;
  /** Missing in at least one of the objects. */
  optional: boolean;
}
export interface Shape {
  /** Unique, in PascalCase. */
  name: string;
  fields: Field[];
}
export interface Model {
  root: FieldType;
  /** Outer objects come before the ones inside them. */
  shapes: Shape[];
}

export interface TypesOptions {
  rootName?: string;
  /** Reads texts such as 2025-11-03T14:30:00Z as a date and time. */
  dates?: boolean;
}

const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;
/** Names that are data, such as IDs and days. An object with only these is a map, not a class. */
const DATA_KEY =
  /^(?:\d+|\d{4}-\d{2}-\d{2}|[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12})$/i;

/** The words of a name: "orderID_2" gives order, ID, 2. Letters lose their accents. */
export function words(name: string): string[] {
  return (
    name
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .match(/[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+/g) ?? []
  );
}
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
export const pascalCase = (name: string) => words(name).map(capital).join('');
export function camelCase(name: string): string {
  const pascal = pascalCase(name);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}
export const snakeCase = (name: string) => words(name).join('_').toLowerCase();

/** A name that is an identifier, is no reserved word and is not in `used`, which it joins. */
export function identifier(
  name: string,
  used: Set<string>,
  {
    fallback,
    reserved,
    suffix,
  }: { fallback: string; reserved: ReadonlySet<string>; suffix: string },
): string {
  let base = name || fallback;
  if (/^\d/.test(base)) base = fallback + base;
  if (reserved.has(base)) base += suffix;
  let result = base;
  for (let n = 2; used.has(result); n++) result = base + n;
  used.add(result);
  return result;
}

function singular(name: string): string {
  if (/[^aeiou]ies$/i.test(name)) return name.slice(0, -3) + 'y';
  if (/(?:ss|sh|ch|x)es$/i.test(name)) return name.slice(0, -2);
  if (/(?:ss|us|is|series|news)$/i.test(name) || !/s$/i.test(name)) return name;
  return name.slice(0, -1);
}

/** Built-in types of the languages, so that no class hides them. */
const TYPE_NAMES = new Set(
  (
    'Any Array BigInteger Boolean Byte Char Character Class Console DateTime DateTimeOffset Decimal Dictionary Double Dynamic ' +
    'Enum Error Exception Field Float Function Future Int Integer Iterable JsonElement JsonProperty JsonPropertyName Json Kind List Long ' +
    'Map None Null Num Number Object Optional Override Pair Record Self Serializable SerialName Set Short Stream ' +
    'String Symbol System Task Thread Time Tuple Type Union Unit Void'
  ).split(' '),
);

function numberKind(raw: string): 'int' | 'long' | 'big' | 'double' {
  if (/[.eE]/.test(raw)) return 'double';
  const value = BigInt(raw);
  if (BigInt.asIntN(32, value) === value) return 'int';
  return BigInt.asIntN(64, value) === value ? 'long' : 'big';
}

export type ModelResult =
  { ok: true; model: Model; diagnostics: Diagnostic[] } | { ok: false; result: EngineResult };

export function readModel(input: string, options: TypesOptions, ctx: EngineContext): ModelResult {
  const parsed = parseDocuments(input, { maxDepth: 500, maxNodes: 5_000_000 }, ctx);
  if (!parsed.ok) return { ok: false, result: parsed };
  const shapes: Shape[] = [];
  const names = new Set<string>();
  const mixed: { path: string; offset: number }[] = [];
  const onlyNull: { path: string; offset: number }[] = [];

  /** The one type that fits every node. */
  const infer = (nodes: readonly JsonAstNode[], hint: string, path: string): FieldType => {
    const values = nodes.filter((n) => n.kind !== 'null');
    const nullable = values.length < nodes.length;
    const first = values[0];
    if (!first) {
      if (nodes[0]) onlyNull.push({ path, offset: nodes[0].offset });
      return { kind: 'any', nullable: true };
    }
    const kinds = new Set(values.map((n) => n.kind));
    if (kinds.size > 1) {
      mixed.push({ path, offset: first.offset });
      return { kind: 'any', nullable };
    }
    if (first.kind === 'object') {
      const members = new Map<string, JsonAstNode[]>();
      for (const node of values) {
        if (node.kind !== 'object') continue;
        // The last one counts when a name repeats, as in most parsers.
        for (const [key, value] of new Map(node.members.map((m) => [m.key, m.value]))) {
          const list = members.get(key);
          if (list) list.push(value);
          else members.set(key, [value]);
        }
      }
      const keys = [...members.keys()];
      // An empty object says nothing about its members.
      if (keys.length === 0)
        return { kind: 'map', nullable, item: { kind: 'any', nullable: true } };
      if (keys.every((key) => DATA_KEY.test(key)))
        return {
          kind: 'map',
          nullable,
          item: infer([...members.values()].flat(), singular(hint), `${path}.*`),
        };
      const shape: Shape = {
        name: identifier(pascalCase(hint), names, {
          fallback: 'Type',
          reserved: TYPE_NAMES,
          suffix: 'Data',
        }),
        fields: [],
      };
      shapes.push(shape);
      shape.fields = [...members].map(([key, list]) => ({
        key,
        type: infer(list, key, `${path}.${key}`),
        optional: list.length < values.length,
      }));
      return { kind: 'object', nullable, shape };
    }
    if (first.kind === 'array')
      return {
        kind: 'list',
        nullable,
        item: infer(
          values.flatMap((n) => (n.kind === 'array' ? n.items : [])),
          singular(hint),
          `${path}[]`,
        ),
      };
    if (first.kind === 'number') {
      const found = new Set(values.map((n) => (n.kind === 'number' ? numberKind(n.raw) : 'int')));
      const kind = (['double', 'big', 'long', 'int'] as const).find((k) => found.has(k)) ?? 'int';
      return { kind, nullable };
    }
    if (first.kind === 'boolean') return { kind: 'boolean', nullable };
    const isDate =
      options.dates !== false &&
      values.every(
        (n) => n.kind === 'string' && DATE_TIME.test(n.value) && !Number.isNaN(Date.parse(n.value)),
      );
    return { kind: isDate ? 'date' : 'string', nullable };
  };

  const rootName = options.rootName?.trim() || 'Root';
  const root = infer([parsed.root], rootName, '$');
  const at = (
    severity: Diagnostic['severity'],
    code: (typeof JSON_TYPES_CODES)[number],
    message: string,
    offset: number,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, offset) });
  if (shapes.length === 0)
    return {
      ok: false,
      result: {
        ok: false,
        diagnostics: [
          at(
            'error',
            'TYPES_NO_OBJECT',
            'There is no object in this JSON, so there is nothing to make a class from.',
            0,
          ),
        ],
      },
    };
  const list = (found: readonly { path: string }[]) =>
    found
      .slice(0, 5)
      .map((f) => f.path)
      .join(', ') + (found.length > 5 ? ` and ${found.length - 5} more` : '');
  const diagnostics = [...parsed.diagnostics];
  if (mixed[0])
    diagnostics.push(
      at(
        'warning',
        'TYPES_MIXED',
        `Values of different types: ${list(mixed)}. The class accepts anything there.`,
        mixed[0].offset,
      ),
    );
  if (onlyNull[0])
    diagnostics.push(
      at(
        'info',
        'TYPES_ONLY_NULL',
        `Always null in this sample: ${list(onlyNull)}. Add a sample with a value, or set the type yourself.`,
        onlyNull[0].offset,
      ),
    );
  return { ok: true, model: { root, shapes }, diagnostics };
}

/** Shapes with the inner ones first, for languages that need a type before its use. */
export const innerFirst = (model: Model): Shape[] => [...model.shapes].reverse();

/** Runs a generator and joins its blocks. */
export function generate(
  input: string,
  options: TypesOptions,
  ctx: EngineContext,
  write: (model: Model) => string,
): EngineResult {
  const read = readModel(input, options, ctx);
  if (!read.ok) return read.result;
  return { ok: true, output: write(read.model), diagnostics: read.diagnostics };
}
