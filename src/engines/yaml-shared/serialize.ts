/**
 * YAML 1.2 Core Schema formatter and prototype-safe YAML→JSON converter (`ADR-045`).
 */
import type { Diagnostic, EngineResult } from '../../workspace/contracts';
import {
  YAML_MAX_ALIAS_EXPANSIONS,
  YAML_MAX_EXPANDED_NODES,
  type YamlDocument,
  type YamlMapNode,
  type YamlNode,
  type YamlPos,
  type YamlScalarNode,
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

const CORE_AMBIGUOUS_PLAIN_RE =
  /^(?:null|Null|NULL|~|true|True|TRUE|false|False|FALSE|[-+]?[0-9]+|0o[0-7]+|0x[0-9a-fA-F]+|[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+)?|\.?inf|[+-]\.inf|\.nan)$/i;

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

function needsQuotesForScalar(node: YamlScalarNode): boolean {
  const v = node.value;
  if (node.resolvedType === 'str' && node.style !== 'plain') {
    // Keep quoted if empty, looks like bool/null/number in Core or 1.1, or contains unsafe YAML chars
    if (
      v === '' ||
      CORE_AMBIGUOUS_PLAIN_RE.test(v) ||
      /^(?:yes|no|on|off|y|n)$/i.test(v) ||
      /[:#[\]{}&*!|>'%@`?]/.test(v) ||
      /^\s|\s$/.test(v) ||
      v.includes('\n')
    ) {
      return true;
    }
    return false;
  }
  return false;
}

function formatScalarText(node: YamlScalarNode, indentStr: string): string {
  const props = `${node.explicitTag ? `${node.explicitTag} ` : ''}${node.anchor ? `&${node.anchor} ` : ''}`;

  if (node.resolvedType !== 'str') {
    if (node.raw === '') return `${props}null`;
    return `${props}${node.raw}`;
  }

  if (node.style === 'literal' || node.style === 'folded') {
    const bodyLines = node.value.split('\n');
    if (bodyLines.length > 1 || node.value.includes('\n')) {
      const hasTrailing = node.value.endsWith('\n');
      const lines = hasTrailing ? bodyLines.slice(0, -1) : bodyLines;
      const chomp = hasTrailing ? '' : '-';
      const header = node.style === 'literal' ? `|${chomp}` : `>${chomp}`;
      return `${props}${header}\n${lines.map((l) => (l === '' ? '' : `${indentStr}${l}`)).join('\n')}`;
    }
  }

  const hasControl = (() => {
    for (let i = 0; i < node.value.length; i++) {
      const c = node.value.charCodeAt(i);
      if (c < 0x20 || c === 0x7f) return true;
    }
    return false;
  })();

  if (node.value.includes('\n') || node.style === 'double' || hasControl) {
    return `${props}${JSON.stringify(node.value)}`;
  }

  if (node.style === 'single' || needsQuotesForScalar(node)) {
    return `${props}'${node.value.replace(/'/g, "''")}'`;
  }

  if (node.value === '') return `${props}""`;
  return `${props}${node.value}`;
}

function formatMapKey(node: YamlNode): string {
  if (node.kind === 'scalar') {
    if (
      node.resolvedType === 'str' &&
      (node.style !== 'plain' || node.value === '' || /[:#\n]/.test(node.value))
    ) {
      return `'${node.value.replace(/'/g, "''")}'`;
    }
    return node.raw === '' ? '""' : node.raw;
  }
  if (node.kind === 'alias') return `*${node.name}`;
  return JSON.stringify(scalarizeCollectionPreview(node));
}

function scalarizeCollectionPreview(node: YamlNode): string {
  if (node.kind === 'scalar') return node.value;
  if (node.kind === 'alias') return `*${node.name}`;
  if (node.kind === 'seq')
    return `[${node.items.map((i) => scalarizeCollectionPreview(i.value)).join(', ')}]`;
  return `{${node.entries.map((e) => `${scalarizeCollectionPreview(e.key)}: ${scalarizeCollectionPreview(e.value)}`).join(', ')}}`;
}

function formatNode(
  node: YamlNode,
  depth: number,
  indentUnit: string,
  preserveComments: boolean,
): string {
  const pad = indentUnit.repeat(depth);
  const props = `${node.explicitTag ? `${node.explicitTag} ` : ''}${node.anchor ? `&${node.anchor}` : ''}`;
  const inlineC = preserveComments && node.inlineComment ? ` ${node.inlineComment}` : '';

  if (node.kind === 'alias') {
    return `*${node.name}${inlineC}`;
  }
  if (node.kind === 'scalar') {
    return `${formatScalarText(node, indentUnit.repeat(depth + 1))}${inlineC}`;
  }

  if (node.kind === 'seq') {
    if (node.items.length === 0) {
      return `${props ? `${props} ` : ''}[]${inlineC}`;
    }
    const lines: string[] = [];
    for (const item of node.items) {
      if (preserveComments && item.leadingComments) {
        for (const c of item.leadingComments) lines.push(`${pad}${c}`);
      }
      const val = item.value;
      if (
        val.kind === 'scalar' ||
        val.kind === 'alias' ||
        (val.kind === 'seq' && val.items.length === 0) ||
        (val.kind === 'map' && val.entries.length === 0)
      ) {
        lines.push(`${pad}- ${formatNode(val, depth + 1, indentUnit, preserveComments)}`);
      } else if (val.kind === 'map') {
        const firstEntry = val.entries[0];
        const restEntries = val.entries.slice(1);
        const headLine = firstEntry
          ? `${pad}- ${formatMapEntryInline(firstEntry.key, firstEntry.value, depth + 1, indentUnit, preserveComments)}`
          : `${pad}- {}`;
        lines.push(headLine);
        for (const e of restEntries) {
          if (preserveComments && e.leadingComments) {
            for (const c of e.leadingComments) lines.push(`${indentUnit.repeat(depth + 1)}${c}`);
          }
          lines.push(
            `${indentUnit.repeat(depth + 1)}${formatMapEntryInline(e.key, e.value, depth + 1, indentUnit, preserveComments)}`,
          );
        }
      } else {
        lines.push(`${pad}-`);
        lines.push(formatNode(val, depth + 1, indentUnit, preserveComments));
      }
    }
    return lines.join('\n');
  }

  // map
  if (node.entries.length === 0) {
    return `${props ? `${props} ` : ''}{}${inlineC}`;
  }
  const lines: string[] = [];
  for (const e of node.entries) {
    if (preserveComments && e.leadingComments) {
      for (const c of e.leadingComments) lines.push(`${pad}${c}`);
    }
    lines.push(
      `${pad}${formatMapEntryInline(e.key, e.value, depth, indentUnit, preserveComments)}`,
    );
  }
  return lines.join('\n');
}

function formatMapEntryInline(
  key: YamlNode,
  val: YamlNode,
  depth: number,
  indentUnit: string,
  preserveComments: boolean,
): string {
  const keyText = formatMapKey(key);
  const valProps = `${val.explicitTag ? `${val.explicitTag} ` : ''}${val.anchor ? `&${val.anchor}` : ''}`;

  if (
    val.kind === 'scalar' ||
    val.kind === 'alias' ||
    (val.kind === 'seq' && val.items.length === 0) ||
    (val.kind === 'map' && val.entries.length === 0)
  ) {
    return `${keyText}: ${formatNode(val, depth + 1, indentUnit, preserveComments)}`;
  }

  const headComment = preserveComments && val.inlineComment ? ` ${val.inlineComment}` : '';
  const body = formatNode(val, depth + 1, indentUnit, preserveComments);
  return `${keyText}:${valProps ? ` ${valProps}` : ''}${headComment}\n${body}`;
}

export function formatYamlDocuments(
  docs: readonly YamlDocument[],
  options: YamlFormatOptions = {},
): string {
  const indentUnit = options.indent === '4' ? '    ' : '  ';
  const preserveComments = options.preserveComments !== false;
  const multi = docs.length > 1;
  const chunks: string[] = [];

  for (let i = 0; i < docs.length; i++) {
    const d = docs[i];
    if (!d) continue;
    const lines: string[] = [];
    if (preserveComments) {
      for (const c of d.leadingComments) lines.push(c);
    }
    if (d.explicitStart || (multi && i > 0) || (multi && i === 0)) {
      lines.push('---');
    }
    if (preserveComments && d.root.leadingComments) {
      for (const c of d.root.leadingComments) lines.push(c);
    }
    if (
      d.root.kind === 'scalar' &&
      d.root.style === 'plain' &&
      d.root.raw === '' &&
      docs.length === 1 &&
      !d.explicitStart
    ) {
      // Preserve comment-only files cleanly
    } else {
      const rootProps =
        (d.root.kind === 'seq' || d.root.kind === 'map') && d.root.anchor
          ? `&${d.root.anchor}\n`
          : '';
      lines.push(`${rootProps}${formatNode(d.root, 0, indentUnit, preserveComments)}`);
    }
    if (d.explicitEnd) lines.push('...');
    if (preserveComments) {
      for (const c of d.trailingComments) lines.push(c);
    }
    chunks.push(lines.join('\n'));
  }

  return chunks.join('\n');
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
          message: `Expanded YAML graph exceeds ${YAML_MAX_EXPANDED_NODES.toLocaleString('en-US')} nodes (alias bomb containment).`,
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
            message: `YAML alias expansion count exceeds ${YAML_MAX_ALIAS_EXPANSIONS} references.`,
            line: node.pos.line,
            column: node.pos.column,
            offset: node.pos.offset,
          };
        }
        if (active.has(node.name)) {
          return {
            severity: 'error',
            code: 'YAML_CIRCULAR_ALIAS',
            message: `Circular YAML alias reference "*${node.name}".`,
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
            message: `Undefined YAML alias "*${node.name}".`,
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
          message: `Expanded YAML output exceeds ${YAML_MAX_EXPANDED_NODES.toLocaleString('en-US')} nodes (possible alias bomb).`,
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
            message: `YAML alias expansion count exceeds ${YAML_MAX_ALIAS_EXPANSIONS} references (alias bomb containment).`,
          };
        }
        if (activeAliases.has(node.name)) {
          throw {
            pos: node.pos,
            code: 'YAML_CIRCULAR_ALIAS',
            message: `Circular YAML alias reference "*${node.name}" cannot be serialized to JSON.`,
          };
        }
        const target = anchors.get(node.name);
        if (!target) {
          throw {
            pos: node.pos,
            code: 'YAML_UNKNOWN_ALIAS',
            message: `Undefined YAML alias "*${node.name}".`,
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
                message: `YAML special float "${node.value}" converted to JSON null (RFC 8259 disallows Infinity/NaN).`,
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
        const kNode = entry.key;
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
            message: `Non-string YAML key coerced to JSON string "${keyStr}".`,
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
        message: `Input contains ${docs.length} YAML documents; converting the first document only.`,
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
