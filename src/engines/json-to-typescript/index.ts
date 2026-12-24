import type { Diagnostic, Engine } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { type JsonAstNode } from '../json-shared/ast';
import { JSON_LINES_CODE, parseDocuments } from '../json-shared/lines';
import { textLocation } from '../json-shared/location';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { utf8ByteLength } from '../../workspace/utf8';

export type TsDeclarationKind = 'interface' | 'type';

export interface JsonToTypeScriptOptions {
  rootName?: string;
  declarationKind?: TsDeclarationKind;
  useReadonly?: boolean;
  /** Writes repeated words, such as a status, as a union of the words found. */
  literalUnions?: boolean;
}

/** A string becomes a union when it has few values that repeat: at least this many samples… */
export const TS_UNION_MIN_SAMPLES = 4;
/** …of at most this many different words. */
export const TS_UNION_MAX_WORDS = 10;

export const TS_MAX_DEPTH = 500;
export const TS_MAX_NODES = 200_000;
export const TS_MAX_OUTPUT_BYTES = 10 * 1024 * 1024;

export const JSON_TO_TYPESCRIPT_ERROR_CODES = [
  ...JSON_SYNTAX_ERROR_CODES,
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  'OUTPUT_TOO_LARGE',
] as const;

export const JSON_TO_TYPESCRIPT_WARNING_CODES = [
  ...JSON_WARNING_CODES,
  JSON_LINES_CODE,
  'TS_PRECISION_LOSS_WARNING',
] as const;

const RESERVED_IDENTIFIERS = new Set([
  'any',
  'as',
  'async',
  'await',
  'bigint',
  'boolean',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'implements',
  'import',
  'in',
  'instanceof',
  'interface',
  'is',
  'keyof',
  'let',
  'namespace',
  'never',
  'new',
  'null',
  'number',
  'object',
  'package',
  'private',
  'protected',
  'public',
  'readonly',
  'return',
  'static',
  'string',
  'super',
  'switch',
  'symbol',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'unknown',
  'var',
  'void',
  'while',
  'with',
  'yield',
  'Array',
  'Record',
  'Partial',
  'Readonly',
  'Required',
  'Pick',
  'Omit',
  'Exclude',
  'Extract',
  'NonNullable',
  'ReturnType',
  'Parameters',
  'String',
  'Number',
  'Boolean',
  'Object',
  'Function',
  'Symbol',
  'BigInt',
  'Promise',
  'Error',
  'Date',
  'Map',
  'Set',
]);

const VALID_PROP_IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

type InferredType =
  | { kind: 'primitive'; name: 'number' | 'boolean' | 'null' | 'unknown' }
  /** `words` counts each value, or is absent when unions are off or there are too many words. */
  | { kind: 'primitive'; name: 'string'; words?: Map<string, number> | undefined }
  | { kind: 'array'; elem: InferredType }
  | { kind: 'named'; name: string }
  | { kind: 'union'; members: InferredType[] };

interface ObjectShape {
  name: string;
  fields: Map<string, { type: InferredType; optional: boolean }>;
  fieldOrder: string[];
}

function toPascalCase(raw: string): string {
  const parts = raw
    .replace(/[^A-Za-z0-9_$]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let base = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
  if (!base) base = 'JsonValue';
  if (/^[0-9]/.test(base)) base = 'Type' + base;
  if (RESERVED_IDENTIFIERS.has(base)) base = `${base}Type`;
  return base;
}

function singularizeName(pascal: string): string {
  if (pascal.length > 3 && pascal.endsWith('ies')) return pascal.slice(0, -3) + 'y';
  if (pascal.length > 2 && pascal.endsWith('s') && !pascal.endsWith('ss')) {
    return pascal.slice(0, -1);
  }
  return pascal + 'Item';
}

function isUnsafeJsonInteger(raw: string): boolean {
  if (/[.eE]/.test(raw)) return false;
  // Fast path: 15 digits (16 with '-') is strictly inside ±(2^53 - 1) = ±9007199254740991.
  const limit = raw.charCodeAt(0) === 45 ? 16 : 15;
  if (raw.length <= limit) return false;
  try {
    const val = BigInt(raw);
    return val > BigInt(Number.MAX_SAFE_INTEGER) || val < BigInt(Number.MIN_SAFE_INTEGER);
  } catch {
    return false;
  }
}

/** Adds the words that `b` counted to `a`. Both have the same structure. */
function addWords(a: InferredType, b: InferredType): void {
  if (a === b) return;
  if (a.kind === 'array' && b.kind === 'array') return addWords(a.elem, b.elem);
  if (a.kind === 'union' && b.kind === 'union')
    return a.members.forEach((m, i) => {
      const other = b.members[i];
      if (other) addWords(m, other);
    });
  if (a.kind !== 'primitive' || a.name !== 'string') return;
  if (b.kind !== 'primitive' || b.name !== 'string') return;
  if (!a.words || !b.words) {
    a.words = undefined;
    return;
  }
  for (const [word, count] of b.words) a.words.set(word, (a.words.get(word) ?? 0) + count);
  if (a.words.size > TS_UNION_MAX_WORDS) a.words = undefined;
}

/** The words of a string with few, repeated values; otherwise nothing. */
function unionWords(t: InferredType): string[] {
  if (t.kind !== 'primitive' || t.name !== 'string' || !t.words) return [];
  let samples = 0;
  for (const count of t.words.values()) samples += count;
  const enough = samples >= TS_UNION_MIN_SAMPLES && samples >= 2 * t.words.size;
  return enough && t.words.size > 1 ? [...t.words.keys()] : [];
}

function mergeTypes(
  a: InferredType,
  b: InferredType,
  shapes: Map<string, ObjectShape>,
): InferredType {
  const keyOf = (t: InferredType): string => {
    if (t.kind === 'primitive' || t.kind === 'named') return `${t.kind}:${t.name}`;
    if (t.kind === 'array') return `arr:${keyOf(t.elem)}`;
    return `union:${t.members.map(keyOf).join('|')}`;
  };
  if (keyOf(a) === keyOf(b)) {
    addWords(a, b);
    return a;
  }

  const list: InferredType[] = [];
  const seen = new Map<string, InferredType>();
  const add = (t: InferredType) => {
    if (t.kind === 'union') {
      for (const m of t.members) add(m);
      return;
    }
    const k = keyOf(t);
    const same = seen.get(k);
    if (same) addWords(same, t);
    else {
      seen.set(k, t);
      list.push(t);
    }
  };
  add(a);
  add(b);

  // Merge object shapes if both are named objects from homogeneous/heterogeneous arrays
  const namedIdx = list.filter((m): m is { kind: 'named'; name: string } => m.kind === 'named');
  if (namedIdx.length > 1) {
    const firstNamed = namedIdx[0];
    const primary = firstNamed ? shapes.get(firstNamed.name) : undefined;
    if (primary) {
      for (let i = 1; i < namedIdx.length; i++) {
        const extraNamed = namedIdx[i];
        const extra = extraNamed ? shapes.get(extraNamed.name) : undefined;
        if (!extraNamed || !extra) continue;
        for (const key of primary.fieldOrder) {
          if (!extra.fields.has(key)) {
            const cur = primary.fields.get(key);
            if (cur) cur.optional = true;
          }
        }
        for (const key of extra.fieldOrder) {
          const ef = extra.fields.get(key);
          if (!ef) continue;
          const pf = primary.fields.get(key);
          if (!pf) {
            primary.fieldOrder.push(key);
            primary.fields.set(key, { type: ef.type, optional: true });
          } else {
            pf.type = mergeTypes(pf.type, ef.type, shapes);
            pf.optional = pf.optional || ef.optional;
          }
        }
        shapes.delete(extraNamed.name);
      }
      const primaryKey = `named:${primary.name}`;
      const others = list.filter((m) => m.kind !== 'named' || `named:${m.name}` === primaryKey);
      if (others.length === 1 && others[0]) return others[0];
      return { kind: 'union', members: others };
    }
  }

  return list.length === 1 && list[0] ? list[0] : { kind: 'union', members: list };
}

function renderTypeExpr(t: InferredType, useReadonly: boolean): string {
  switch (t.kind) {
    case 'primitive':
    case 'named': {
      const words = unionWords(t);
      return words.length > 0 ? words.map((w) => JSON.stringify(w)).join(' | ') : t.name;
    }
    case 'array': {
      const inner = renderTypeExpr(t.elem, useReadonly);
      const needsParens = t.elem.kind === 'union' || unionWords(t.elem).length > 0;
      const arr = needsParens ? `(${inner})[]` : `${inner}[]`;
      return useReadonly ? `readonly ${arr}` : arr;
    }
    case 'union':
      return t.members.map((m) => renderTypeExpr(m, useReadonly)).join(' | ');
  }
}

/**
 * Generates deterministic TypeScript interface or type alias definitions from sample JSON using
 * a lossless AST. Never executes or evaluates input text, handles reserved words, non-identifier
 * property keys, optional array fields, mixed unions, name collisions, and big-int caveats.
 */
export const engine: Engine<JsonToTypeScriptOptions | undefined> = (input, options, ctx) => {
  const opts = options ?? {};
  const declKind: TsDeclarationKind = opts.declarationKind === 'type' ? 'type' : 'interface';
  const useReadonly = opts.useReadonly === true;
  const literalUnions = opts.literalUnions === true;
  const rootHint = toPascalCase(opts.rootName?.trim() || 'Root');

  const parsed = parseDocuments(input, { maxDepth: TS_MAX_DEPTH, maxNodes: TS_MAX_NODES }, ctx);
  if (!parsed.ok) return parsed;

  const shapes = new Map<string, ObjectShape>();
  const shapeOrder: string[] = [];
  const usedNames = new Set<string>();
  const nameCounters = new Map<string, number>();
  let bigNumberOffset = -1;

  const allocShapeName = (hint: string): string => {
    const base = toPascalCase(hint);
    if (!usedNames.has(base)) {
      usedNames.add(base);
      nameCounters.set(base, 2);
      return base;
    }
    let n = nameCounters.get(base) ?? 2;
    let candidate = `${base}${n}`;
    while (usedNames.has(candidate)) {
      n++;
      candidate = `${base}${n}`;
    }
    nameCounters.set(base, n + 1);
    usedNames.add(candidate);
    return candidate;
  };

  const infer = (node: JsonAstNode, nameHint: string): InferredType => {
    switch (node.kind) {
      case 'string':
        return {
          kind: 'primitive',
          name: 'string',
          ...(literalUnions && { words: new Map([[node.value, 1]]) }),
        };
      case 'boolean':
        return { kind: 'primitive', name: 'boolean' };
      case 'null':
        return { kind: 'primitive', name: 'null' };
      case 'number':
        if (bigNumberOffset < 0 && isUnsafeJsonInteger(node.raw)) bigNumberOffset = node.offset;
        return { kind: 'primitive', name: 'number' };
      case 'array': {
        const firstItem = node.items[0];
        if (!firstItem) {
          return { kind: 'array', elem: { kind: 'primitive', name: 'unknown' } };
        }
        const itemHint = singularizeName(nameHint);
        let acc = infer(firstItem, itemHint);
        for (let i = 1; i < node.items.length; i++) {
          const item = node.items[i];
          if (!item) continue;
          const next = infer(item, itemHint);
          acc = mergeTypes(acc, next, shapes);
        }
        return { kind: 'array', elem: acc };
      }
      case 'object': {
        const shapeName = allocShapeName(nameHint);
        const shape: ObjectShape = { name: shapeName, fields: new Map(), fieldOrder: [] };
        shapes.set(shapeName, shape);
        shapeOrder.push(shapeName);
        for (const m of node.members) {
          const childType = infer(m.value, m.key);
          const existing = shape.fields.get(m.key);
          if (!existing) {
            shape.fieldOrder.push(m.key);
            shape.fields.set(m.key, { type: childType, optional: false });
          } else {
            existing.type = mergeTypes(existing.type, childType, shapes);
          }
        }
        return { kind: 'named', name: shapeName };
      }
    }
  };

  const rootType = infer(parsed.root, rootHint);

  const blocks: string[] = [];
  if (parsed.root.kind !== 'object') {
    const aliasName = allocShapeName(rootHint);
    blocks.push(`export type ${aliasName} = ${renderTypeExpr(rootType, useReadonly)};`);
  }

  for (const name of shapeOrder) {
    const shape = shapes.get(name);
    if (!shape) continue;
    const roPrefix = useReadonly ? 'readonly ' : '';
    const lines = shape.fieldOrder.map((key) => {
      const f = shape.fields.get(key);
      if (!f) return '';
      const prop = VALID_PROP_IDENT_RE.test(key) ? key : JSON.stringify(key);
      const opt = f.optional ? '?' : '';
      return `  ${roPrefix}${prop}${opt}: ${renderTypeExpr(f.type, useReadonly)};`;
    });
    if (declKind === 'type') {
      blocks.push(
        lines.length === 0
          ? `export type ${shape.name} = Record<string, never>;`
          : `export type ${shape.name} = {\n${lines.join('\n')}\n};`,
      );
    } else {
      blocks.push(
        lines.length === 0
          ? `export interface ${shape.name} {}`
          : `export interface ${shape.name} {\n${lines.join('\n')}\n}`,
      );
    }
  }

  const output = blocks.join('\n\n');
  if (utf8ByteLength(output) > TS_MAX_OUTPUT_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'OUTPUT_TOO_LARGE',
          message: `Generated TypeScript exceeds the ${formatBytes(TS_MAX_OUTPUT_BYTES)} limit.`,
          offset: 0,
          line: 1,
          column: 1,
        },
      ],
    };
  }

  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  if (bigNumberOffset >= 0) {
    diagnostics.push({
      severity: 'info',
      code: 'TS_PRECISION_LOSS_WARNING',
      message:
        'Integer literal exceeds JavaScript safe-integer precision (±2^53−1). Emitted as TypeScript `number`; use a custom string/bigint parser at runtime if exact precision is needed.',
      ...textLocation(input, bigNumberOffset),
    });
  }

  return { ok: true, output, diagnostics };
};
