/**
 * YAML 1.2 Core Schema formatter and prototype-safe YAML→JSON converter (`ADR-045`).
 */
import type { Diagnostic, EngineResult } from '../../workspace/contracts';
import {
  YAML_MAX_ALIAS_EXPANSIONS,
  YAML_MAX_EXPANDED_NODES,
  type YamlDocument,
  type YamlMapEntry,
  type YamlMapNode,
  type YamlNode,
  type YamlPos,
  type YamlScalarNode,
  type YamlSeqItem,
  type YamlSeqNode,
} from './parser';

export interface YamlFormatOptions {
  indent?: '2' | '4';
  preserveComments?: boolean;
}

export interface YamlToJsonOptions {
  indent?: '2' | '4' | 'minify';
  multiDocument?: 'array' | 'first';
}

/**
 * Rewrites a YAML Core decimal as an RFC 8259 number without changing its digits' value: drops a
 * leading "+", redundant leading zeros (012) and an empty fraction (5.), and adds a missing
 * integer part (.5).
 */
function toJsonNumber(raw: string): string {
  const m = /^([-+]?)([0-9]*)(?:\.([0-9]*))?([eE][-+]?[0-9]+)?$/.exec(raw);
  if (!m) return raw;
  const int = (m[2] ?? '').replace(/^0+(?=[0-9])/, '') || '0';
  return `${m[1] === '-' ? '-' : ''}${int}${m[3] ? `.${m[3]}` : ''}${m[4] ?? ''}`;
}

const singleQuoted = (text: string): string => `'${text.replace(/'/g, "''")}'`;

/** Tag and anchor, each followed by a space. */
function propsOf(node: YamlNode): string {
  return `${node.explicitTag ? `${node.explicitTag} ` : ''}${node.anchor ? `&${node.anchor} ` : ''}`;
}

/** A scalar on one line. Quoted values keep the exact text they were written with. */
function scalarText(node: YamlScalarNode): string {
  if (node.source !== undefined && !node.source.includes('\n')) return node.source;
  if (node.style === 'plain' && !node.value.includes('\n')) {
    if (node.raw !== '') return node.raw;
    return node.resolvedType === 'str' ? '""' : 'null';
  }
  if (node.style === 'single' && !node.value.includes('\n')) return singleQuoted(node.value);
  return JSON.stringify(node.value);
}

/** Inline form, used where YAML allows no block: a collection as a mapping key. */
function flowText(node: YamlNode): string {
  if (node.kind === 'alias') return `*${node.name} `;
  if (node.kind === 'scalar') {
    const text = scalarText(node);
    const unsafe = node.source === undefined && /[,[\]{}]/.test(text) && !text.startsWith('"');
    return `${propsOf(node)}${unsafe ? JSON.stringify(node.value) : text}`;
  }
  const inner =
    node.kind === 'seq'
      ? `[${node.items.map((i) => flowText(i.value)).join(', ')}]`
      : `{${node.entries.map((e) => `${flowText(e.key)}: ${flowText(e.value)}`).join(', ')}}`;
  return propsOf(node) + inner;
}

/** Comments inside a collection that is written on one line, where they have no place. */
function commentsWithin(node: YamlNode): string[] {
  const own = [
    ...(node.leadingComments ?? []),
    ...(node.inlineComment ? [node.inlineComment] : []),
  ];
  if (node.kind === 'scalar' || node.kind === 'alias') return own;
  const children =
    node.kind === 'seq'
      ? node.items.flatMap((i) => [...(i.leadingComments ?? []), ...commentsWithin(i.value)])
      : node.entries.flatMap((e) => [
          ...(e.leadingComments ?? []),
          ...commentsWithin(e.key),
          ...commentsWithin(e.value),
        ]);
  return [...own, ...children, ...(node.trailingComments ?? [])];
}

class YamlWriter {
  private readonly lines: string[] = [];

  constructor(
    private readonly unit: string,
    private readonly comments: boolean,
  ) {}

  toString(): string {
    return this.lines.length > 0 ? `${this.lines.join('\n')}\n` : '';
  }

  push(line: string): void {
    this.lines.push(line);
  }

  pushComments(comments: readonly string[] | undefined, pad: string): void {
    if (this.comments) for (const c of comments ?? []) this.lines.push(`${pad}${c}`);
  }

  inlineComment(node: YamlNode): string {
    return this.comments && node.inlineComment ? ` ${node.inlineComment}` : '';
  }

  /** Writes `<head> <value>`; a non-empty collection goes below the head at `childPad`. */
  value(head: string, node: YamlNode, childPad: string): void {
    const comment = this.inlineComment(node);
    const lead = head === '' ? '' : `${head} `;
    if (node.kind === 'alias') {
      this.push(`${lead}*${node.name}${comment}`);
    } else if (node.kind === 'scalar') {
      this.scalar(lead, node, comment, childPad);
    } else if (isEmptyCollection(node)) {
      this.push(`${lead}${propsOf(node)}${node.kind === 'seq' ? '[]' : '{}'}${comment}`);
    } else {
      const line = `${lead}${propsOf(node)}`.trimEnd() + comment;
      if (line !== '') this.push(line);
      this.collection(node, childPad);
    }
  }

  private scalar(lead: string, node: YamlScalarNode, comment: string, childPad: string): void {
    const { block } = node;
    // An explicit indentation number is needed when the text itself starts with a space.
    const indented = /^[ \t]/.test(block?.lines.find((l) => l !== '') ?? '');
    if (!block || (lead === '' && indented)) {
      this.push(`${lead}${propsOf(node)}${scalarText(node)}${comment}`);
      return;
    }
    const marker = node.style === 'literal' ? '|' : '>';
    const digit = indented ? String(this.unit.length) : '';
    this.push(`${lead}${propsOf(node)}${marker}${digit}${block.chomp}${comment}`);
    for (const l of block.lines) this.push(l === '' ? '' : `${childPad}${l}`);
  }

  collection(node: YamlSeqNode | YamlMapNode, pad: string): void {
    this.pushComments(node.leadingComments, pad);
    if (node.kind === 'seq') {
      for (const item of node.items) this.item(item, pad);
    } else {
      for (const entry of node.entries) this.entry(entry, pad);
    }
    this.pushComments(node.trailingComments, pad);
  }

  private entry(entry: YamlMapEntry, pad: string): void {
    this.pushComments(entry.leadingComments, pad);
    if (isOneLine(entry.value)) this.pushComments(entry.value.leadingComments, pad);
    const { key: k } = entry;
    this.pushComments(
      k.kind === 'seq' || k.kind === 'map' ? commentsWithin(k) : k.leadingComments,
      pad,
    );
    const key = k.kind === 'scalar' ? propsOf(k) + scalarText(k) : flowText(k);
    this.value(`${pad}${key}:`, entry.value, pad + this.unit);
  }

  private item(item: YamlSeqItem, pad: string): void {
    const { value } = item;
    this.pushComments(item.leadingComments, pad);
    if (isOneLine(value)) this.pushComments(value.leadingComments, pad);
    // `- key: value`: the other keys line up with the first one, whatever the indent setting.
    const itemPad = `${pad}  `;
    const compact =
      value.kind === 'map' &&
      !isEmptyCollection(value) &&
      !propsOf(value) &&
      !(this.comments && startsWithComment(value));
    if (compact) {
      const at = this.lines.length;
      this.collection(value, itemPad);
      this.lines[at] = `${pad}- ${(this.lines[at] ?? '').slice(itemPad.length)}`;
      return;
    }
    this.value(`${pad}-`, value, value.kind === 'map' ? itemPad : pad + this.unit);
  }
}

function isEmptyCollection(node: YamlNode): boolean {
  return (
    (node.kind === 'seq' && node.items.length === 0) ||
    (node.kind === 'map' && node.entries.length === 0)
  );
}

/** Values written on the line of their key; comments above them move above the key. */
function isOneLine(node: YamlNode | undefined): boolean {
  return !!node && (node.kind === 'scalar' || node.kind === 'alias' || isEmptyCollection(node));
}

/** True when a comment has to be written before the first key of a mapping. */
function startsWithComment(node: YamlMapNode): boolean {
  const first = node.entries[0];
  return Boolean(
    node.inlineComment ||
    node.leadingComments ||
    first?.leadingComments ||
    first?.key.leadingComments ||
    (isOneLine(first?.value) && first?.value.leadingComments),
  );
}

export function formatYamlDocuments(
  docs: readonly YamlDocument[],
  options: YamlFormatOptions = {},
): string {
  const out = new YamlWriter(
    options.indent === '4' ? '    ' : '  ',
    options.preserveComments !== false,
  );

  for (const d of docs) {
    const { root } = d;
    out.pushComments(d.leadingComments, '');
    for (const directive of d.directives) out.push(directive);
    if (d.explicitStart || docs.length > 1) {
      const comment = options.preserveComments !== false ? d.startComment : undefined;
      out.push(comment ? `--- ${comment}` : '---');
    }
    if (isOneLine(root)) out.pushComments(root.leadingComments, '');
    // A file with only comments has no value to write.
    const isBlank = root.kind === 'scalar' && root.style === 'plain' && root.raw === '';
    if (!isBlank || propsOf(root) || docs.length > 1 || d.explicitStart) {
      out.value('', root, isOneLine(root) ? '  ' : '');
    }
    out.pushComments(d.endComments, '');
    if (d.explicitEnd) out.push('...');
    out.pushComments(d.trailingComments, '');
  }
  return out.toString();
}

/** Verifies anchor/alias references are non-cyclic, defined, and within the expansion cap before formatting. */
export function verifyYamlAliasSafety(docs: readonly YamlDocument[]): Diagnostic | null {
  for (const doc of docs) {
    const anchors = new Map<string, YamlNode>();
    const active = new Set<string>();
    let aliasVisits = 0;
    let totalVisited = 0;

    const walk = (node: YamlNode): Diagnostic | null => {
      totalVisited++;
      if (totalVisited > YAML_MAX_EXPANDED_NODES) {
        return {
          severity: 'error',
          code: 'YAML_ALIAS_LIMIT_EXCEEDED',
          message: `With all aliases written out, the document has more than ${YAML_MAX_EXPANDED_NODES.toLocaleString('en-US')} values.`,
          line: node.pos.line,
          column: node.pos.column,
          offset: node.pos.offset,
        };
      }
      if (node.kind !== 'alias' && node.anchor) {
        anchors.set(node.anchor, node);
      }
      if (node.kind === 'alias') {
        aliasVisits++;
        if (aliasVisits > YAML_MAX_ALIAS_EXPANSIONS) {
          return {
            severity: 'error',
            code: 'YAML_ALIAS_LIMIT_EXCEEDED',
            message: `The document uses aliases more than ${YAML_MAX_ALIAS_EXPANSIONS} times.`,
            line: node.pos.line,
            column: node.pos.column,
            offset: node.pos.offset,
          };
        }
        if (active.has(node.name)) {
          return {
            severity: 'error',
            code: 'YAML_CIRCULAR_ALIAS',
            message: `The alias "*${node.name}" contains itself.`,
            line: node.pos.line,
            column: node.pos.column,
            offset: node.pos.offset,
          };
        }
        const target = anchors.get(node.name);
        if (!target) {
          return {
            severity: 'error',
            code: 'YAML_UNKNOWN_ALIAS',
            message: `The alias "*${node.name}" has no matching "&${node.name}" before it.`,
            line: node.pos.line,
            column: node.pos.column,
            offset: node.pos.offset,
          };
        }
        active.add(node.name);
        const subErr = walk(target);
        active.delete(node.name);
        return subErr;
      }
      if (node.kind === 'seq') {
        for (const item of node.items) {
          const e = walk(item.value);
          if (e) return e;
        }
      } else if (node.kind === 'map') {
        for (const entry of node.entries) {
          const ke = walk(entry.key);
          if (ke) return ke;
          const ve = walk(entry.value);
          if (ve) return ve;
        }
      }
      return null;
    };

    const err = walk(doc.root);
    if (err) return err;
  }
  return null;
}

// ---- YAML -> JSON resolution + prototype-safe JSON emitter ------------------------------------

type JsonEntryVal =
  | { kind: 'null' }
  | { kind: 'bool'; value: boolean }
  | { kind: 'raw-number'; raw: string }
  | { kind: 'string'; value: string }
  | { kind: 'array'; items: JsonEntryVal[] }
  | { kind: 'object'; entries: { key: string; value: JsonEntryVal }[] };

function serializeJsonVal(val: JsonEntryVal, indentUnit: string | null, depth: number): string {
  switch (val.kind) {
    case 'null':
      return 'null';
    case 'bool':
      return val.value ? 'true' : 'false';
    case 'raw-number':
      return val.raw;
    case 'string':
      return JSON.stringify(val.value);
    case 'array': {
      if (val.items.length === 0) return '[]';
      if (indentUnit === null) {
        return `[${val.items.map((x) => serializeJsonVal(x, null, 0)).join(',')}]`;
      }
      const nextPad = indentUnit.repeat(depth + 1);
      const pad = indentUnit.repeat(depth);
      return `[\n${val.items.map((x) => `${nextPad}${serializeJsonVal(x, indentUnit, depth + 1)}`).join(',\n')}\n${pad}]`;
    }
    case 'object': {
      if (val.entries.length === 0) return '{}';
      if (indentUnit === null) {
        return `{${val.entries.map((e) => `${JSON.stringify(e.key)}:${serializeJsonVal(e.value, null, 0)}`).join(',')}}`;
      }
      const nextPad = indentUnit.repeat(depth + 1);
      const pad = indentUnit.repeat(depth);
      return `{\n${val.entries.map((e) => `${nextPad}${JSON.stringify(e.key)}: ${serializeJsonVal(e.value, indentUnit, depth + 1)}`).join(',\n')}\n${pad}}`;
    }
  }
}

export function convertYamlDocsToJson(
  docs: readonly YamlDocument[],
  options: YamlToJsonOptions = {},
  initialWarnings: readonly Diagnostic[] = [],
): EngineResult {
  const indentUnit = options.indent === 'minify' ? null : options.indent === '4' ? '    ' : '  ';
  const multiMode = options.multiDocument ?? 'array';
  const diagnostics: Diagnostic[] = [...initialWarnings];

  let aliasExpansions = 0;
  let expandedNodes = 0;

  const fail = (pos: YamlPos, code: string, message: string): EngineResult => ({
    ok: false,
    diagnostics: [
      { severity: 'error', code, message, line: pos.line, column: pos.column, offset: pos.offset },
    ],
  });

  function resolveDoc(
    doc: YamlDocument,
  ): { ok: true; value: JsonEntryVal } | { ok: false; res: EngineResult } {
    const anchors = new Map<string, YamlNode>();
    const activeAliases = new Set<string>();

    function collectAndResolve(node: YamlNode): JsonEntryVal {
      expandedNodes++;
      if (expandedNodes > YAML_MAX_EXPANDED_NODES) {
        throw {
          pos: node.pos,
          code: 'YAML_ALIAS_LIMIT_EXCEEDED',
          message: `With all aliases written out, the document has more than ${YAML_MAX_EXPANDED_NODES.toLocaleString('en-US')} values.`,
        };
      }

      if (node.kind !== 'alias' && node.anchor) {
        anchors.set(node.anchor, node);
      }

      if (node.kind === 'alias') {
        aliasExpansions++;
        if (aliasExpansions > YAML_MAX_ALIAS_EXPANSIONS) {
          throw {
            pos: node.pos,
            code: 'YAML_ALIAS_LIMIT_EXCEEDED',
            message: `The document uses aliases more than ${YAML_MAX_ALIAS_EXPANSIONS} times.`,
          };
        }
        if (activeAliases.has(node.name)) {
          throw {
            pos: node.pos,
            code: 'YAML_CIRCULAR_ALIAS',
            message: `The alias "*${node.name}" contains itself, so it would never end in JSON.`,
          };
        }
        const target = anchors.get(node.name);
        if (!target) {
          throw {
            pos: node.pos,
            code: 'YAML_UNKNOWN_ALIAS',
            message: `The alias "*${node.name}" has no matching "&${node.name}" before it.`,
          };
        }
        activeAliases.add(node.name);
        try {
          return collectAndResolve(target);
        } finally {
          activeAliases.delete(node.name);
        }
      }

      if (node.kind === 'scalar') {
        switch (node.resolvedType) {
          case 'null':
            return { kind: 'null' };
          case 'bool': {
            const lower = node.value.toLowerCase();
            return { kind: 'bool', value: lower === 'true' };
          }
          case 'int': {
            const raw = node.value;
            if (raw.startsWith('0x') || raw.startsWith('0o')) {
              return { kind: 'raw-number', raw: BigInt(raw).toString(10) };
            }
            return { kind: 'raw-number', raw: toJsonNumber(raw) };
          }
          case 'float': {
            const lower = node.value.toLowerCase();
            if (lower === '.inf' || lower === '+.inf' || lower === '-.inf' || lower === '.nan') {
              diagnostics.push({
                severity: 'warning',
                code: 'YAML_NON_FINITE_NUMBER',
                message: `JSON has no "${node.value}", so it became null.`,
                line: node.pos.line,
                column: node.pos.column,
                offset: node.pos.offset,
              });
              return { kind: 'null' };
            }
            return { kind: 'raw-number', raw: toJsonNumber(node.value) };
          }
          case 'str':
          default:
            return { kind: 'string', value: node.value };
        }
      }

      if (node.kind === 'seq') {
        const items = (node as YamlSeqNode).items.map((i) => collectAndResolve(i.value));
        return { kind: 'array', items };
      }

      // Map: handle prototype keys safely & stringify non-string keys with explicit warning
      const mapNode = node as YamlMapNode;
      const entries: { key: string; value: JsonEntryVal }[] = [];
      const keyIdx = new Map<string, number>();

      const putEntry = (k: string, v: JsonEntryVal) => {
        const existing = keyIdx.get(k);
        if (existing !== undefined) {
          entries[existing] = { key: k, value: v };
        } else {
          keyIdx.set(k, entries.length);
          entries.push({ key: k, value: v });
        }
      };

      for (const entry of mapNode.entries) {
        // An alias used as a key stands for its value.
        const aliased = entry.key.kind === 'alias' ? anchors.get(entry.key.name) : undefined;
        const kNode = aliased?.kind === 'scalar' ? aliased : entry.key;
        if (kNode.kind === 'scalar' && kNode.anchor) anchors.set(kNode.anchor, kNode);
        let keyStr: string;
        let nonString = false;

        if (kNode.kind === 'scalar') {
          if (kNode.resolvedType === 'str') {
            keyStr = kNode.value;
          } else {
            nonString = true;
            keyStr = kNode.resolvedType === 'null' && kNode.raw === '' ? '' : kNode.value;
          }
        } else {
          nonString = true;
          const resolvedKey = collectAndResolve(kNode);
          keyStr = serializeJsonVal(resolvedKey, null, 0);
        }

        if (nonString) {
          diagnostics.push({
            severity: 'warning',
            code: 'YAML_NON_STRING_KEY',
            message: `The key ${keyStr} is not text in YAML. JSON allows only text, so it became "${keyStr}".`,
            line: entry.pos.line,
            column: entry.pos.column,
            offset: entry.pos.offset,
          });
        }

        // YAML merge key (`<<`)
        if (kNode.kind === 'scalar' && kNode.style === 'plain' && kNode.value === '<<') {
          const merged = collectAndResolve(entry.value);
          if (merged.kind === 'object') {
            for (const me of merged.entries) {
              if (!keyIdx.has(me.key)) putEntry(me.key, me.value);
            }
            continue;
          }
          if (merged.kind === 'array') {
            for (const item of merged.items) {
              if (item.kind === 'object') {
                for (const me of item.entries) {
                  if (!keyIdx.has(me.key)) putEntry(me.key, me.value);
                }
              }
            }
            continue;
          }
        }

        const val = collectAndResolve(entry.value);
        putEntry(keyStr, val);
      }

      return { kind: 'object', entries };
    }

    try {
      return { ok: true, value: collectAndResolve(doc.root) };
    } catch (err) {
      if (err && typeof err === 'object' && 'code' in err && 'message' in err && 'pos' in err) {
        const e = err as { pos: YamlPos; code: string; message: string };
        return { ok: false, res: fail(e.pos, e.code, e.message) };
      }
      throw err;
    }
  }

  let rootJson: JsonEntryVal;
  if (docs.length === 1 || multiMode === 'first') {
    const first = docs[0];
    if (!first) {
      return { ok: true, output: 'null', diagnostics };
    }
    if (docs.length > 1 && multiMode === 'first') {
      diagnostics.push({
        severity: 'warning',
        code: 'YAML_EXTRA_DOCUMENTS_IGNORED',
        message: `The input has ${docs.length} documents. Only the first one was converted.`,
        line: 1,
        column: 1,
        offset: 0,
      });
    }
    const r = resolveDoc(first);
    if (!r.ok) return r.res;
    rootJson = r.value;
  } else {
    const arr: JsonEntryVal[] = [];
    for (const d of docs) {
      const r = resolveDoc(d);
      if (!r.ok) return r.res;
      arr.push(r.value);
    }
    rootJson = { kind: 'array', items: arr };
  }

  return {
    ok: true,
    output: serializeJsonVal(rootJson, indentUnit, 0),
    diagnostics,
  };
}
