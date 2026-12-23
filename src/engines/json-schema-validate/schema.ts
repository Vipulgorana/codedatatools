/**
 * Reads a JSON Schema: finds every subschema, checks the keywords themselves, and resolves
 * references. Nothing is downloaded and no code is generated from the schema (AGENTS R9).
 */
import type { JsonAstNode } from '../json-shared/ast';
import { isWhole, parseDecimal } from './decimal';
import { formatChecks } from './formats';

export type Draft = 'draft-04' | 'draft-06' | 'draft-07' | '2019-09' | '2020-12';
export const DRAFTS: readonly Draft[] = ['draft-04', 'draft-06', 'draft-07', '2019-09', '2020-12'];
export const LATEST_DRAFT: Draft = '2020-12';

export type ObjectNode = Extract<JsonAstNode, { kind: 'object' }>;
export interface Property {
  value: JsonAstNode;
  offset: number;
}

/** A problem in the schema text. Offsets become line and column in index.ts. */
export interface SchemaProblem {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  offset: number;
}

/** A schema document or an embedded schema with its own `$id`. */
export interface Resource {
  uri: string;
  root: JsonAstNode;
  draft: Draft;
  anchors: Map<string, JsonAstNode>;
  dynamicAnchors: Map<string, JsonAstNode>;
}

export interface SchemaNode {
  resource: Resource;
  /** JSON Pointer from the start of the schema document, such as `#/properties/age`. */
  pointer: string;
}

const propertyCache = new WeakMap<ObjectNode, Map<string, Property>>();

/** Members by name. For a repeated name the last one counts, as in JSON.parse. */
export function propertiesOf(node: ObjectNode): Map<string, Property> {
  let map = propertyCache.get(node);
  if (!map) {
    map = new Map(node.members.map((m) => [m.key, { value: m.value, offset: m.offset }]));
    propertyCache.set(node, map);
  }
  return map;
}

export function isAtLeast(draft: Draft, other: Draft): boolean {
  return DRAFTS.indexOf(draft) >= DRAFTS.indexOf(other);
}

export function pointerStep(key: string | number): string {
  return `/${String(key).replaceAll('~', '~0').replaceAll('/', '~1')}`;
}

export function kindOf(node: JsonAstNode): string {
  return node.kind === 'number' ? (isWhole(node.raw) ? 'integer' : 'number') : node.kind;
}

type Shape =
  | 'schema'
  | 'schema-list'
  | 'schema-map'
  | 'items'
  | 'dependencies'
  | 'text'
  | 'reference'
  | 'pattern'
  | 'boolean'
  | 'count'
  | 'number'
  | 'positive'
  | 'limit-switch'
  | 'names'
  | 'names-map'
  | 'types'
  | 'values'
  | 'any';

/** [shape, first draft, last draft] of every keyword in the supported drafts. */
const KEYWORDS: ReadonlyMap<string, readonly [Shape, Draft?, Draft?]> = new Map<
  string,
  readonly [Shape, Draft?, Draft?]
>([
  ['$schema', ['text']],
  ['id', ['text', 'draft-04', 'draft-04']],
  ['$id', ['text', 'draft-06']],
  ['$ref', ['reference']],
  ['$anchor', ['text', '2019-09']],
  ['$dynamicAnchor', ['text', '2020-12']],
  ['$dynamicRef', ['reference', '2020-12']],
  ['$recursiveAnchor', ['boolean', '2019-09', '2019-09']],
  ['$recursiveRef', ['reference', '2019-09', '2019-09']],
  ['$vocabulary', ['any', '2019-09']],
  ['$comment', ['text', 'draft-07']],
  ['$defs', ['schema-map', '2019-09']],
  ['definitions', ['schema-map']],
  ['title', ['text']],
  ['description', ['text']],
  ['default', ['any']],
  ['examples', ['any', 'draft-06']],
  ['deprecated', ['boolean', '2019-09']],
  ['readOnly', ['boolean', 'draft-07']],
  ['writeOnly', ['boolean', 'draft-07']],
  ['type', ['types']],
  ['enum', ['values']],
  ['const', ['any', 'draft-06']],
  ['multipleOf', ['positive']],
  ['minimum', ['number']],
  ['maximum', ['number']],
  ['exclusiveMinimum', ['limit-switch']],
  ['exclusiveMaximum', ['limit-switch']],
  ['minLength', ['count']],
  ['maxLength', ['count']],
  ['pattern', ['pattern']],
  ['format', ['text']],
  ['contentEncoding', ['text', 'draft-07']],
  ['contentMediaType', ['text', 'draft-07']],
  ['contentSchema', ['schema', '2019-09']],
  ['items', ['items']],
  ['prefixItems', ['schema-list', '2020-12']],
  ['additionalItems', ['schema', 'draft-04', '2019-09']],
  ['unevaluatedItems', ['schema', '2019-09']],
  ['contains', ['schema', 'draft-06']],
  ['minContains', ['count', '2019-09']],
  ['maxContains', ['count', '2019-09']],
  ['minItems', ['count']],
  ['maxItems', ['count']],
  ['uniqueItems', ['boolean']],
  ['properties', ['schema-map']],
  ['patternProperties', ['schema-map']],
  ['additionalProperties', ['schema']],
  ['unevaluatedProperties', ['schema', '2019-09']],
  ['propertyNames', ['schema', 'draft-06']],
  ['required', ['names']],
  ['minProperties', ['count']],
  ['maxProperties', ['count']],
  ['dependencies', ['dependencies']],
  ['dependentRequired', ['names-map', '2019-09']],
  ['dependentSchemas', ['schema-map', '2019-09']],
  ['allOf', ['schema-list']],
  ['anyOf', ['schema-list']],
  ['oneOf', ['schema-list']],
  ['not', ['schema']],
  ['if', ['schema', 'draft-07']],
  ['then', ['schema', 'draft-07']],
  ['else', ['schema', 'draft-07']],
]);

const TYPES = ['array', 'boolean', 'integer', 'null', 'number', 'object', 'string'];

/** Keywords that say nothing about the data, so ignoring them next to $ref does no harm. */
const HARMLESS_BESIDE_REF = new Set([
  '$ref',
  '$schema',
  'id',
  '$id',
  '$comment',
  '$defs',
  'definitions',
  'title',
  'description',
  'default',
  'examples',
  'readOnly',
  'writeOnly',
]);

function draftFromUri(uri: string): Draft | 'draft-03' | undefined {
  const m =
    /^https?:\/\/json-schema\.org\/(?:(draft-0[3467])|draft\/(2019-09|2020-12))\/schema#?$/.exec(
      uri.trim(),
    );
  return (m?.[1] ?? m?.[2]) as Draft | 'draft-03' | undefined;
}
const isLatestUri = (uri: string) => /^https?:\/\/json-schema\.org\/schema#?$/.test(uri.trim());

/** True when one insertion, deletion, substitution or swap turns `a` into `b`. */
function isOneEditApart(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

/** The known name that `name` is probably a misspelling of. */
export function closestName(name: string, known: Iterable<string>): string | undefined {
  const lower = name.toLowerCase();
  for (const k of known) {
    if (k === name) continue;
    if (k.toLowerCase() === lower) return k;
    if (name.length > 3 && isOneEditApart(lower, k.toLowerCase())) return k;
  }
  return undefined;
}

/** Base address for schemas without an $id. It is never requested. */
const LOCAL_BASE = 'schema://local/root.json';

function splitUri(uri: string): [string, string] {
  const hash = uri.indexOf('#');
  return hash < 0 ? [uri, ''] : [uri.slice(0, hash), uri.slice(hash + 1)];
}

function resolveUri(reference: string, base: string): string | undefined {
  try {
    return new URL(reference, base).href;
  } catch {
    return undefined;
  }
}

export class SchemaDocument {
  readonly problems: SchemaProblem[] = [];
  readonly nodes = new Map<JsonAstNode, SchemaNode>();
  readonly root: JsonAstNode;
  readonly draft: Draft;
  /** Where the draft came from, for the report. */
  readonly draftSource: 'option' | '$schema' | 'default';
  usesUnevaluated = false;

  private readonly resources = new Map<string, Resource>();
  private readonly patterns = new Map<string, RegExp | null>();
  private readonly targets = new Map<JsonAstNode, JsonAstNode>();
  private readonly pending: { reference: JsonAstNode & { kind: 'string' }; from: Resource }[] = [];
  private readonly unknownFormats = new Set<string>();

  constructor(root: JsonAstNode, forcedDraft?: Draft) {
    this.root = root;
    const declared = this.declaredDraft(root);
    this.draft = forcedDraft ?? declared ?? LATEST_DRAFT;
    this.draftSource = forcedDraft ? 'option' : declared ? '$schema' : 'default';
    const resource = this.addResource(LOCAL_BASE, root, this.draft);
    this.visit(root, resource, '#', true);
    for (let next = this.pending.pop(); next; next = this.pending.pop()) {
      this.resolvePending(next.reference, next.from);
    }
  }

  get hasErrors(): boolean {
    return this.problems.some((p) => p.severity === 'error');
  }

  /** Target of a $ref, $dynamicRef or $recursiveRef value. Every one is resolved up front. */
  target(reference: JsonAstNode): JsonAstNode {
    const node = this.targets.get(reference);
    if (!node) throw new Error('Unresolved reference.');
    return node;
  }

  /** Compiled pattern, or null when it is not a valid regular expression. */
  pattern(source: string): RegExp | null {
    let compiled = this.patterns.get(source);
    if (compiled === undefined) {
      compiled = compile(source, 'u') ?? compile(source, '');
      this.patterns.set(source, compiled);
    }
    return compiled;
  }

  private error(node: { offset: number }, message: string, code = 'SCHEMA_INVALID'): void {
    this.problems.push({ severity: 'error', code, message, offset: node.offset });
  }

  private warn(node: { offset: number }, code: string, message: string): void {
    this.problems.push({ severity: 'warning', code, message, offset: node.offset });
  }

  private declaredDraft(node: JsonAstNode): Draft | undefined {
    const declared = node.kind === 'object' ? propertiesOf(node).get('$schema')?.value : undefined;
    if (declared?.kind !== 'string' || isLatestUri(declared.value)) return undefined;
    const draft = draftFromUri(declared.value);
    if (draft === 'draft-03') {
      this.error(
        declared,
        'Draft 3 is not supported. The oldest supported version is draft 4.',
        'SCHEMA_DRAFT_UNSUPPORTED',
      );
      return undefined;
    }
    if (!draft) {
      this.warn(
        declared,
        'SCHEMA_DRAFT_UNKNOWN',
        `"${declared.value}" is not a known JSON Schema version, so the standard rules are used.`,
      );
    }
    return draft;
  }

  private addResource(uri: string, root: JsonAstNode, draft: Draft): Resource {
    const resource: Resource = {
      uri,
      root,
      draft,
      anchors: new Map(),
      dynamicAnchors: new Map(),
    };
    if (!this.resources.has(uri)) this.resources.set(uri, resource);
    return resource;
  }

  private visit(node: JsonAstNode, parent: Resource, pointer: string, isRoot = false): void {
    if (this.nodes.has(node)) return;
    if (node.kind === 'boolean' && isAtLeast(parent.draft, 'draft-06')) {
      this.nodes.set(node, { resource: parent, pointer });
      return;
    }
    if (node.kind !== 'object') {
      const wanted = isAtLeast(parent.draft, 'draft-06') ? 'an object, true or false' : 'an object';
      this.error(node, `A schema must be ${wanted}, not ${describeKind(node)}.`);
      return;
    }
    const props = propertiesOf(node);
    const resource = this.enterResource(node, props, parent, isRoot);
    const { draft } = resource;
    this.nodes.set(node, { resource, pointer });

    const refReplacesAll = props.has('$ref') && !isAtLeast(draft, '2019-09');
    for (const [name, { value, offset }] of props) {
      const keyword = KEYWORDS.get(name);
      const inDraft =
        keyword &&
        isAtLeast(draft, keyword[1] ?? 'draft-04') &&
        isAtLeast(keyword[2] ?? LATEST_DRAFT, draft);
      if (!keyword || !inDraft) {
        this.checkUnknown(name, offset, draft, keyword);
        continue;
      }
      if (refReplacesAll && !HARMLESS_BESIDE_REF.has(name)) {
        this.warn(
          { offset },
          'SCHEMA_REF_SIBLINGS',
          `"${name}" has no effect: before 2019-09, everything next to $ref is ignored. Put both in allOf.`,
        );
        continue;
      }
      this.checkKeyword(name, keyword[0], value, resource, pointer + pointerStep(name));
    }
  }

  /** Registers $id and anchors, and returns the resource the node belongs to. */
  private enterResource(
    node: ObjectNode,
    props: Map<string, Property>,
    parent: Resource,
    isRoot: boolean,
  ): Resource {
    let resource = parent;
    // An embedded schema may declare another draft, but only together with its own identifier.
    const ownDraft = isRoot ? undefined : this.ownDraft(props);
    const draft = ownDraft ?? parent.draft;
    const idName = draft === 'draft-04' ? 'id' : '$id';
    const id = props.get(idName)?.value;
    const legacy = !isAtLeast(draft, '2019-09');
    if (id?.kind === 'string' && !(legacy && props.has('$ref'))) {
      const uri = resolveUri(id.value, parent.uri);
      if (uri === undefined) {
        this.error(id, `"${id.value}" is not a valid address for ${idName}.`);
      } else {
        const [address, fragment] = splitUri(uri);
        if (fragment && !legacy) {
          this.error(id, '$id must not contain a fragment after #. Use $anchor for that.');
        }
        if (address !== parent.uri || isRoot) {
          if (this.resources.has(address)) {
            this.error(id, `Two schemas use the same ${idName} "${id.value}".`);
          }
          resource = isRoot ? parent : this.addResource(address, node, draft);
          if (isRoot) {
            resource.uri = address;
            this.resources.set(address, resource);
          }
        }
        if (fragment && legacy) this.addAnchor(resource.anchors, fragment, node, id);
      }
    }
    for (const [keyword, first] of [
      ['$anchor', '2019-09'],
      ['$dynamicAnchor', '2020-12'],
    ] as const) {
      const anchor = props.get(keyword)?.value;
      if (anchor?.kind !== 'string' || !isAtLeast(resource.draft, first)) continue;
      this.addAnchor(resource.anchors, anchor.value, node, anchor);
      if (keyword === '$dynamicAnchor') resource.dynamicAnchors.set(anchor.value, node);
    }
    return resource;
  }

  private ownDraft(props: Map<string, Property>): Draft | undefined {
    const declared = props.get('$schema')?.value;
    if (declared?.kind !== 'string' || !(props.has('$id') || props.has('id'))) return undefined;
    const draft = draftFromUri(declared.value);
    return draft === 'draft-03' ? undefined : draft;
  }

  private addAnchor(
    anchors: Map<string, JsonAstNode>,
    name: string,
    node: JsonAstNode,
    at: JsonAstNode,
  ): void {
    const existing = anchors.get(name);
    if (existing && existing !== node) this.error(at, `The anchor "${name}" is used twice.`);
    anchors.set(name, node);
  }

  private checkUnknown(
    name: string,
    offset: number,
    draft: Draft,
    keyword: readonly [Shape, Draft?, Draft?] | undefined,
  ): void {
    if (keyword) {
      // `id` is an ordinary annotation or a leftover after draft 4. It never changes a result.
      const hint =
        name === 'prefixItems' && !isAtLeast(draft, '2020-12')
          ? ' Use an array in "items" instead.'
          : name === 'additionalItems'
            ? ' Use "prefixItems" and "items" instead.'
            : name === '$defs'
              ? ' References to it still work.'
              : '';
      if (name !== 'id' && name !== '$comment' && name !== 'examples') {
        this.warn(
          { offset },
          'SCHEMA_KEYWORD_UNKNOWN',
          `"${name}" is not a keyword in ${draftName(draft)} and is ignored.${hint}`,
        );
      }
      return;
    }
    const meant = closestName(name, KEYWORDS.keys());
    if (meant) {
      this.warn(
        { offset },
        'SCHEMA_KEYWORD_UNKNOWN',
        `"${name}" is not a keyword and is ignored. Did you mean "${meant}"?`,
      );
    }
  }

  private checkKeyword(
    name: string,
    shape: Shape,
    value: JsonAstNode,
    resource: Resource,
    pointer: string,
  ): void {
    const expected = (what: string) =>
      this.error(value, `"${name}" must be ${what}, not ${describeKind(value)}.`);
    const { draft } = resource;

    switch (shape) {
      case 'any':
        return;
      case 'text':
        if (value.kind !== 'string') expected('a string');
        else if (name === 'format') this.checkFormat(value);
        return;
      case 'boolean':
        if (value.kind !== 'boolean') expected('true or false');
        return;
      case 'reference':
        if (value.kind !== 'string') expected('a string');
        else this.pending.push({ reference: value, from: resource });
        return;
      case 'pattern':
        if (value.kind !== 'string') expected('a string with a regular expression');
        else this.checkPattern(value.value, value);
        return;
      case 'count':
        if (value.kind !== 'number' || !isWhole(value.raw) || parseDecimal(value.raw).negative)
          expected('a whole number of 0 or more');
        return;
      case 'number':
        if (value.kind !== 'number') expected('a number');
        return;
      case 'positive': {
        const d = value.kind === 'number' ? parseDecimal(value.raw) : undefined;
        if (!d || d.negative || d.digits === '') expected('a number greater than 0');
        return;
      }
      case 'limit-switch':
        if (draft === 'draft-04') {
          if (value.kind !== 'boolean') {
            expected('true or false in draft 4');
          }
        } else if (value.kind !== 'number') {
          expected(
            value.kind === 'boolean'
              ? 'a number (true and false were only used in draft 4)'
              : 'a number',
          );
        }
        return;
      case 'types': {
        const list = value.kind === 'array' ? value.items : [value];
        if (value.kind === 'array' && list.length === 0) expected('a type or a list of types');
        for (const item of list) {
          if (item.kind === 'string' && TYPES.includes(item.value)) continue;
          const shown = item.kind === 'string' ? `"${item.value}"` : describeKind(item);
          this.error(item, `${shown} is not a type. Use ${TYPES.join(', ')}.`);
        }
        return;
      }
      case 'values':
        if (value.kind !== 'array') expected('an array of allowed values');
        return;
      case 'names':
        this.checkNames(name, value, draft);
        return;
      case 'names-map':
        if (value.kind !== 'object') return expected('an object with lists of property names');
        for (const [key, p] of propertiesOf(value)) this.checkNames(`${name}/${key}`, p.value);
        return;
      case 'schema': {
        const switchInDraft4 = name === 'additionalItems' || name === 'additionalProperties';
        if (draft === 'draft-04' && switchInDraft4 && value.kind === 'boolean') {
          this.nodes.set(value, { resource, pointer });
          return;
        }
        if (name === 'unevaluatedProperties' || name === 'unevaluatedItems') {
          this.usesUnevaluated = true;
        }
        this.visit(value, resource, pointer);
        return;
      }
      case 'items':
        if (value.kind !== 'array') return this.visit(value, resource, pointer);
        if (draft === '2020-12') {
          this.error(value, 'In 2020-12, "items" takes one schema. Use "prefixItems" for a list.');
          return;
        }
        value.items.forEach((s, i) => this.visit(s, resource, pointer + pointerStep(i)));
        return;
      case 'schema-list':
        if (value.kind !== 'array' || value.items.length === 0) {
          this.error(value, `"${name}" must be a list with at least one schema.`);
          return;
        }
        value.items.forEach((s, i) => this.visit(s, resource, pointer + pointerStep(i)));
        return;
      case 'schema-map':
        if (value.kind !== 'object') return expected('an object with one schema per name');
        for (const [key, p] of propertiesOf(value)) {
          if (name === 'patternProperties') this.checkPattern(key, p);
          this.visit(p.value, resource, pointer + pointerStep(key));
        }
        return;
      case 'dependencies':
        if (value.kind !== 'object') return expected('an object');
        for (const [key, p] of propertiesOf(value)) {
          if (p.value.kind === 'array') this.checkNames(`${name}/${key}`, p.value);
          else this.visit(p.value, resource, pointer + pointerStep(key));
        }
        return;
    }
  }

  private checkNames(name: string, value: JsonAstNode, draft?: Draft): void {
    if (value.kind === 'array' && value.items.every((i) => i.kind === 'string')) {
      if (draft === 'draft-04' && value.items.length === 0) {
        this.error(value, `"${name}" needs at least one property name in draft 4.`);
      }
      return;
    }
    const hint =
      name === 'required' && value.kind === 'boolean'
        ? ' List the required properties in the object that contains them.'
        : '';
    const found = value.kind === 'array' ? 'a list with other values' : describeKind(value);
    this.error(value, `"${name}" must be a list of property names, not ${found}.${hint}`);
  }

  private checkPattern(source: string, at: { offset: number }): void {
    const known = this.patterns.has(source);
    const compiled = this.pattern(source);
    if (!compiled) {
      this.error(
        at,
        `"${source}" is not a valid JavaScript regular expression.`,
        'SCHEMA_PATTERN_INVALID',
      );
    } else if (!compiled.unicode && !known) {
      this.warn(
        at,
        'SCHEMA_PATTERN_LENIENT',
        `"${source}" has an escape that the Unicode mode of JavaScript refuses. It was read in the older mode, where an unknown escape such as \\Z means the plain letter.`,
      );
    }
  }

  private checkFormat(value: JsonAstNode & { kind: 'string' }): void {
    if (formatChecks.has(value.value) || this.unknownFormats.has(value.value)) return;
    this.unknownFormats.add(value.value);
    this.warn(
      value,
      'SCHEMA_FORMAT_UNKNOWN',
      `The format "${value.value}" is not checked. Values pass whatever they contain.`,
    );
  }

  private resolvePending(reference: JsonAstNode & { kind: 'string' }, from: Resource): void {
    const fail = (message: string) => this.error(reference, message, 'SCHEMA_REF_UNRESOLVED');
    const uri = resolveUri(reference.value, from.uri);
    if (uri === undefined) return fail(`"${reference.value}" is not a valid reference.`);
    const [address, rawFragment] = splitUri(uri);
    const resource = this.resources.get(address);
    if (!resource) {
      return fail(
        draftFromUri(address)
          ? `"${reference.value}" is the schema of JSON Schema itself, which is not built in. Your schema is always checked, so you can remove this reference.`
          : `"${reference.value}" is not in this schema, and other files are not downloaded. Copy that schema into ${from.draft === 'draft-04' || from.draft === 'draft-06' || from.draft === 'draft-07' ? '"definitions"' : '"$defs"'} together with its ${from.draft === 'draft-04' ? 'id' : '$id'}.`,
      );
    }
    let fragment: string;
    try {
      fragment = decodeURIComponent(rawFragment);
    } catch {
      return fail(`"${reference.value}" has a broken % escape.`);
    }
    let node: JsonAstNode | undefined;
    if (fragment === '') {
      node = resource.root;
    } else if (fragment.startsWith('/')) {
      node = this.follow(resource, fragment);
    } else {
      node = resource.anchors.get(fragment);
    }
    if (!node) return fail(`"${reference.value}" points to nothing in this schema.`);
    this.targets.set(reference, node);
  }

  /** Follows a JSON Pointer. The target may sit where no keyword expects a schema. */
  private follow(resource: Resource, fragment: string): JsonAstNode | undefined {
    let node: JsonAstNode = resource.root;
    let current = resource;
    let pointer = this.nodes.get(resource.root)?.pointer ?? '#';
    for (const raw of fragment.slice(1).split('/')) {
      const key = raw.replaceAll('~1', '/').replaceAll('~0', '~');
      const next: JsonAstNode | undefined =
        node.kind === 'object'
          ? propertiesOf(node).get(key)?.value
          : node.kind === 'array' && /^(?:0|[1-9]\d*)$/.test(key)
            ? node.items[Number(key)]
            : undefined;
      if (!next) return undefined;
      node = next;
      pointer += pointerStep(key);
      current = this.nodes.get(node)?.resource ?? current;
    }
    this.visit(node, current, pointer);
    return node;
  }
}

function compile(source: string, flags: string): RegExp | null {
  try {
    return new RegExp(source, flags);
  } catch {
    return null;
  }
}

export function draftName(draft: Draft): string {
  return draft.startsWith('draft-0') ? `draft ${draft.slice(-1)}` : draft;
}

export function describeKind(node: JsonAstNode): string {
  switch (node.kind) {
    case 'null':
      return 'null';
    case 'boolean':
      return node.raw;
    case 'array':
    case 'object':
      return `an ${node.kind}`;
    default:
      return `a ${node.kind}`;
  }
}
