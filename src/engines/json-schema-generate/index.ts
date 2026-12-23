/**
 * Describes a sample of JSON as a JSON Schema. All samples of one place are merged into one
 * description first, so that the result does not depend on their order. The sample itself always
 * passes the schema; a property test checks that with the JSON Schema Validator.
 */
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import { formatChecks } from '../json-schema-validate/formats';
import { parseJsonAst, type JsonAstNode } from '../json-shared/ast';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';

export interface JsonSchemaGenerateOptions {
  draft?: '2020-12' | 'draft-07';
  /** Names that every object of a place has are required. On by default. */
  required?: boolean;
  /** Adds `format` where every text of a place has it. On by default. */
  formats?: boolean;
  /** Adds `additionalProperties: false`. */
  closed?: boolean;
  /** The items of a list at the top are samples of one document. */
  samples?: boolean;
}

/** Each level of the sample gives two levels of schema, and the validator reads 200. */
export const GENERATE_MAX_DEPTH = 90;
export const GENERATE_MAX_NODES = 500_000;
export const GENERATE_MAX_OUTPUT_BYTES = 10 * 1024 * 1024;

export const JSON_SCHEMA_GENERATE_CODES = [
  'SCHEMA_GEN_EMPTY_LIST',
  'SCHEMA_GEN_ONLY_NULL',
  'SCHEMA_GEN_MIXED_TYPES',
  'SCHEMA_GEN_NO_SAMPLES',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  'OUTPUT_TOO_LARGE',
  ...JSON_SYNTAX_ERROR_CODES,
  ...JSON_WARNING_CODES,
] as const;

const DRAFTS = {
  '2020-12': 'https://json-schema.org/draft/2020-12/schema',
  'draft-07': 'http://json-schema.org/draft-07/schema#',
};

/** Formats that say something about a value and that ordinary text does not have by chance. */
const DETECTED = ['date-time', 'date', 'email', 'uuid', 'ipv4', 'uri'] as const;
/** Order in which types are written. */
const TYPES = ['object', 'array', 'string', 'integer', 'number', 'boolean', 'null'] as const;
type TypeName = (typeof TYPES)[number];

/** Everything seen at one place of the sample. */
interface Place {
  types: Set<TypeName>;
  /** Start of the first value here. */
  offset: number;
  objects: number;
  properties: Map<string, { place: Place; seen: number }>;
  items: Place | null;
  /** Formats that all texts so far have; null before the first text. */
  formats: string[] | null;
}

const newPlace = (offset: number): Place => ({
  types: new Set(),
  offset,
  objects: 0,
  properties: new Map(),
  items: null,
  formats: null,
});

const hasFormat = (format: (typeof DETECTED)[number], text: string): boolean => {
  if (format === 'uri' && !/^[a-z][a-z\d+.-]*:\/\//i.test(text)) return false;
  return formatChecks.get(format)?.(text) === true;
};

/** Recursion is safe: the parser stops at GENERATE_MAX_DEPTH. */
function look(node: JsonAstNode, place: Place): void {
  switch (node.kind) {
    case 'object': {
      place.types.add('object');
      place.objects++;
      // The last value of a repeated name counts, as in JSON.parse.
      const members = new Map(node.members.map((m) => [m.key, m.value]));
      for (const [key, value] of members) {
        let property = place.properties.get(key);
        if (!property) {
          property = { place: newPlace(value.offset), seen: 0 };
          place.properties.set(key, property);
        }
        property.seen++;
        look(value, property.place);
      }
      return;
    }
    case 'array':
      place.types.add('array');
      for (const item of node.items) look(item, (place.items ??= newPlace(item.offset)));
      return;
    case 'string':
      place.types.add('string');
      place.formats = (place.formats ?? [...DETECTED]).filter((f) =>
        hasFormat(f as (typeof DETECTED)[number], node.value),
      );
      return;
    case 'number':
      place.types.add(/[.eE]/.test(node.raw) ? 'number' : 'integer');
      return;
    default:
      place.types.add(node.kind);
  }
}

type Json = string | boolean | Json[] | Map<string, Json>;

/** Maps instead of objects, so that a property named __proto__ or 1 keeps its place. */
function write(value: Json, indent: string): string {
  if (!(value instanceof Map) && !Array.isArray(value)) return JSON.stringify(value);
  const inner = `${indent}  `;
  if (Array.isArray(value)) {
    // Types and required names are short lists of text.
    const line = `[${value.map((v) => write(v, inner)).join(', ')}]`;
    if (line.length + indent.length <= 80) return line;
    return `[\n${value.map((v) => inner + write(v, inner)).join(',\n')}\n${indent}]`;
  }
  if (value.size === 0) return '{}';
  const lines = [...value].map(([key, v]) => `${inner}${JSON.stringify(key)}: ${write(v, inner)}`);
  return `{\n${lines.join(',\n')}\n${indent}}`;
}

export const engine: Engine<JsonSchemaGenerateOptions | undefined> = (input, options, ctx) => {
  const { draft = '2020-12', required = true, formats = true, closed = false } = options ?? {};
  const samples = options?.samples ?? false;
  const parsed = parseJsonAst(
    input,
    { maxDepth: GENERATE_MAX_DEPTH, maxNodes: GENERATE_MAX_NODES },
    ctx,
  );
  if (!parsed.ok) return parsed;

  const list = samples && parsed.root.kind === 'array' ? parsed.root.items : null;
  if (samples && !list?.length)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'SCHEMA_GEN_NO_SAMPLES',
          message:
            'The option for several samples needs a list with at least one document, such as [{…}, {…}].',
          ...textLocation(input, parsed.root.offset),
        },
      ],
    };
  const root = newPlace(parsed.root.offset);
  for (const node of list ?? [parsed.root]) look(node, root);

  /** First place and number of places for each thing that one sample cannot tell. */
  const doubts = new Map<string, { offset: number; count: number }>();
  const doubt = (code: string, offset: number) => {
    const known = doubts.get(code);
    if (!known) doubts.set(code, { offset, count: 1 });
    else {
      known.count++;
      known.offset = Math.min(known.offset, offset);
    }
  };

  const describe = (place: Place, into = new Map<string, Json>()): Map<string, Json> => {
    // Every integer is a number, so naming both says nothing more.
    const types = TYPES.filter(
      (t) => place.types.has(t) && !(t === 'integer' && place.types.has('number')),
    );
    into.set('type', types.length === 1 ? (types[0] ?? '') : types);
    if (types.length === 1 && types[0] === 'null') doubt('SCHEMA_GEN_ONLY_NULL', place.offset);
    if (types.filter((t) => t !== 'null').length > 1) doubt('SCHEMA_GEN_MIXED_TYPES', place.offset);

    if (place.types.has('object')) {
      into.set(
        'properties',
        new Map([...place.properties].map(([key, p]) => [key, describe(p.place)])),
      );
      const always = [...place.properties].filter(([, p]) => p.seen === place.objects);
      if (required && always.length)
        into.set(
          'required',
          always.map(([key]) => key),
        );
      if (closed) into.set('additionalProperties', false);
    }
    if (place.types.has('array')) {
      if (place.items) into.set('items', describe(place.items));
      else doubt('SCHEMA_GEN_EMPTY_LIST', place.offset);
    }
    const format = formats && place.formats?.[0];
    if (format) into.set('format', format);
    return into;
  };
  const output = `${write(describe(root, new Map([['$schema', DRAFTS[draft] ?? DRAFTS['2020-12']]])), '')}\n`;

  if (utf8ByteLength(output) > GENERATE_MAX_OUTPUT_BYTES)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'OUTPUT_TOO_LARGE',
          message: `The schema is larger than the ${formatBytes(GENERATE_MAX_OUTPUT_BYTES)} limit.`,
          ...textLocation(input, 0),
        },
      ],
    };

  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  const report = (code: string, message: (count: number) => string) => {
    const found = doubts.get(code);
    if (found)
      diagnostics.push({
        severity: 'warning',
        code,
        message: message(found.count),
        ...textLocation(input, found.offset),
      });
  };
  const places = (n: number) => (n === 1 ? 'In 1 place' : `In ${n.toLocaleString('en-US')} places`);
  report(
    'SCHEMA_GEN_ONLY_NULL',
    (n) =>
      `${places(n)}, the sample has only null, so the schema allows nothing else. Add the real type.`,
  );
  report(
    'SCHEMA_GEN_EMPTY_LIST',
    (n) => `${places(n)}, a list is empty, so the schema accepts any items there.`,
  );
  report(
    'SCHEMA_GEN_MIXED_TYPES',
    (n) => `${places(n)}, the sample has values of different types. The schema allows all of them.`,
  );
  return { ok: true, output, diagnostics };
};
