/**
 * Zero-dependency in-house YAML 1.2 Core Schema CST parser (`ADR-045`).
 * - Supports comments, multi-document streams (`---` / `...`), block mappings & sequences,
 *   flow collections (`{...}`, `[...]`), single/double quoted & block scalars (`|`, `>`),
 *   anchors (`&a`) & bounded alias resolution (`*a` capped at `YAML_MAX_ALIAS_EXPANSIONS`),
 *   non-string / explicit (`?`) keys with warnings, and prototype-safe key representation.
 * - Rejects tabs in indentation, unclosed quotes/flow brackets, custom/unsafe tags,
 *   undefined/cyclic aliases, and alias bombs deterministically with exact line/col/offset.
 */
import type { Diagnostic, EngineContext } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';

export const YAML_HARD_BYTES = 2 * 1024 * 1024;
export const YAML_MAX_DEPTH = 250;
export const YAML_MAX_NODES = 100_000;
export const YAML_MAX_ALIAS_EXPANSIONS = 100;
export const YAML_MAX_EXPANDED_NODES = 200_000;

export type ScalarStyle = 'plain' | 'single' | 'double' | 'literal' | 'folded';

export type YamlScalarTag = 'null' | 'bool' | 'int' | 'float' | 'str';

export interface YamlPos {
  line: number;
  column: number;
  offset: number;
}

export interface YamlBaseNode {
  pos: YamlPos;
  anchor?: string;
  explicitTag?: string;
  leadingComments?: string[];
  inlineComment?: string;
}

export interface YamlScalarNode extends YamlBaseNode {
  kind: 'scalar';
  raw: string;
  value: string;
  style: ScalarStyle;
  resolvedType: YamlScalarTag;
}

export interface YamlAliasNode extends YamlBaseNode {
  kind: 'alias';
  name: string;
}

export interface YamlSeqItem {
  value: YamlNode;
  leadingComments?: string[];
  pos: YamlPos;
}

export interface YamlSeqNode extends YamlBaseNode {
  kind: 'seq';
  flow: boolean;
  items: YamlSeqItem[];
}

export interface YamlMapEntry {
  key: YamlNode;
  value: YamlNode;
  leadingComments?: string[];
  pos: YamlPos;
}

export interface YamlMapNode extends YamlBaseNode {
  kind: 'map';
  flow: boolean;
  entries: YamlMapEntry[];
}

export type YamlNode = YamlScalarNode | YamlAliasNode | YamlSeqNode | YamlMapNode;

export interface YamlDocument {
  explicitStart: boolean;
  explicitEnd: boolean;
  leadingComments: string[];
  trailingComments: string[];
  root: YamlNode;
}

export interface YamlParseSuccess {
  ok: true;
  documents: YamlDocument[];
  diagnostics: Diagnostic[];
}

export interface YamlParseError {
  ok: false;
  diagnostics: Diagnostic[];
}

const ALLOWED_CORE_TAGS = new Set([
  '!!null',
  '!!bool',
  '!!int',
  '!!float',
  '!!str',
  '!!seq',
  '!!map',
  'tag:yaml.org,2002:null',
  'tag:yaml.org,2002:bool',
  'tag:yaml.org,2002:int',
  'tag:yaml.org,2002:float',
  'tag:yaml.org,2002:str',
  'tag:yaml.org,2002:seq',
  'tag:yaml.org,2002:map',
]);

const INT_DEC_RE = /^[-+]?[0-9]+$/;
const INT_OCT_RE = /^0o[0-7]+$/;
const INT_HEX_RE = /^0x[0-9a-fA-F]+$/;
const FLOAT_RE = /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+)?$/;

export function resolveCoreScalarTag(
  raw: string,
  style: ScalarStyle,
  explicitTag?: string,
): YamlScalarTag {
  if (explicitTag) {
    if (explicitTag === '!!null' || explicitTag === 'tag:yaml.org,2002:null') return 'null';
    if (explicitTag === '!!bool' || explicitTag === 'tag:yaml.org,2002:bool') return 'bool';
    if (explicitTag === '!!int' || explicitTag === 'tag:yaml.org,2002:int') return 'int';
    if (explicitTag === '!!float' || explicitTag === 'tag:yaml.org,2002:float') return 'float';
    return 'str';
  }
  if (style !== 'plain') return 'str';
  if (raw === '' || raw === '~' || raw === 'null' || raw === 'Null' || raw === 'NULL') {
    return 'null';
  }
  if (
    raw === 'true' ||
    raw === 'True' ||
    raw === 'TRUE' ||
    raw === 'false' ||
    raw === 'False' ||
    raw === 'FALSE'
  ) {
    return 'bool';
  }
  if (INT_DEC_RE.test(raw) || INT_OCT_RE.test(raw) || INT_HEX_RE.test(raw)) {
    return 'int';
  }
  const lower = raw.toLowerCase();
  if (
    lower === '.inf' ||
    lower === '+.inf' ||
    lower === '-.inf' ||
    lower === '.nan' ||
    FLOAT_RE.test(raw)
  ) {
    return 'float';
  }
  return 'str';
}

interface RawLine {
  lineNo: number;
  offset: number;
  raw: string;
}

function splitPhysicalLines(input: string): RawLine[] {
  const out: RawLine[] = [];
  let lineNo = 1;
  let i = 0;
  const n = input.length;
  // Strip UTF-8 BOM if present at byte 0
  if (input.charCodeAt(0) === 0xfeff) i = 1;
  let start = i;
  while (i < n) {
    const ch = input.charCodeAt(i);
    if (ch === 0x0d || ch === 0x0a) {
      out.push({ lineNo, offset: start, raw: input.slice(start, i) });
      if (ch === 0x0d && input.charCodeAt(i + 1) === 0x0a) i++;
      i++;
      lineNo++;
      start = i;
    } else {
      i++;
    }
  }
  if (start <= n) {
    out.push({ lineNo, offset: start, raw: input.slice(start) });
  }
  return out;
}

function countIndentAndCheckTabs(line: RawLine): { indent: number; error?: Diagnostic } {
  let col = 0;
  for (let i = 0; i < line.raw.length; i++) {
    const ch = line.raw[i];
    if (ch === ' ') {
      col++;
    } else if (ch === '\t') {
      return {
        indent: col,
        error: {
          severity: 'error',
          code: 'YAML_TAB_INDENT',
          message: 'Tabs are not allowed for YAML block indentation; use spaces instead.',
          line: line.lineNo,
          column: i + 1,
          offset: line.offset + i,
        },
      };
    } else {
      break;
    }
  }
  return { indent: col };
}

function findInlineCommentStart(text: string): number {
  let inSingle = false;
  let inDouble = false;
  let bracketDepth = 0;
  let braceDepth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] ?? '';
    if (inSingle) {
      if (ch === "'" && text[i + 1] === "'") {
        i++;
        continue;
      }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '[') bracketDepth++;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === '{') braceDepth++;
    else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
    else if (
      ch === '#' &&
      bracketDepth === 0 &&
      braceDepth === 0 &&
      (i === 0 || text[i - 1] === ' ' || text[i - 1] === '\t')
    ) {
      return i;
    }
  }
  return -1;
}

function unescapeDoubleQuoted(
  inner: string,
  pos: YamlPos,
): { ok: true; value: string } | { ok: false; diagnostic: Diagnostic } {
  let out = '';
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i] ?? '';
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    i++;
    if (i >= inner.length) {
      return {
        ok: false,
        diagnostic: {
          severity: 'error',
          code: 'YAML_INVALID_ESCAPE',
          message: 'Trailing backslash inside double-quoted YAML string.',
          line: pos.line,
          column: pos.column + i,
          offset: pos.offset + i,
        },
      };
    }
    const esc = inner[i] ?? '';
    switch (esc) {
      case '0':
        out += '\0';
        break;
      case 'a':
        out += '\x07';
        break;
      case 'b':
        out += '\b';
        break;
      case 't':
      case '\t':
        out += '\t';
        break;
      case 'n':
        out += '\n';
        break;
      case 'v':
        out += '\v';
        break;
      case 'f':
        out += '\f';
        break;
      case 'r':
        out += '\r';
        break;
      case 'e':
        out += '\x1b';
        break;
      case ' ':
        out += ' ';
        break;
      case '"':
        out += '"';
        break;
      case '/':
        out += '/';
        break;
      case '\\':
        out += '\\';
        break;
      case 'N':
        out += '\u0085';
        break;
      case '_':
        out += '\u00a0';
        break;
      case 'L':
        out += '\u2028';
        break;
      case 'P':
        out += '\u2029';
        break;
      case 'x': {
        const hex = inner.slice(i + 1, i + 3);
        if (!/^[0-9a-fA-F]{2}$/.test(hex)) {
          return {
            ok: false,
            diagnostic: {
              severity: 'error',
              code: 'YAML_INVALID_ESCAPE',
              message: `Invalid \\x escape "\\x${hex}" in double-quoted string.`,
              line: pos.line,
              column: pos.column + i,
              offset: pos.offset + i,
            },
          };
        }
        out += String.fromCodePoint(Number.parseInt(hex, 16));
        i += 2;
        break;
      }
      case 'u': {
        const hex = inner.slice(i + 1, i + 5);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
          return {
            ok: false,
            diagnostic: {
              severity: 'error',
              code: 'YAML_INVALID_ESCAPE',
              message: `Invalid \\u escape "\\u${hex}" in double-quoted string.`,
              line: pos.line,
              column: pos.column + i,
              offset: pos.offset + i,
            },
          };
        }
        out += String.fromCharCode(Number.parseInt(hex, 16));
        i += 4;
        break;
      }
      case 'U': {
        const hex = inner.slice(i + 1, i + 9);
        if (!/^[0-9a-fA-F]{8}$/.test(hex)) {
          return {
            ok: false,
            diagnostic: {
              severity: 'error',
              code: 'YAML_INVALID_ESCAPE',
              message: `Invalid \\U escape "\\U${hex}" in double-quoted string.`,
              line: pos.line,
              column: pos.column + i,
              offset: pos.offset + i,
            },
          };
        }
        const cp = Number.parseInt(hex, 16);
        if (cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
          return {
            ok: false,
            diagnostic: {
              severity: 'error',
              code: 'YAML_INVALID_ESCAPE',
              message: `Unicode code point U+${hex} out of valid scalar range.`,
              line: pos.line,
              column: pos.column + i,
              offset: pos.offset + i,
            },
          };
        }
        out += String.fromCodePoint(cp);
        i += 8;
        break;
      }
      default:
        return {
          ok: false,
          diagnostic: {
            severity: 'error',
            code: 'YAML_INVALID_ESCAPE',
            message: `Unknown escape sequence "\\${esc}" in double-quoted string.`,
            line: pos.line,
            column: pos.column + i,
            offset: pos.offset + i,
          },
        };
    }
  }
  return { ok: true, value: out };
}

function unescapeSingleQuoted(inner: string): string {
  return inner.replace(/''/g, "'");
}

function findMappingColonOutsideQuotes(text: string): number {
  let inSingle = false;
  let inDouble = false;
  let bracket = 0;
  let brace = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] ?? '';
    if (inSingle) {
      if (ch === "'" && text[i + 1] === "'") {
        i++;
        continue;
      }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === ':' && bracket === 0 && brace === 0) {
      const next = text[i + 1];
      if (next === undefined || next === ' ' || next === '\t') {
        return i;
      }
    }
  }
  return -1;
}

/** Tracks quote state and bracket depth of flow text that arrives in pieces. */
class FlowScan {
  depth = 0;
  private quote = '';

  feed(s: string): void {
    for (let i = 0; i < s.length; i++) {
      const c = s[i] ?? '';
      if (this.quote) {
        // Pieces are joined with a space, so an escape never spans two of them.
        if (this.quote === '"' && c === '\\') i++;
        else if (c === "'" && this.quote === "'" && s[i + 1] === "'") i++;
        else if (c === this.quote) this.quote = '';
      } else if (c === "'" || c === '"') this.quote = c;
      else if (c === '[' || c === '{') this.depth++;
      else if (c === ']' || c === '}') this.depth = Math.max(0, this.depth - 1);
    }
  }
}

class YamlParser {
  private lines: RawLine[];
  private idx = 0;
  private nodeCount = 0;
  private warnings: Diagnostic[] = [];

  constructor(
    private readonly input: string,
    private readonly ctx?: EngineContext,
  ) {
    this.lines = splitPhysicalLines(input);
  }

  private bumpNode(pos: YamlPos): Diagnostic | null {
    this.nodeCount++;
    if (this.nodeCount > YAML_MAX_NODES) {
      return {
        severity: 'error',
        code: 'INPUT_TOO_COMPLEX',
        message: `YAML document exceeds ${YAML_MAX_NODES.toLocaleString('en-US')} AST nodes.`,
        line: pos.line,
        column: pos.column,
        offset: pos.offset,
      };
    }
    return null;
  }

  private err(pos: YamlPos, code: string, message: string): YamlParseError {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code,
          message,
          line: pos.line,
          column: pos.column,
          offset: pos.offset,
        },
      ],
    };
  }

  private stripPropsAndComment(
    text: string,
    pos: YamlPos,
  ):
    | {
        ok: true;
        body: string;
        anchor?: string;
        explicitTag?: string;
        inlineComment?: string;
      }
    | YamlParseError {
    let work = text;
    let inlineComment: string | undefined;
    const hashIdx = findInlineCommentStart(work);
    if (hashIdx >= 0) {
      inlineComment = work.slice(hashIdx).trimEnd();
      work = work.slice(0, hashIdx);
    }
    work = work.trim();

    let anchor: string | undefined;
    let explicitTag: string | undefined;

    for (let loop = 0; loop < 3; loop++) {
      if (work.startsWith('&')) {
        const m = /^&([^\s[\]{},]+)(?:\s+(.*))?$/.exec(work);
        if (!m || !m[1]) return this.err(pos, 'YAML_INVALID_ANCHOR', 'Invalid anchor syntax.');
        anchor = m[1];
        work = (m[2] ?? '').trim();
      } else if (work.startsWith('!')) {
        const m = /^(!\S*)(?:\s+(.*))?$/.exec(work);
        if (!m || !m[1]) return this.err(pos, 'YAML_INVALID_TAG', 'Invalid YAML tag syntax.');
        const tag = m[1];
        if (!ALLOWED_CORE_TAGS.has(tag)) {
          return this.err(
            pos,
            'YAML_UNSUPPORTED_TAG',
            `Tag "${tag}" is disallowed in YAML 1.2 Core Schema mode (only standard core tags allowed).`,
          );
        }
        explicitTag = tag;
        work = (m[2] ?? '').trim();
      } else {
        break;
      }
    }

    return {
      ok: true,
      body: work,
      ...(anchor ? { anchor } : {}),
      ...(explicitTag ? { explicitTag } : {}),
      ...(inlineComment ? { inlineComment } : {}),
    };
  }

  private parseFlowValue(
    rawSlice: string,
    pos: YamlPos,
    depth: number,
  ): { ok: true; node: YamlNode; rest: string } | YamlParseError {
    if (depth > YAML_MAX_DEPTH) {
      return this.err(pos, 'INPUT_TOO_DEEP', `Nesting exceeds ${YAML_MAX_DEPTH} levels.`);
    }
    const errNode = this.bumpNode(pos);
    if (errNode) return { ok: false, diagnostics: [errNode] };

    let s = rawSlice.trimStart();
    if (s.length === 0) {
      return {
        ok: true,
        node: { kind: 'scalar', raw: '', value: '', style: 'plain', resolvedType: 'null', pos },
        rest: '',
      };
    }

    let anchor: string | undefined;
    let explicitTag: string | undefined;
    for (let k = 0; k < 2; k++) {
      if (s.startsWith('&')) {
        const m = /^&([^\s[\]{},]+)/.exec(s);
        if (!m || !m[1])
          return this.err(pos, 'YAML_INVALID_ANCHOR', 'Invalid anchor in flow expression.');
        anchor = m[1];
        s = s.slice(m[0].length).trimStart();
      } else if (s.startsWith('!')) {
        const m = /^(!\S*)/.exec(s);
        if (!m || !m[1])
          return this.err(pos, 'YAML_INVALID_TAG', 'Invalid tag in flow expression.');
        if (!ALLOWED_CORE_TAGS.has(m[1])) {
          return this.err(pos, 'YAML_UNSUPPORTED_TAG', `Disallowed tag "${m[1]}" in Core Schema.`);
        }
        explicitTag = m[1];
        s = s.slice(m[0].length).trimStart();
      }
    }

    const meta = {
      pos,
      ...(anchor ? { anchor } : {}),
      ...(explicitTag ? { explicitTag } : {}),
    };

    if (s.startsWith('*')) {
      const m = /^\*([^\s[\]{},:]+)/.exec(s);
      if (!m || !m[1]) return this.err(pos, 'YAML_INVALID_ALIAS', 'Invalid alias reference.');
      return {
        ok: true,
        node: { kind: 'alias', name: m[1], ...meta },
        rest: s.slice(m[0].length),
      };
    }

    if (s.startsWith('[')) {
      const items: YamlSeqItem[] = [];
      let cur = s.slice(1).trimStart();
      while (cur.length > 0 && !cur.startsWith(']')) {
        const elem = this.parseFlowValue(cur, pos, depth + 1);
        if (!elem.ok) return elem;
        items.push({ value: elem.node, pos });
        cur = elem.rest.trimStart();
        if (cur.startsWith(',')) {
          cur = cur.slice(1).trimStart();
        } else if (!cur.startsWith(']')) {
          return this.err(pos, 'YAML_UNCLOSED_FLOW', 'Expected "," or "]" inside flow sequence.');
        }
      }
      if (!cur.startsWith(']')) {
        return this.err(pos, 'YAML_UNCLOSED_FLOW', 'Unclosed "[" flow sequence.');
      }
      return {
        ok: true,
        node: { kind: 'seq', flow: true, items, ...meta },
        rest: cur.slice(1),
      };
    }

    if (s.startsWith('{')) {
      const entries: YamlMapEntry[] = [];
      let cur = s.slice(1).trimStart();
      while (cur.length > 0 && !cur.startsWith('}')) {
        const keyRes = this.parseFlowKey(cur, pos, depth + 1);
        if (!keyRes.ok) return keyRes;
        cur = keyRes.rest.trimStart();
        let valNode: YamlNode;
        if (cur.startsWith(':')) {
          cur = cur.slice(1).trimStart();
          if (cur.startsWith(',') || cur.startsWith('}')) {
            valNode = {
              kind: 'scalar',
              raw: '',
              value: '',
              style: 'plain',
              resolvedType: 'null',
              pos,
            };
          } else {
            const valRes = this.parseFlowValue(cur, pos, depth + 1);
            if (!valRes.ok) return valRes;
            valNode = valRes.node;
            cur = valRes.rest.trimStart();
          }
        } else {
          valNode = {
            kind: 'scalar',
            raw: '',
            value: '',
            style: 'plain',
            resolvedType: 'null',
            pos,
          };
        }
        entries.push({ key: keyRes.node, value: valNode, pos });
        if (cur.startsWith(',')) {
          cur = cur.slice(1).trimStart();
        } else if (!cur.startsWith('}')) {
          return this.err(pos, 'YAML_UNCLOSED_FLOW', 'Expected "," or "}" inside flow mapping.');
        }
      }
      if (!cur.startsWith('}')) {
        return this.err(pos, 'YAML_UNCLOSED_FLOW', 'Unclosed "{" flow mapping.');
      }
      return {
        ok: true,
        node: { kind: 'map', flow: true, entries, ...meta },
        rest: cur.slice(1),
      };
    }

    if (s.startsWith('"')) {
      let i = 1;
      while (i < s.length) {
        if (s[i] === '\\') {
          i += 2;
          continue;
        }
        if (s[i] === '"') {
          const inner = s.slice(1, i);
          const dec = unescapeDoubleQuoted(inner, pos);
          if (!dec.ok) return { ok: false, diagnostics: [dec.diagnostic] };
          return {
            ok: true,
            node: {
              kind: 'scalar',
              raw: dec.value,
              value: dec.value,
              style: 'double',
              resolvedType: resolveCoreScalarTag(dec.value, 'double', explicitTag),
              ...meta,
            },
            rest: s.slice(i + 1),
          };
        }
        i++;
      }
      return this.err(pos, 'YAML_UNCLOSED_STRING', 'Unclosed double-quoted YAML string.');
    }

    if (s.startsWith("'")) {
      let i = 1;
      while (i < s.length) {
        if (s[i] === "'" && s[i + 1] === "'") {
          i += 2;
          continue;
        }
        if (s[i] === "'") {
          const val = unescapeSingleQuoted(s.slice(1, i));
          return {
            ok: true,
            node: {
              kind: 'scalar',
              raw: val,
              value: val,
              style: 'single',
              resolvedType: resolveCoreScalarTag(val, 'single', explicitTag),
              ...meta,
            },
            rest: s.slice(i + 1),
          };
        }
        i++;
      }
      return this.err(pos, 'YAML_UNCLOSED_STRING', 'Unclosed single-quoted YAML string.');
    }

    // Plain scalar inside flow context stops at comma / closing bracket or brace
    let end = 0;
    while (end < s.length) {
      const c = s[end] ?? '';
      if (c === ',' || c === ']' || c === '}') break;
      if (c === '#' && end > 0 && s[end - 1] === ' ') break;
      end++;
    }
    const raw = s.slice(0, end).trim();
    return {
      ok: true,
      node: {
        kind: 'scalar',
        raw,
        value: raw,
        style: 'plain',
        resolvedType: resolveCoreScalarTag(raw, 'plain', explicitTag),
        ...meta,
      },
      rest: s.slice(end),
    };
  }

  private parseFlowKey(
    rawSlice: string,
    pos: YamlPos,
    depth: number,
  ): { ok: true; node: YamlNode; rest: string } | YamlParseError {
    const s = rawSlice.trimStart();
    if (
      s.startsWith('"') ||
      s.startsWith("'") ||
      s.startsWith('[') ||
      s.startsWith('{') ||
      s.startsWith('*')
    ) {
      return this.parseFlowValue(s, pos, depth);
    }
    let end = 0;
    while (end < s.length) {
      const c = s[end] ?? '';
      if (c === ':' || c === ',' || c === '}') break;
      end++;
    }
    const raw = s.slice(0, end).trim();
    return {
      ok: true,
      node: {
        kind: 'scalar',
        raw,
        value: raw,
        style: 'plain',
        resolvedType: resolveCoreScalarTag(raw, 'plain'),
        pos,
      },
      rest: s.slice(end),
    };
  }

  private parseInlineScalarOrFlow(
    text: string,
    pos: YamlPos,
    depth: number,
  ): { ok: true; node: YamlNode } | YamlParseError {
    const stripped = this.stripPropsAndComment(text, pos);
    if (!stripped.ok) return stripped;
    const { body, anchor, explicitTag, inlineComment } = stripped;
    const baseMeta = {
      pos,
      ...(anchor ? { anchor } : {}),
      ...(explicitTag ? { explicitTag } : {}),
      ...(inlineComment ? { inlineComment } : {}),
    };

    if (
      body === '|' ||
      body === '|-' ||
      body === '|+' ||
      body === '>' ||
      body === '>-' ||
      body === '>+'
    ) {
      const blockRes = this.consumeBlockScalar(body, pos);
      if (!blockRes.ok) return blockRes;
      return {
        ok: true,
        node: {
          kind: 'scalar',
          raw: blockRes.value,
          value: blockRes.value,
          style: body.startsWith('|') ? 'literal' : 'folded',
          resolvedType: 'str',
          ...baseMeta,
        },
      };
    }

    if (body.startsWith('[') || body.startsWith('{')) {
      // Collect balanced flow text across subsequent lines if multiline
      // (the scan state carries over, so each line is read once).
      const parts = [body];
      const scan = new FlowScan();
      scan.feed(body);
      while (scan.depth > 0 && this.idx < this.lines.length) {
        const nextLine = this.lines[this.idx++];
        if (!nextLine) break;
        const hashIdx = findInlineCommentStart(nextLine.raw);
        const content = hashIdx >= 0 ? nextLine.raw.slice(0, hashIdx) : nextLine.raw;
        const piece = ' ' + content.trim();
        parts.push(piece);
        scan.feed(piece);
      }
      const flowRes = this.parseFlowValue(parts.join(''), pos, depth);
      if (!flowRes.ok) return flowRes;
      if (flowRes.rest.trim().length > 0) {
        return this.err(
          pos,
          'YAML_SYNTAX_ERROR',
          `Unexpected trailing tokens "${flowRes.rest.trim()}" after flow collection.`,
        );
      }
      if (anchor) flowRes.node.anchor = anchor;
      if (explicitTag) flowRes.node.explicitTag = explicitTag;
      if (inlineComment) flowRes.node.inlineComment = inlineComment;
      return { ok: true, node: flowRes.node };
    }

    if (body.startsWith('*')) {
      const m = /^\*([^\s[\]{},:]+)$/.exec(body);
      if (!m || !m[1]) return this.err(pos, 'YAML_INVALID_ALIAS', `Invalid alias "${body}".`);
      return { ok: true, node: { kind: 'alias', name: m[1], ...baseMeta } };
    }

    if (body.startsWith('"') || body.startsWith("'")) {
      const flowRes = this.parseFlowValue(body, pos, depth);
      if (!flowRes.ok) return flowRes;
      if (flowRes.rest.trim().length > 0) {
        return this.err(pos, 'YAML_SYNTAX_ERROR', `Unexpected trailing text after quoted string.`);
      }
      if (anchor) flowRes.node.anchor = anchor;
      if (explicitTag) flowRes.node.explicitTag = explicitTag;
      if (inlineComment) flowRes.node.inlineComment = inlineComment;
      return { ok: true, node: flowRes.node };
    }

    if (findMappingColonOutsideQuotes(body) >= 0) {
      return this.err(
        pos,
        'YAML_SYNTAX_ERROR',
        'Unquoted value contains ": " or ends with ":"; quote the value.',
      );
    }

    const errNode = this.bumpNode(pos);
    if (errNode) return { ok: false, diagnostics: [errNode] };

    return {
      ok: true,
      node: {
        kind: 'scalar',
        raw: body,
        value: body,
        style: 'plain',
        resolvedType: resolveCoreScalarTag(body, 'plain', explicitTag),
        ...baseMeta,
      },
    };
  }

  private consumeBlockScalar(
    header: string,
    pos: YamlPos,
  ): { ok: true; value: string } | YamlParseError {
    const chomp = header.endsWith('-') ? 'strip' : header.endsWith('+') ? 'keep' : 'clip';
    const folded = header.startsWith('>');
    const errNode = this.bumpNode(pos);
    if (errNode) return { ok: false, diagnostics: [errNode] };

    let contentIndent = -1;
    const collected: string[] = [];

    while (this.idx < this.lines.length) {
      const line = this.lines[this.idx];
      if (!line) break;
      const trimmed = line.raw.trim();
      if (/^---(?:\s|$)/.test(trimmed) || /^\.\.\.(?:\s|$)/.test(trimmed)) break;

      if (trimmed.length === 0) {
        collected.push('');
        this.idx++;
        continue;
      }
      const tabCheck = countIndentAndCheckTabs(line);
      if (tabCheck.error) return { ok: false, diagnostics: [tabCheck.error] };
      if (contentIndent === -1) {
        contentIndent = tabCheck.indent;
        if (contentIndent === 0 && collected.length > 0 && collected.every((l) => l === '')) {
          // Wait: allow indent >= 0 only if previous didn't require > parent? Safe check:
        }
      }
      if (tabCheck.indent < contentIndent) break;
      collected.push(line.raw.slice(contentIndent));
      this.idx++;
    }

    // Remove trailing empty lines per chomp indicator
    let trailingNewlines = 0;
    while (collected.length > 0 && collected[collected.length - 1] === '') {
      collected.pop();
      trailingNewlines++;
    }

    if (collected.length === 0) {
      return {
        ok: true,
        value: chomp === 'keep' && trailingNewlines > 0 ? '\n'.repeat(trailingNewlines) : '',
      };
    }
    const body = !folded
      ? collected.join('\n')
      : (() => {
          const parts: string[] = [];
          for (let i = 0; i < collected.length; i++) {
            const line = collected[i] ?? '';
            const prev = i > 0 ? collected[i - 1] : undefined;
            if (i > 0) {
              if (line === '' || prev === '' || line.startsWith(' ') || prev?.startsWith(' ')) {
                parts.push('\n');
              } else {
                parts.push(' ');
              }
            }
            parts.push(line);
          }
          return parts.join('');
        })();
    if (chomp === 'strip') return { ok: true, value: body };
    if (chomp === 'clip') return { ok: true, value: `${body}\n` };
    return { ok: true, value: `${body}${'\n'.repeat(1 + trailingNewlines)}` };
  }

  private peekNextContentInfo():
    | {
        ok: true;
        kind: 'eof' | 'doc-boundary' | 'line';
        indent: number;
        line?: RawLine;
        comments: string[];
      }
    | YamlParseError {
    const comments: string[] = [];
    let scan = this.idx;
    while (scan < this.lines.length) {
      const line = this.lines[scan];
      if (!line) break;
      const tabCheck = countIndentAndCheckTabs(line);
      if (tabCheck.error) return { ok: false, diagnostics: [tabCheck.error] };
      const trimmed = line.raw.trim();
      if (trimmed.length === 0) {
        scan++;
        continue;
      }
      if (trimmed.startsWith('#')) {
        comments.push(trimmed);
        scan++;
        continue;
      }
      if (/^---(?:\s|$)/.test(trimmed) || /^\.\.\.(?:\s|$)/.test(trimmed)) {
        return { ok: true, kind: 'doc-boundary', indent: tabCheck.indent, line, comments };
      }
      return { ok: true, kind: 'line', indent: tabCheck.indent, line, comments };
    }
    return { ok: true, kind: 'eof', indent: -1, comments };
  }

  private skipPendingComments(commentsOut: string[]): YamlParseError | null {
    while (this.idx < this.lines.length) {
      const line = this.lines[this.idx];
      if (!line) break;
      const tabCheck = countIndentAndCheckTabs(line);
      if (tabCheck.error) return { ok: false, diagnostics: [tabCheck.error] };
      const trimmed = line.raw.trim();
      if (trimmed.length === 0) {
        this.idx++;
        continue;
      }
      if (trimmed.startsWith('#')) {
        commentsOut.push(trimmed);
        this.idx++;
        continue;
      }
      break;
    }
    return null;
  }

  private parseBlock(
    minIndent: number,
    depth: number,
  ): { ok: true; node: YamlNode } | YamlParseError {
    if (depth > YAML_MAX_DEPTH) {
      const line = this.lines[this.idx] ?? { lineNo: 1, offset: 0, raw: '' };
      return this.err(
        { line: line.lineNo, column: 1, offset: line.offset },
        'INPUT_TOO_DEEP',
        `YAML nesting exceeds ${YAML_MAX_DEPTH} levels.`,
      );
    }

    const leadingComments: string[] = [];
    const skipErr = this.skipPendingComments(leadingComments);
    if (skipErr) return skipErr;

    const peek = this.peekNextContentInfo();
    if (!peek.ok) return peek;
    if (peek.kind !== 'line' || !peek.line || peek.indent < minIndent) {
      const pos: YamlPos = peek.line
        ? { line: peek.line.lineNo, column: 1, offset: peek.line.offset }
        : { line: this.lines.length, column: 1, offset: this.input.length };
      return {
        ok: true,
        node: {
          kind: 'scalar',
          raw: '',
          value: '',
          style: 'plain',
          resolvedType: 'null',
          pos,
          ...(leadingComments.length ? { leadingComments } : {}),
        },
      };
    }

    const blockIndent = peek.indent;
    const firstTrimmed = peek.line.raw.slice(blockIndent);
    const firstNoComment = (() => {
      const hi = findInlineCommentStart(firstTrimmed);
      return (hi >= 0 ? firstTrimmed.slice(0, hi) : firstTrimmed).trim();
    })();

    const isSeqStart = firstNoComment === '-' || firstNoComment.startsWith('- ');
    if (isSeqStart) {
      return this.parseBlockSeq(blockIndent, depth, leadingComments);
    }

    const isExplicitKey = firstNoComment === '?' || firstNoComment.startsWith('? ');
    if (isExplicitKey || findMappingColonOutsideQuotes(firstTrimmed) >= 0) {
      return this.parseBlockMap(blockIndent, depth, leadingComments);
    }

    // Scalar or Flow value at block level
    const curLine = this.lines[this.idx++];
    if (!curLine)
      return this.err({ line: 1, column: 1, offset: 0 }, 'YAML_EOF', 'Unexpected end of YAML.');
    const pos: YamlPos = {
      line: curLine.lineNo,
      column: blockIndent + 1,
      offset: curLine.offset + blockIndent,
    };
    const res = this.parseInlineScalarOrFlow(curLine.raw.slice(blockIndent), pos, depth + 1);
    if (!res.ok) return res;
    if (leadingComments.length)
      res.node.leadingComments = [...leadingComments, ...(res.node.leadingComments ?? [])];
    return res;
  }

  private parseBlockSeq(
    seqIndent: number,
    depth: number,
    leadingComments: string[],
  ): { ok: true; node: YamlSeqNode } | YamlParseError {
    const firstLine = this.lines[this.idx];
    const startPos: YamlPos = {
      line: firstLine?.lineNo ?? 1,
      column: seqIndent + 1,
      offset: (firstLine?.offset ?? 0) + seqIndent,
    };
    const errNode = this.bumpNode(startPos);
    if (errNode) return { ok: false, diagnostics: [errNode] };

    const items: YamlSeqItem[] = [];
    while (this.idx < this.lines.length) {
      const itemComments: string[] = [];
      const skipErr = this.skipPendingComments(itemComments);
      if (skipErr) return skipErr;

      const peek = this.peekNextContentInfo();
      if (!peek.ok) return peek;
      if (peek.kind !== 'line' || !peek.line || peek.indent < seqIndent) break;
      if (peek.indent > seqIndent) {
        return this.err(
          {
            line: peek.line.lineNo,
            column: peek.indent + 1,
            offset: peek.line.offset + peek.indent,
          },
          'YAML_BAD_INDENT',
          'Unexpected indentation inside YAML sequence.',
        );
      }

      const content = peek.line.raw.slice(seqIndent);
      const hi = findInlineCommentStart(content);
      const noComment = (hi >= 0 ? content.slice(0, hi) : content).trim();
      if (!(noComment === '-' || noComment.startsWith('- '))) break;

      const itemPos: YamlPos = {
        line: peek.line.lineNo,
        column: seqIndent + 1,
        offset: peek.line.offset + seqIndent,
      };
      this.idx++;

      const afterDash = content.slice(1); // after '-'
      const afterTrimmed = afterDash.trimStart();
      const seqPropRes = this.stripPropsAndComment(afterTrimmed, itemPos);
      if (!seqPropRes.ok) return seqPropRes;
      if (seqPropRes.body.length === 0) {
        const child = this.parseBlock(seqIndent + 1, depth + 1);
        if (!child.ok) return child;
        if (seqPropRes.anchor) child.node.anchor = seqPropRes.anchor;
        if (seqPropRes.explicitTag) child.node.explicitTag = seqPropRes.explicitTag;
        if (seqPropRes.inlineComment && !child.node.inlineComment) {
          child.node.inlineComment = seqPropRes.inlineComment;
        }
        items.push({
          value: child.node,
          pos: itemPos,
          ...(itemComments.length ? { leadingComments: itemComments } : {}),
        });
      } else {
        // Inline mapping/scalar on `- key: val` line
        const valCol = seqIndent + 1 + (afterDash.length - afterTrimmed.length);
        const colonIdx = findMappingColonOutsideQuotes(afterTrimmed);
        if (colonIdx >= 0 && !afterTrimmed.startsWith('{') && !afterTrimmed.startsWith('[')) {
          // Rewrite synthetic mapping line at column valCol on virtual stream slice cleanly: parse inline first pair + following indented lines at valCol!
          const firstMapRes = this.parseInlineMapEntryInSeq(
            afterTrimmed,
            itemPos,
            valCol,
            depth + 1,
          );
          if (!firstMapRes.ok) return firstMapRes;
          items.push({
            value: firstMapRes.node,
            pos: itemPos,
            ...(itemComments.length ? { leadingComments: itemComments } : {}),
          });
        } else {
          const valRes = this.parseInlineScalarOrFlow(afterTrimmed, itemPos, depth + 1);
          if (!valRes.ok) return valRes;
          items.push({
            value: valRes.node,
            pos: itemPos,
            ...(itemComments.length ? { leadingComments: itemComments } : {}),
          });
        }
      }
    }

    return {
      ok: true,
      node: {
        kind: 'seq',
        flow: false,
        items,
        pos: startPos,
        ...(leadingComments.length ? { leadingComments } : {}),
      },
    };
  }

  private parseInlineMapEntryInSeq(
    lineBody: string,
    pos: YamlPos,
    mapIndent: number,
    depth: number,
  ): { ok: true; node: YamlMapNode } | YamlParseError {
    const colonIdx = findMappingColonOutsideQuotes(lineBody);
    const keyPart = lineBody.slice(0, colonIdx).trim();
    const restPart = lineBody.slice(colonIdx + 1).trimStart();
    const keyRes = this.parseInlineScalarOrFlow(keyPart, pos, depth + 1);
    if (!keyRes.ok) return keyRes;

    let valNode: YamlNode;
    if (restPart.length === 0 || restPart.startsWith('#')) {
      const child = this.parseBlock(mapIndent + 1, depth + 1);
      if (!child.ok) return child;
      valNode = child.node;
    } else {
      const vRes = this.parseInlineScalarOrFlow(restPart, pos, depth + 1);
      if (!vRes.ok) return vRes;
      valNode = vRes.node;
    }

    const entries: YamlMapEntry[] = [{ key: keyRes.node, value: valNode, pos }];
    // Consume any subsequent sibling mapping keys aligned at `mapIndent`
    const peek = this.peekNextContentInfo();
    if (peek.ok && peek.kind === 'line' && peek.line && peek.indent === mapIndent) {
      const siblingMap = this.parseBlockMap(mapIndent, depth, []);
      if (!siblingMap.ok) return siblingMap;
      entries.push(...siblingMap.node.entries);
    }

    return { ok: true, node: { kind: 'map', flow: false, entries, pos } };
  }

  private parseBlockMap(
    mapIndent: number,
    depth: number,
    leadingComments: string[],
  ): { ok: true; node: YamlMapNode } | YamlParseError {
    const firstLine = this.lines[this.idx];
    const startPos: YamlPos = {
      line: firstLine?.lineNo ?? 1,
      column: mapIndent + 1,
      offset: (firstLine?.offset ?? 0) + mapIndent,
    };
    const errNode = this.bumpNode(startPos);
    if (errNode) return { ok: false, diagnostics: [errNode] };

    const entries: YamlMapEntry[] = [];
    const seenKeys = new Set<string>();

    while (this.idx < this.lines.length) {
      const entryComments: string[] = [];
      const skipErr = this.skipPendingComments(entryComments);
      if (skipErr) return skipErr;

      const peek = this.peekNextContentInfo();
      if (!peek.ok) return peek;
      if (peek.kind !== 'line' || !peek.line || peek.indent < mapIndent) break;
      if (peek.indent > mapIndent) {
        return this.err(
          {
            line: peek.line.lineNo,
            column: peek.indent + 1,
            offset: peek.line.offset + peek.indent,
          },
          'YAML_BAD_INDENT',
          'Unexpected indentation inside YAML mapping.',
        );
      }

      const content = peek.line.raw.slice(mapIndent);
      const entryPos: YamlPos = {
        line: peek.line.lineNo,
        column: mapIndent + 1,
        offset: peek.line.offset + mapIndent,
      };
      const hi = findInlineCommentStart(content);
      const noComment = (hi >= 0 ? content.slice(0, hi) : content).trim();
      if (noComment === '-' || noComment.startsWith('- ')) break;

      if (noComment === '?' || noComment.startsWith('? ')) {
        // Explicit key `? <key>` followed by `: <value>`
        this.idx++;
        const afterQ = content.slice(1).trimStart();
        const keyRes =
          afterQ.length === 0 || afterQ.startsWith('#')
            ? this.parseBlock(mapIndent + 1, depth + 1)
            : this.parseInlineScalarOrFlow(afterQ, entryPos, depth + 1);
        if (!keyRes.ok) return keyRes;

        let valNode: YamlNode = {
          kind: 'scalar',
          raw: '',
          value: '',
          style: 'plain',
          resolvedType: 'null',
          pos: entryPos,
        };
        const nextPeek = this.peekNextContentInfo();
        if (
          nextPeek.ok &&
          nextPeek.kind === 'line' &&
          nextPeek.line &&
          nextPeek.indent === mapIndent
        ) {
          const nextContent = nextPeek.line.raw.slice(mapIndent);
          if (nextContent.startsWith(': ') || nextContent.trim() === ':') {
            this.idx++;
            const afterColon = nextContent.slice(1).trimStart();
            const vRes =
              afterColon.length === 0 || afterColon.startsWith('#')
                ? this.parseBlock(mapIndent + 1, depth + 1)
                : this.parseInlineScalarOrFlow(afterColon, entryPos, depth + 1);
            if (!vRes.ok) return vRes;
            valNode = vRes.node;
          }
        }
        entries.push({
          key: keyRes.node,
          value: valNode,
          pos: entryPos,
          ...(entryComments.length ? { leadingComments: entryComments } : {}),
        });
        continue;
      }

      const colonIdx = findMappingColonOutsideQuotes(content);
      if (colonIdx < 0) {
        return this.err(entryPos, 'YAML_SYNTAX_ERROR', 'Expected "key: value" mapping entry.');
      }

      this.idx++;
      const keyRaw = content.slice(0, colonIdx).trim();
      const valRaw = content.slice(colonIdx + 1).trimStart();
      const keyRes = this.parseInlineScalarOrFlow(keyRaw, entryPos, depth + 1);
      if (!keyRes.ok) return keyRes;

      if (keyRes.node.kind === 'scalar') {
        const kLabel = `${keyRes.node.resolvedType}:${keyRes.node.value}`;
        if (seenKeys.has(kLabel)) {
          this.warnings.push({
            severity: 'warning',
            code: 'YAML_DUPLICATE_KEY',
            message: `Duplicate mapping key "${keyRes.node.value}".`,
            line: entryPos.line,
            column: entryPos.column,
            offset: entryPos.offset,
          });
        }
        seenKeys.add(kLabel);
      }

      let valNode: YamlNode;
      const valProp = this.stripPropsAndComment(valRaw, entryPos);
      if (!valProp.ok) return valProp;
      if (valProp.body.length === 0) {
        // Same-indent sequences (`key:\n- item`) are standard YAML
        const nextPeek = this.peekNextContentInfo();
        const nextIsSameIndentSeq =
          nextPeek.ok &&
          nextPeek.kind === 'line' &&
          nextPeek.line !== undefined &&
          nextPeek.indent === mapIndent &&
          /^\s*-(?:\s|$)/.test(nextPeek.line.raw.slice(mapIndent));
        const child = this.parseBlock(nextIsSameIndentSeq ? mapIndent : mapIndent + 1, depth + 1);
        if (!child.ok) return child;
        valNode = child.node;
        if (valProp.anchor) valNode.anchor = valProp.anchor;
        if (valProp.explicitTag) valNode.explicitTag = valProp.explicitTag;
        if (valProp.inlineComment && !valNode.inlineComment) {
          valNode.inlineComment = valProp.inlineComment;
        }
      } else {
        const vRes = this.parseInlineScalarOrFlow(valRaw, entryPos, depth + 1);
        if (!vRes.ok) return vRes;
        valNode = vRes.node;
      }

      entries.push({
        key: keyRes.node,
        value: valNode,
        pos: entryPos,
        ...(entryComments.length ? { leadingComments: entryComments } : {}),
      });
    }

    return {
      ok: true,
      node: {
        kind: 'map',
        flow: false,
        entries,
        pos: startPos,
        ...(leadingComments.length ? { leadingComments } : {}),
      },
    };
  }

  public parseStream(): YamlParseSuccess | YamlParseError {
    const documents: YamlDocument[] = [];

    while (this.idx < this.lines.length) {
      const leadingComments: string[] = [];
      const skipErr = this.skipPendingComments(leadingComments);
      if (skipErr) return skipErr;
      if (this.idx >= this.lines.length) {
        if (documents.length > 0 && leadingComments.length > 0) {
          const last = documents[documents.length - 1];
          if (last) last.trailingComments.push(...leadingComments);
        } else if (documents.length === 0 && leadingComments.length > 0) {
          documents.push({
            explicitStart: false,
            explicitEnd: false,
            leadingComments,
            trailingComments: [],
            root: {
              kind: 'scalar',
              raw: '',
              value: '',
              style: 'plain',
              resolvedType: 'null',
              pos: { line: 1, column: 1, offset: 0 },
            },
          });
        }
        break;
      }

      let explicitStart = false;
      let explicitEnd = false;
      const peek = this.peekNextContentInfo();
      if (!peek.ok) return peek;

      if (peek.kind === 'doc-boundary' && peek.line) {
        const t = peek.line.raw.trim();
        if (t.startsWith('...')) {
          this.idx++;
          if (documents.length > 0) {
            const last = documents[documents.length - 1];
            if (last) last.explicitEnd = true;
          }
          continue;
        }
        if (t.startsWith('---')) {
          explicitStart = true;
          const afterMarker = t.slice(3).trim();
          this.idx++;
          if (afterMarker.length > 0 && !afterMarker.startsWith('#')) {
            const pos: YamlPos = {
              line: peek.line.lineNo,
              column: 5,
              offset: peek.line.offset + 4,
            };
            const inlineRoot = this.parseInlineScalarOrFlow(afterMarker, pos, 0);
            if (!inlineRoot.ok) return inlineRoot;
            const endPeek = this.peekNextContentInfo();
            if (
              endPeek.ok &&
              endPeek.kind === 'doc-boundary' &&
              endPeek.line?.raw.trim().startsWith('...')
            ) {
              explicitEnd = true;
              this.idx++;
            }
            documents.push({
              explicitStart,
              explicitEnd,
              leadingComments,
              trailingComments: [],
              root: inlineRoot.node,
            });
            continue;
          }
        }
      }

      const rootRes = this.parseBlock(0, 0);
      if (!rootRes.ok) return rootRes;

      const afterDoc = this.peekNextContentInfo();
      if (!afterDoc.ok) return afterDoc;
      if (afterDoc.kind === 'doc-boundary' && afterDoc.line?.raw.trim().startsWith('...')) {
        explicitEnd = true;
        this.idx++;
      }

      documents.push({
        explicitStart,
        explicitEnd,
        leadingComments,
        trailingComments: [],
        root: rootRes.node,
      });
    }

    if (documents.length === 0) {
      return {
        ok: true,
        documents: [
          {
            explicitStart: false,
            explicitEnd: false,
            leadingComments: [],
            trailingComments: [],
            root: {
              kind: 'scalar',
              raw: '',
              value: '',
              style: 'plain',
              resolvedType: 'null',
              pos: { line: 1, column: 1, offset: 0 },
            },
          },
        ],
        diagnostics: this.warnings,
      };
    }

    this.ctx?.progress(this.lines.length, this.lines.length);
    return { ok: true, documents, diagnostics: this.warnings };
  }
}

export function parseYamlDocuments(
  input: string,
  ctx?: EngineContext,
): YamlParseSuccess | YamlParseError {
  const bytes = utf8ByteLength(input);
  if (bytes > YAML_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Input is ${bytes.toLocaleString('en-US')} bytes; the limit is 2 MiB.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  return new YamlParser(input, ctx).parseStream();
}
