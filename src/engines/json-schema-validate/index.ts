/**
 * JSON Schema validation for drafts 4, 6, 7, 2019-09 and 2020-12 (ADR-056). The schema is
 * interpreted, not compiled: the site CSP forbids code generated at runtime. Both documents stay
 * syntax trees, so numbers keep every digit and each error has a position in both texts.
 */
import type { Diagnostic, Engine, EngineContext, EngineResult } from '../../workspace/contracts';
import { parseJsonAst, type JsonAstNode } from '../json-shared/ast';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES } from '../json-shared/scan';
import { compareDecimals, decimalKey, isMultipleOf, isWhole, parseDecimal } from './decimal';
import { formatChecks } from './formats';
import {
  closestName,
  draftName,
  DRAFTS,
  isAtLeast,
  kindOf,
  pointerStep,
  propertiesOf,
  SchemaDocument,
  type Draft,
  type ObjectNode,
  type Property,
  type Resource,
} from './schema';

export type { Draft } from './schema';

export interface JsonSchemaOptions {
  /** `auto` (default) reads $schema and falls back to 2020-12. */
  draft?: 'auto' | Draft;
  /** Check the `format` keyword. On by default, although recent drafts leave it optional. */
  formats?: boolean;
}

/** Checking is recursive; 500 levels already exhausted the stack before the code was optimized. */
export const SCHEMA_MAX_DEPTH = 200;
export const SCHEMA_MAX_NODES = 1_000_000;
export const SCHEMA_MAX_ERRORS = 200;
/** Errors kept for one option of anyOf or oneOf. */
const MAX_OPTION_ERRORS = 5;
const MAX_OPTIONS_SHOWN = 10;

export const JSON_SCHEMA_ERROR_CODES = [
  'SCHEMA_JSON_INVALID',
  'DATA_JSON_INVALID',
  'SCHEMA_INVALID',
  'SCHEMA_PATTERN_INVALID',
  'SCHEMA_REF_UNRESOLVED',
  'SCHEMA_REF_LOOP',
  'SCHEMA_DRAFT_UNSUPPORTED',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
  ...JSON_SYNTAX_ERROR_CODES,
] as const;

export const JSON_SCHEMA_WARNING_CODES = [
  'SCHEMA_DRAFT_UNKNOWN',
  'SCHEMA_KEYWORD_UNKNOWN',
  'SCHEMA_REF_SIBLINGS',
  'SCHEMA_FORMAT_UNKNOWN',
  'SCHEMA_PATTERN_LENIENT',
  'SCHEMA_ERRORS_TRUNCATED',
  ...JSON_WARNING_CODES,
] as const;

export interface Position {
  offset: number;
  line: number;
  column: number;
}

export interface ValidationError {
  /** Path in the data, such as `$.items[0].price`. */
  path: string;
  message: string;
  keyword: string;
  data: Position;
  /** JSON Pointer of the rule in the schema, such as `#/properties/price/minimum`. */
  rule: string;
  schema: Position;
  /** For anyOf and oneOf: why each option did not match. */
  options?: { rule: string; errors: ValidationError[] }[];
}

export type Side = 'schema' | 'data';
/** `line`, `column` and `offset` refer to the text named by `side`. */
export type SidedDiagnostic = Diagnostic & { side: Side };

export interface ValidationReport {
  valid: boolean;
  errors: ValidationError[];
  truncated: boolean;
  draft: Draft;
  draftSource: SchemaDocument['draftSource'];
  notes: SidedDiagnostic[];
}

export type ValidationOutcome =
  { ok: true; report: ValidationReport } | { ok: false; problems: SidedDiagnostic[] };

// ---- positions ---------------------------------------------------------------------------------

/** Line and column of many offsets in one pass; the same rules as json-shared/location.ts. */
export function locateAll(text: string, offsets: Iterable<number>): Map<number, Position> {
  const sorted = [...new Set(offsets)].sort((a, b) => a - b);
  const found = new Map<number, Position>();
  let line = 1;
  let column = 1;
  let i = 0;
  for (const offset of sorted) {
    for (const end = Math.min(offset, text.length); i < end; i++) {
      const c = text.charCodeAt(i);
      if (c === 13 || c === 10) {
        if (c === 13 && text.charCodeAt(i + 1) === 10) i++;
        line++;
        column = 1;
      } else {
        if ((text.codePointAt(i) ?? 0) > 0xffff) i++;
        column++;
      }
    }
    found.set(offset, { offset, line, column });
  }
  return found;
}

// ---- validation --------------------------------------------------------------------------------

interface Path {
  parent: Path | null;
  key: string | number;
}

interface Failure {
  path: Path | null;
  message: string;
  keyword: string;
  dataOffset: number;
  rule: string;
  schemaOffset: number;
  options?: { rule: string; errors: Failure[] }[];
}

class FailureList {
  readonly items: Failure[] = [];
  overflow = false;
  constructor(readonly limit: number) {}
}

/** What the keywords seen so far have covered at one place in the data. */
class Coverage {
  properties = new Set<string>();
  items = new Set<number>();
  allItems = false;
  /** Items 0 to prefix - 1 are covered. */
  prefix = 0;

  add(other: Coverage): void {
    for (const p of other.properties) this.properties.add(p);
    for (const i of other.items) this.items.add(i);
    this.allItems ||= other.allItems;
    this.prefix = Math.max(this.prefix, other.prefix);
  }
}

class ReferenceLoop extends Error {
  constructor(readonly offset: number) {
    super('The reference leads back to itself.');
  }
}

/** Text that is equal exactly when two JSON values are equal (1 and 1.0 are). */
function valueKey(node: JsonAstNode): string {
  switch (node.kind) {
    case 'string':
      return JSON.stringify(node.value);
    case 'number':
      return decimalKey(node.raw);
    case 'boolean':
    case 'null':
      return node.raw;
    case 'array':
      return `[${node.items.map(valueKey).join(',')}]`;
    case 'object':
      return `{${[...propertiesOf(node)]
        .map(([key, p]) => `${JSON.stringify(key)}:${valueKey(p.value)}`)
        .sort()
        .join(',')}}`;
  }
}

function preview(node: JsonAstNode): string {
  if (node.kind === 'array') return node.items.length ? '[…]' : '[]';
  if (node.kind === 'object') return node.members.length ? '{…}' : '{}';
  const text = node.kind === 'string' ? JSON.stringify(node.value) : node.raw;
  return text.length > 60 ? `${[...text].slice(0, 57).join('')}…` : text;
}

const quote = (name: string) => preview({ kind: 'string', value: name, raw: '', offset: 0 });
const plural = (n: string | number, one: string, many: string) =>
  `${n} ${String(n) === '1' ? one : many}`;

function codePointLength(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    if ((s.codePointAt(i) ?? 0) > 0xffff) i++;
    n++;
  }
  return n;
}

interface FailureExtra {
  path?: Path;
  offset?: number;
  options?: Failure['options'];
}

/** One schema object meeting one value. Collects failures and what the keywords covered. */
class Site {
  valid = true;
  /** A subschema for the same value failed, so what it covers is not known. */
  coverageUnknown = false;

  constructor(
    readonly schema: ObjectNode,
    readonly props: Map<string, Property>,
    readonly draft: Draft,
    readonly pointer: string,
    readonly data: JsonAstNode,
    readonly path: Path | null,
    readonly out: FailureList | null,
    readonly coverage: Coverage | null,
  ) {}

  /** Without a list to fill, one failure settles the result. */
  get done(): boolean {
    return !this.valid && this.out === null;
  }

  /** Value of a keyword, if the draft of this schema has it. */
  get(name: string, since: Draft = 'draft-04'): JsonAstNode | undefined {
    return isAtLeast(this.draft, since) ? this.props.get(name)?.value : undefined;
  }

  list(name: string, since?: Draft): JsonAstNode[] | undefined {
    const node = this.get(name, since);
    return node?.kind === 'array' ? node.items : undefined;
  }

  count(name: string, since?: Draft): number | undefined {
    const node = this.get(name, since);
    return node?.kind === 'number' ? Number(node.raw) : undefined;
  }

  fail(keyword: string, message: string, extra: FailureExtra = {}): void {
    this.valid = false;
    if (!this.out) return;
    if (this.out.items.length >= this.out.limit) {
      this.out.overflow = true;
      return;
    }
    this.out.items.push({
      path: extra.path ?? this.path,
      message,
      keyword,
      dataOffset: extra.offset ?? this.data.offset,
      rule: this.pointer + pointerStep(keyword),
      schemaOffset: this.props.get(keyword)?.offset ?? this.schema.offset,
      ...(extra.options ? { options: extra.options } : {}),
    });
  }
}

/**
 * Walks schema and data together. The methods that call each other for nested values are kept
 * small on purpose: their stack frames decide how deep a document can be checked.
 */
class Validator {
  /** Resources entered on the way to the current schema, for $dynamicRef and $recursiveRef. */
  private readonly scope: Resource[] = [];
  /** Schema and data pairs being checked through a reference, to stop endless ones. */
  private readonly active = new Map<JsonAstNode, Set<JsonAstNode>>();
  private readonly enumKeys = new WeakMap<JsonAstNode, Set<string>>();

  constructor(
    private readonly doc: SchemaDocument,
    private readonly checkFormats: boolean,
  ) {}

  /**
   * Returns whether `data` matches. With `out`, every failure is added to it; without, checking
   * stops at the first one. `coverage` grows only if the data matches.
   */
  check(
    schema: JsonAstNode,
    data: JsonAstNode,
    path: Path | null,
    out: FailureList | null,
    coverage: Coverage | null,
  ): boolean {
    if (out && out.items.length >= out.limit) {
      out.overflow = true;
      return false;
    }
    const info = this.doc.nodes.get(schema);
    if (!info) throw new Error('Unknown subschema.');
    if (schema.kind !== 'object') return this.checkBoolean(schema, info.pointer, data, path, out);
    // An error leaves the walk for good, so the scope needs no clean-up in that case.
    const entered = this.scope.at(-1) !== info.resource;
    if (entered) this.scope.push(info.resource);
    const props = propertiesOf(schema);
    const tracks = props.has('unevaluatedProperties') || props.has('unevaluatedItems');
    const site = new Site(
      schema,
      props,
      info.resource.draft,
      info.pointer,
      data,
      path,
      out,
      coverage || tracks ? new Coverage() : null,
    );
    this.checkSite(site);
    if (site.coverage && site.valid) coverage?.add(site.coverage);
    if (entered) this.scope.pop();
    return site.valid;
  }

  private checkBoolean(
    schema: JsonAstNode,
    pointer: string,
    data: JsonAstNode,
    path: Path | null,
    out: FailureList | null,
  ): boolean {
    if (schema.kind === 'boolean' && schema.value) return true;
    out?.items.push({
      path,
      message: 'Nothing is allowed here: the schema is false.',
      keyword: 'false',
      dataOffset: data.offset,
      rule: pointer,
      schemaOffset: schema.offset,
    });
    return false;
  }

  private checkSite(site: Site): void {
    const ref = site.get('$ref');
    if (ref) {
      this.follow(site, ref, this.doc.target(ref));
      // Before 2019-09, $ref replaces the whole schema object.
      if (site.done || !isAtLeast(site.draft, '2019-09')) return;
    }
    const dynamic =
      site.draft === '2019-09' ? site.get('$recursiveRef') : site.get('$dynamicRef', '2020-12');
    if (dynamic) this.follow(site, dynamic, this.dynamicTarget(dynamic, site.draft));
    if (site.done) return;
    this.checkValue(site);
    if (site.done) return;
    if (COMBINING.some((name) => site.props.has(name))) this.checkCombining(site);
    if (site.done) return;
    if (site.data.kind === 'object') {
      this.checkObjectShape(site);
      if (!site.done) this.checkProperties(site, site.data);
    } else if (site.data.kind === 'array') {
      this.checkArrayShape(site, site.data);
      if (!site.done) this.checkItems(site, site.data);
      if (!site.done) this.checkContains(site, site.data);
    }
    if (site.done || site.coverageUnknown) return;
    if (site.get('unevaluatedProperties', '2019-09') || site.get('unevaluatedItems', '2019-09'))
      this.checkUnevaluated(site);
  }

  private mustMatch(site: Site, schema: JsonAstNode): void {
    if (this.check(schema, site.data, site.path, site.out, site.coverage)) return;
    site.valid = false;
    site.coverageUnknown = true;
  }

  private follow(site: Site, reference: JsonAstNode, target: JsonAstNode): void {
    let running = this.active.get(target);
    if (!running) this.active.set(target, (running = new Set()));
    if (running.has(site.data)) throw new ReferenceLoop(reference.offset);
    running.add(site.data);
    this.mustMatch(site, target);
    running.delete(site.data);
  }

  private dynamicTarget(reference: JsonAstNode, draft: Draft): JsonAstNode {
    const target = this.doc.target(reference);
    const home = this.doc.nodes.get(target)?.resource;
    if (draft === '2019-09') {
      const moves = (r: Resource | undefined) => {
        const flag =
          r?.root.kind === 'object' ? propertiesOf(r.root).get('$recursiveAnchor') : undefined;
        return flag?.value.kind === 'boolean' && flag.value.value;
      };
      return moves(home) ? (this.scope.find(moves)?.root ?? target) : target;
    }
    const text = reference.kind === 'string' ? reference.value : '';
    const name = text.slice(text.indexOf('#') + 1);
    if (home?.dynamicAnchors.get(name) !== target) return target;
    return this.scope.find((r) => r.dynamicAnchors.has(name))?.dynamicAnchors.get(name) ?? target;
  }

  // ---- keywords about the value itself ---------------------------------------------------------

  private checkValue(site: Site): void {
    const { data } = site;
    const type = site.get('type');
    if (type && !matchesType(type, data, site.draft)) {
      const names = type.kind === 'array' ? type.items : [type];
      const wanted = names.map((n) => (n.kind === 'string' ? n.value : '')).join(' or ');
      const plain = data.kind === 'array' || data.kind === 'object' || data.kind === 'null';
      const found = plain ? data.kind : `${kindOf(data)} ${preview(data)}`;
      site.fail('type', `Expected ${wanted}, found ${found}.`);
    }
    const allowed = site.get('enum');
    if (allowed?.kind === 'array') {
      let keys = this.enumKeys.get(allowed);
      if (!keys) {
        keys = new Set(allowed.items.map(valueKey));
        this.enumKeys.set(allowed, keys);
      }
      if (!keys.has(valueKey(data))) {
        const shown = allowed.items.slice(0, 10).map(preview).join(', ');
        const rest = allowed.items.length > 10 ? ` and ${allowed.items.length - 10} more` : '';
        site.fail('enum', `${preview(data)} is not one of the allowed values: ${shown}${rest}.`);
      }
    }
    const constant = site.get('const', 'draft-06');
    if (constant && valueKey(constant) !== valueKey(data)) {
      site.fail('const', `Must be ${preview(constant)}, found ${preview(data)}.`);
    }
    if (data.kind === 'number') this.checkNumber(site, data.raw);
    else if (data.kind === 'string') this.checkString(site, data.value);
  }

  private checkNumber(site: Site, raw: string): void {
    const limit = (name: string) => {
      const node = site.get(name);
      return node?.kind === 'number' ? node.raw : undefined;
    };
    /** In draft 4, exclusiveMinimum: true changes the meaning of minimum. */
    const isOn = (name: string) => {
      const node = site.get(name);
      return node?.kind === 'boolean' && node.value;
    };
    const value = parseDecimal(raw);
    const min = limit('minimum');
    if (min !== undefined) {
      const order = compareDecimals(value, parseDecimal(min));
      if (isOn('exclusiveMinimum') && order <= 0)
        site.fail('exclusiveMinimum', `${raw} must be greater than ${min}.`);
      else if (order < 0) site.fail('minimum', `${raw} is less than the minimum of ${min}.`);
    }
    const max = limit('maximum');
    if (max !== undefined) {
      const order = compareDecimals(value, parseDecimal(max));
      if (isOn('exclusiveMaximum') && order >= 0)
        site.fail('exclusiveMaximum', `${raw} must be less than ${max}.`);
      else if (order > 0) site.fail('maximum', `${raw} is more than the maximum of ${max}.`);
    }
    const above = limit('exclusiveMinimum');
    if (above !== undefined && compareDecimals(value, parseDecimal(above)) <= 0)
      site.fail('exclusiveMinimum', `${raw} must be greater than ${above}.`);
    const below = limit('exclusiveMaximum');
    if (below !== undefined && compareDecimals(value, parseDecimal(below)) >= 0)
      site.fail('exclusiveMaximum', `${raw} must be less than ${below}.`);
    const step = limit('multipleOf');
    if (step !== undefined && !isMultipleOf(value, parseDecimal(step)))
      site.fail('multipleOf', `${raw} is not a multiple of ${step}.`);
  }

  private checkString(site: Site, value: string): void {
    if (site.props.has('minLength') || site.props.has('maxLength'))
      this.checkCount(site, 'Length', codePointLength(value), ['character', 'characters']);
    const pattern = site.get('pattern');
    if (pattern?.kind === 'string' && !this.doc.pattern(pattern.value)?.test(value)) {
      site.fail('pattern', `${quote(value)} does not match the pattern ${pattern.value}`);
    }
    const format = site.get('format');
    if (this.checkFormats && format?.kind === 'string') {
      if (formatChecks.get(format.value)?.(value) === false)
        site.fail('format', `${quote(value)} is not a valid ${format.value}.`);
    }
  }

  /** minLength and maxLength, minItems and maxItems, minProperties and maxProperties. */
  private checkCount(site: Site, name: string, size: number, unit: [string, string]): void {
    const min = site.count(`min${name}`);
    const max = site.count(`max${name}`);
    const has = `Has ${plural(size, ...unit)}`;
    if (min !== undefined && size < min) site.fail(`min${name}`, `${has}; the minimum is ${min}.`);
    if (max !== undefined && size > max) site.fail(`max${name}`, `${has}; the maximum is ${max}.`);
  }

  // ---- subschemas for the same value -----------------------------------------------------------

  private checkCombining(site: Site): void {
    for (const sub of site.list('allOf') ?? []) {
      this.mustMatch(site, sub);
      if (site.done) return;
    }
    const any = site.list('anyOf');
    if (any) this.checkAnyOf(site, any);
    const one = site.list('oneOf');
    if (one && !site.done) this.checkOneOf(site, one);
    const not = site.get('not');
    if (not && !site.done && this.check(not, site.data, site.path, null, null))
      site.fail('not', 'Matches the schema in "not", which is forbidden.');
    const condition = site.get('if', 'draft-07');
    if (condition && !site.done) {
      const branch = site.get(
        this.check(condition, site.data, site.path, null, site.coverage) ? 'then' : 'else',
      );
      if (branch) this.mustMatch(site, branch);
    }
  }

  private checkAnyOf(site: Site, options: JsonAstNode[]): void {
    const lists: FailureList[] = [];
    let matched = false;
    for (const sub of options) {
      const list = site.out ? new FailureList(MAX_OPTION_ERRORS) : null;
      if (this.check(sub, site.data, site.path, list, site.coverage)) matched = true;
      else if (list) lists.push(list);
      // Coverage needs every option that matches; the result needs only one.
      if (matched && !site.coverage) return;
    }
    if (matched) return;
    site.coverageUnknown = true;
    const message = `Matches none of the ${plural(options.length, 'option', 'options')} in anyOf.`;
    site.fail('anyOf', message, { options: this.explain(options, lists) });
  }

  private checkOneOf(site: Site, options: JsonAstNode[]): void {
    const lists: FailureList[] = [];
    const matching: number[] = [];
    const winner = site.coverage ? new Coverage() : null;
    for (const [i, sub] of options.entries()) {
      if (!site.out && matching.length > 1) break;
      const list = site.out ? new FailureList(MAX_OPTION_ERRORS) : null;
      if (this.check(sub, site.data, site.path, list, winner)) matching.push(i + 1);
      else if (list) lists.push(list);
    }
    if (matching.length === 1) {
      if (winner) site.coverage?.add(winner);
      return;
    }
    site.coverageUnknown = true;
    const count = plural(options.length, 'option', 'options');
    if (matching.length > 1) {
      site.fail(
        'oneOf',
        `Matches ${matching.length} of the ${count} in oneOf (numbers ${matching.join(', ')}), but only one may match.`,
      );
    } else {
      const extra = { options: this.explain(options, lists) };
      site.fail('oneOf', `Matches none of the ${count} in oneOf.`, extra);
    }
  }

  private explain(options: JsonAstNode[], lists: FailureList[]): Failure['options'] {
    return lists.slice(0, MAX_OPTIONS_SHOWN).map((list, i) => {
      const option = options[i];
      return {
        rule: (option && this.doc.nodes.get(option)?.pointer) ?? '',
        errors: list.items,
      };
    });
  }

  // ---- objects ---------------------------------------------------------------------------------

  private checkObjectShape(site: Site): void {
    if (site.data.kind !== 'object') return;
    const present = propertiesOf(site.data);
    this.checkCount(site, 'Properties', present.size, ['property', 'properties']);
    for (const name of site.list('required') ?? []) {
      if (name.kind === 'string' && !present.has(name.value))
        site.fail('required', `Required property ${quote(name.value)} is missing.`);
    }
    for (const [keyword, since] of DEPENDENCIES) {
      const map = site.get(keyword, since);
      if (map?.kind !== 'object') continue;
      for (const [key, { value }] of propertiesOf(map)) {
        if (site.done) return;
        if (!present.has(key)) continue;
        if (value.kind !== 'array') {
          this.mustMatch(site, value);
          continue;
        }
        for (const name of value.items) {
          if (name.kind !== 'string' || present.has(name.value)) continue;
          const message = `Property ${quote(name.value)} is required because ${quote(key)} is present.`;
          site.fail(keyword, message);
        }
      }
    }
  }

  private checkProperties(site: Site, data: ObjectNode): void {
    const known = site.get('properties');
    const patterns = site.get('patternProperties');
    const rules: PropertyRules = {
      known: known?.kind === 'object' ? propertiesOf(known) : undefined,
      patterns:
        patterns?.kind === 'object'
          ? [...propertiesOf(patterns)].map(([p, s]) => [this.doc.pattern(p), s.value])
          : [],
      additional: site.get('additionalProperties'),
      names: site.get('propertyNames', 'draft-06'),
    };
    if (!rules.known && !rules.patterns.length && !rules.additional && !rules.names) return;
    for (const [key, property] of propertiesOf(data)) {
      this.checkProperty(site, rules, key, property);
      if (site.done) return;
    }
  }

  private checkProperty(site: Site, rules: PropertyRules, key: string, found: Property): void {
    const path: Path = { parent: site.path, key };
    if (rules.names) this.checkName(site, rules.names, path, key, found.offset);
    const schemas: JsonAstNode[] = [];
    const known = rules.known?.get(key);
    if (known) schemas.push(known.value);
    for (const [pattern, schema] of rules.patterns) if (pattern?.test(key)) schemas.push(schema);
    if (schemas.length === 0 && rules.additional) {
      if (rules.additional.kind === 'boolean' && !rules.additional.value) {
        this.refuseProperty(site, rules, path, key, found.offset);
        return;
      }
      schemas.push(rules.additional);
    }
    if (schemas.length > 0) site.coverage?.properties.add(key);
    for (const schema of schemas) {
      if (site.done) return;
      if (!this.check(schema, found.value, path, site.out, null)) site.valid = false;
    }
  }

  private checkName(site: Site, names: JsonAstNode, path: Path, key: string, offset: number): void {
    const list = site.out ? new FailureList(1) : null;
    if (this.check(names, { kind: 'string', value: key, raw: '', offset }, path, list, null))
      return;
    const why = list?.items[0]?.message ?? '';
    const message = `The property name ${quote(key)} is not allowed. ${why}`.trim();
    site.fail('propertyNames', message, { path, offset });
  }

  private refuseProperty(
    site: Site,
    rules: PropertyRules,
    path: Path,
    key: string,
    offset: number,
  ): void {
    site.coverage?.properties.add(key);
    const meant = closestName(key, rules.known?.keys() ?? []);
    const taken = meant && site.data.kind === 'object' && propertiesOf(site.data).has(meant);
    const hint = meant && !taken ? ` Did you mean ${quote(meant)}?` : '';
    site.fail('additionalProperties', `Property ${quote(key)} is not allowed here.${hint}`, {
      path,
      offset,
    });
  }

  // ---- arrays ----------------------------------------------------------------------------------

  private checkArrayShape(site: Site, data: ArrayNode): void {
    this.checkCount(site, 'Items', data.items.length, ['item', 'items']);
    const unique = site.get('uniqueItems');
    if (unique?.kind !== 'boolean' || !unique.value) return;
    const seen = new Map<string, number>();
    for (const [i, item] of data.items.entries()) {
      const key = valueKey(item);
      const first = seen.get(key);
      if (first === undefined) {
        seen.set(key, i);
        continue;
      }
      site.fail('uniqueItems', `Items must be unique, but this one is equal to item ${first}.`, {
        path: { parent: site.path, key: i },
        offset: item.offset,
      });
      if (site.done) return;
    }
  }

  private checkItems(site: Site, data: ArrayNode): void {
    const items = site.get('items');
    const older = site.draft !== '2020-12';
    const prefix = older
      ? items?.kind === 'array'
        ? items.items
        : []
      : (site.list('prefixItems') ?? []);
    const restKeyword = older && items?.kind === 'array' ? 'additionalItems' : 'items';
    const rest = site.get(restKeyword);
    if (site.coverage) {
      site.coverage.prefix = Math.max(site.coverage.prefix, prefix.length);
      if (rest) site.coverage.allItems = true;
    }
    for (let i = 0; i < data.items.length && !site.done; i++) {
      const item = data.items[i];
      const schema = prefix[i] ?? rest;
      if (!item || !schema) return;
      const path: Path = { parent: site.path, key: i };
      if (i >= prefix.length && schema.kind === 'boolean' && !schema.value) {
        const message = prefix.length
          ? `Only ${plural(prefix.length, 'item is', 'items are')} allowed here.`
          : 'No items are allowed here.';
        site.fail(restKeyword, message, { path, offset: item.offset });
      } else if (!this.check(schema, item, path, site.out, null)) {
        site.valid = false;
      }
    }
  }

  private checkContains(site: Site, data: ArrayNode): void {
    const contains = site.get('contains', 'draft-06');
    if (!contains) return;
    const min = site.count('minContains', '2019-09');
    const least = min ?? 1;
    const most = site.count('maxContains', '2019-09');
    let matches = 0;
    for (const [i, item] of data.items.entries()) {
      if (!this.check(contains, item, { parent: site.path, key: i }, null, null)) continue;
      matches++;
      if (site.draft === '2020-12') site.coverage?.items.add(i);
    }
    const found = `${plural(matches, 'item matches', 'items match')} the schema in "contains"`;
    if (matches < least)
      site.fail(
        min === undefined ? 'contains' : 'minContains',
        `${found}; at least ${least} must.`,
      );
    if (most !== undefined && matches > most)
      site.fail('maxContains', `${found}; at most ${most} may.`);
  }

  // ---- what nothing else has covered -----------------------------------------------------------

  private checkUnevaluated(site: Site): void {
    const { data, coverage } = site;
    if (!coverage) return;
    const properties = site.get('unevaluatedProperties', '2019-09');
    if (properties && data.kind === 'object') {
      for (const [key, { value, offset }] of propertiesOf(data)) {
        if (coverage.properties.has(key)) continue;
        coverage.properties.add(key);
        const label = `Property ${quote(key)}`;
        this.checkRest(site, 'unevaluatedProperties', properties, value, key, offset, label);
        if (site.done) return;
      }
    }
    const items = site.get('unevaluatedItems', '2019-09');
    if (items && data.kind === 'array' && !coverage.allItems) {
      for (const [i, item] of data.items.entries()) {
        if (i < coverage.prefix || coverage.items.has(i)) continue;
        this.checkRest(site, 'unevaluatedItems', items, item, i, item.offset, 'This item');
        if (site.done) return;
      }
      coverage.allItems = true;
    }
  }

  private checkRest(
    site: Site,
    keyword: string,
    schema: JsonAstNode,
    value: JsonAstNode,
    key: string | number,
    offset: number,
    label: string,
  ): void {
    const path: Path = { parent: site.path, key };
    if (schema.kind !== 'boolean') {
      if (!this.check(schema, value, path, site.out, null)) site.valid = false;
    } else if (!schema.value) {
      const message = `${label} is not allowed here: no part of the schema describes it.`;
      site.fail(keyword, message, { path, offset });
    }
  }
}

type ArrayNode = Extract<JsonAstNode, { kind: 'array' }>;

interface PropertyRules {
  known: Map<string, Property> | undefined;
  patterns: (readonly [RegExp | null, JsonAstNode])[];
  additional: JsonAstNode | undefined;
  names: JsonAstNode | undefined;
}

const COMBINING = ['allOf', 'anyOf', 'oneOf', 'not', 'if'];
const DEPENDENCIES: readonly (readonly [string, Draft])[] = [
  ['dependencies', 'draft-04'],
  ['dependentRequired', '2019-09'],
  ['dependentSchemas', '2019-09'],
];

function matchesType(type: JsonAstNode, data: JsonAstNode, draft: Draft): boolean {
  const names = type.kind === 'array' ? type.items : [type];
  return names.some((n) => {
    if (n.kind !== 'string') return false;
    if (n.value === data.kind) return true;
    if (n.value !== 'integer' || data.kind !== 'number') return false;
    // Draft 4 defines an integer as a number without a fraction part; later drafts accept 1.0.
    return draft === 'draft-04' ? /^-?\d+$/.test(data.raw) : isWhole(data.raw);
  });
}

// ---- entry points ------------------------------------------------------------------------------

function pathText(path: Path | null): string {
  const parts: string[] = [];
  for (let p = path; p; p = p.parent) {
    parts.push(
      typeof p.key === 'number'
        ? `[${p.key}]`
        : /^[A-Za-z_$][\w$]*$/.test(p.key)
          ? `.${p.key}`
          : `[${JSON.stringify(p.key)}]`,
    );
  }
  return `$${parts.reverse().join('')}`;
}

const SIDES = {
  schema: { code: 'SCHEMA_JSON_INVALID', label: 'Schema' },
  data: { code: 'DATA_JSON_INVALID', label: 'JSON' },
} as const;

function parseSide(text: string, side: Side, ctx?: EngineContext) {
  const parsed = parseJsonAst(
    text,
    { maxDepth: SCHEMA_MAX_DEPTH, maxNodes: SCHEMA_MAX_NODES },
    ctx,
  );
  const keepsCode = (code: string) => code === 'INPUT_TOO_DEEP' || code === 'INPUT_TOO_COMPLEX';
  const diagnostics = parsed.diagnostics.map((d): SidedDiagnostic => {
    const base = { ...d, side };
    if (d.severity === 'error')
      return {
        ...base,
        code: keepsCode(d.code) ? d.code : SIDES[side].code,
        message: `${SIDES[side].label}: ${d.message}`,
      };
    return d.code === 'JSON_DUPLICATE_KEY'
      ? {
          ...base,
          message: `${SIDES[side].label}: a property name occurs twice in one object. Only the last one is used.`,
        }
      : base;
  });
  return parsed.ok
    ? { ok: true as const, root: parsed.root, diagnostics }
    : { ok: false as const, diagnostics };
}

export function validateJsonSchema(
  schemaText: string,
  dataText: string,
  options: JsonSchemaOptions = {},
  ctx?: EngineContext,
): ValidationOutcome {
  const schema = parseSide(schemaText, 'schema', ctx);
  const data = parseSide(dataText, 'data', ctx);
  if (!schema.ok || !data.ok) {
    return {
      ok: false,
      problems: [...(schema.ok ? [] : schema.diagnostics), ...(data.ok ? [] : data.diagnostics)],
    };
  }

  const inSchema = (problems: SchemaDocument['problems']): SidedDiagnostic[] => {
    const places = locateAll(
      schemaText,
      problems.map((p) => p.offset),
    );
    return problems
      .map((p) => ({
        ...p,
        ...(places.get(p.offset) ?? { line: 1, column: 1 }),
        side: 'schema' as const,
      }))
      .sort((a, b) => a.offset - b.offset);
  };
  const stopped = (code: string, message: string, offset = 0): ValidationOutcome => ({
    ok: false,
    problems: inSchema([{ severity: 'error', code, message, offset }]),
  });

  try {
    const draft = options.draft && options.draft !== 'auto' ? options.draft : undefined;
    const doc = new SchemaDocument(schema.root, draft);
    if (doc.hasErrors) return { ok: false, problems: inSchema(doc.problems) };

    const failures = new FailureList(SCHEMA_MAX_ERRORS);
    const validator = new Validator(doc, options.formats !== false);
    const valid = validator.check(
      doc.root,
      data.root,
      null,
      failures,
      doc.usesUnevaluated ? new Coverage() : null,
    );

    const dataOffsets: number[] = [];
    const schemaOffsets: number[] = [];
    const collect = (list: Failure[]): void => {
      for (const f of list) {
        dataOffsets.push(f.dataOffset);
        schemaOffsets.push(f.schemaOffset);
        for (const o of f.options ?? []) collect(o.errors);
      }
    };
    collect(failures.items);
    const dataPlaces = locateAll(dataText, dataOffsets);
    const schemaPlaces = locateAll(schemaText, schemaOffsets);
    const start: Position = { offset: 0, line: 1, column: 1 };
    const finish = (list: Failure[]): ValidationError[] =>
      list.map((f) => ({
        path: pathText(f.path),
        message: f.message,
        keyword: f.keyword,
        data: dataPlaces.get(f.dataOffset) ?? start,
        rule: f.rule,
        schema: schemaPlaces.get(f.schemaOffset) ?? start,
        ...(f.options
          ? { options: f.options.map((o) => ({ rule: o.rule, errors: finish(o.errors) })) }
          : {}),
      }));

    const notes = [...schema.diagnostics, ...inSchema(doc.problems), ...data.diagnostics];
    if (failures.overflow) {
      notes.push({
        severity: 'warning',
        code: 'SCHEMA_ERRORS_TRUNCATED',
        message: `Only the first ${SCHEMA_MAX_ERRORS} errors are listed.`,
        ...start,
        side: 'data',
      });
    }
    return {
      ok: true,
      report: {
        valid,
        errors: finish(failures.items),
        truncated: failures.overflow,
        draft: doc.draft,
        draftSource: doc.draftSource,
        notes,
      },
    };
  } catch (error) {
    if (error instanceof ReferenceLoop) {
      return stopped(
        'SCHEMA_REF_LOOP',
        'This reference leads back to itself without moving on in the data, so checking would never end.',
        error.offset,
      );
    }
    if (error instanceof RangeError) {
      return stopped(
        'INPUT_TOO_COMPLEX',
        'The schema and the data are nested too deeply together to be checked.',
      );
    }
    throw error;
  }
}

/** Plain-text report, for copying and for the examples on the tool page. */
export function formatReport(report: ValidationReport): string {
  const source = {
    option: 'chosen in the options',
    $schema: 'from $schema',
    default: 'the schema names none',
  }[report.draftSource];
  const errors = `${report.errors.length}${report.truncated ? '+' : ''}`;
  const lines = [
    report.valid
      ? 'Valid: the JSON matches the schema.'
      : `Not valid: ${plural(errors, 'error', 'errors')}.`,
    `Version: ${draftName(report.draft)} (${source})`,
  ];
  const add = (e: ValidationError, label: string, indent: string): void => {
    lines.push(
      `${indent}${label}${e.path} (line ${e.data.line}, column ${e.data.column})`,
      `${indent}   ${e.message}`,
      `${indent}   Rule: ${e.rule}`,
    );
    e.options?.forEach((o) => {
      lines.push(`${indent}   Option ${o.rule}`);
      for (const inner of o.errors) add(inner, '- ', `${indent}   `);
    });
  };
  report.errors.forEach((e, i) => {
    lines.push('');
    add(e, `${i + 1}. `, '');
  });
  if (report.notes.length) lines.push('');
  for (const n of report.notes) {
    const place =
      n.code === 'SCHEMA_ERRORS_TRUNCATED'
        ? ''
        : ` (${n.side === 'schema' ? 'schema' : 'JSON'} line ${n.line}, column ${n.column})`;
    lines.push(`Note: ${n.message}${place}`);
  }
  return lines.join('\n');
}

const isDraft = (v: unknown): v is Draft => DRAFTS.includes(v as Draft);

/**
 * Worker and build-time entry. The input is `{"left": "<schema>", "right": "<data>"}`, the payload
 * of every compare tool. `output` is the text report; `data` holds the ValidationOutcome.
 */
export const engine: Engine<JsonSchemaOptions | undefined> = (
  input,
  options,
  ctx,
): EngineResult => {
  let pair: { left?: unknown; right?: unknown } | null;
  try {
    pair = JSON.parse(input) as typeof pair;
  } catch {
    pair = null;
  }
  if (typeof pair?.left !== 'string' || typeof pair.right !== 'string') {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'SCHEMA_JSON_INVALID',
          message: 'Expected a {"left": "<schema>", "right": "<data>"} payload.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  const outcome = validateJsonSchema(
    pair.left,
    pair.right,
    {
      draft: isDraft(options?.draft) ? options.draft : 'auto',
      formats: options?.formats !== false,
    },
    ctx,
  );
  return outcome.ok
    ? {
        ok: true,
        output: formatReport(outcome.report),
        data: outcome,
        diagnostics: outcome.report.notes,
      }
    : { ok: false, data: outcome, diagnostics: outcome.problems };
};
