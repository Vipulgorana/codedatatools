/**
 * Zero-dependency in-house YAML 1.2 Core Schema CST parser (`ADR-045`).
 * - Supports comments, multi-document streams (`---` / `...`), block mappings & sequences,
 *   flow collections (`{...}`, `[...]`), single/double quoted & block scalars (`|`, `>`),
 *   anchors (`&a`) & bounded alias resolution (`*a` capped at `YAML_MAX_ALIAS_EXPANSIONS`),
 *   non-string / explicit (`?`) keys with warnings, and prototype-safe key representation.
 * - Rejects tabs in indentation, unclosed quotes/flow brackets, custom/unsafe tags,
 *   undefined/cyclic aliases, and alias bombs deterministically with exact line/col/offset.
 */
import { formatBytes } from '../../workspace/format';
import type { Diagnostic, EngineContext } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';

export const YAML_HARD_BYTES = 10_000_000;
export const YAML_MAX_DEPTH = 250;
export const YAML_MAX_NODES = 1_000_000;
export const YAML_MAX_ALIAS_EXPANSIONS = 100;
export const YAML_MAX_EXPANDED_NODES = 1_000_000;

export type ScalarStyle = 'plain' | 'single' | 'double' | 'literal' | 'folded';

export type YamlScalarTag = 'null' | 'bool' | 'int' | 'float' | 'str';

/** `-` drops the final line breaks, `+` keeps them all, '' keeps one. */
export type BlockChomp = '' | '-' | '+';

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
  /** Exact source of a quoted value on one line, so formatting keeps its escapes. */
  source?: string;
  /** Lines of a `|` or `>` value without their indentation. */
  block?: { chomp: BlockChomp; lines: string[] };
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
  trailingComments?: string[];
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
  trailingComments?: string[];
}

export type YamlNode = YamlScalarNode | YamlAliasNode | YamlSeqNode | YamlMapNode;

export interface YamlDocument {
  /** `%YAML` and `%TAG` lines. */
  directives: string[];
  /** Comment on the `---` line. */
  startComment?: string;
  /** Comments after the root value and before `...` or the next document. */
  endComments: string[];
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
          message: 'YAML does not allow tabs for indentation. Use spaces.',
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

interface LineScan {
  /** Index of the first `: ` separator outside quotes and brackets, or -1. */
  colon: number;
  /** Index of the `#` that starts an end-of-line comment, or -1. */
  comment: number;
}

const isWs = (ch: string | undefined): boolean => ch === ' ' || ch === '\t';

/**
 * Finds the separator and the comment on one line. Quotes and brackets only count where a value
 * can start, so the apostrophe in `it's here # note` does not open a string (YAML 1.2.2 §7.3.3).
 */
function scanLine(text: string): LineScan {
  let colon = -1;
  let quote = '';
  let depth = 0;
  let start = true;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] ?? '';
    if (quote) {
      if (quote === '"' && ch === '\\') i++;
      else if (quote === "'" && ch === "'" && text[i + 1] === "'") i++;
      else if (ch === quote) quote = '';
      continue;
    }
    if (isWs(ch)) continue;
    const next = text[i + 1];
    if (ch === '#' && (i === 0 || isWs(text[i - 1]))) {
      return { colon, comment: depth === 0 ? i : -1 };
    }
    if (start && (ch === '"' || ch === "'")) {
      quote = ch;
      start = false;
    } else if ((start || depth > 0) && (ch === '[' || ch === '{')) {
      depth++;
      start = true;
    } else if (depth > 0) {
      if (ch === ']' || ch === '}') depth--;
      start = ch === ',' || ch === ':';
    } else if (ch === ':' && (next === undefined || isWs(next))) {
      if (colon < 0) colon = i;
      start = true;
    } else if (start && (ch === '&' || ch === '!')) {
      while (i + 1 < text.length && !isWs(text[i + 1])) i++;
    } else if (!(start && (ch === '-' || ch === '?') && isWs(next))) {
      start = false;
    }
  }
  return { colon, comment: -1 };
}

const findInlineCommentStart = (text: string): number => scanLine(text).comment;
const findMappingColonOutsideQuotes = (text: string): number => scanLine(text).colon;

const isDocBoundary = (raw: string): boolean => /^(?:---|\.\.\.)(?:\s|$)/.test(raw);

/** Tracks quotes, bracket depth and comments of a flow collection that arrives line by line. */
class FlowScan {
  depth = 0;
  quote = '';
  private start = true;

  /** Returns the line without its comment. */
  feed(s: string): { text: string; comment?: string } {
    for (let i = 0; i < s.length; i++) {
      const c = s[i] ?? '';
      if (this.quote) {
        if (this.quote === '"' && c === '\\') i++;
        else if (c === "'" && this.quote === "'" && s[i + 1] === "'") i++;
        else if (c === this.quote) this.quote = '';
      } else if (isWs(c)) {
        continue;
      } else if (c === '#' && (i === 0 || isWs(s[i - 1]))) {
        return { text: s.slice(0, i).trimEnd(), comment: s.slice(i).trimEnd() };
      } else if (this.start && (c === "'" || c === '"')) {
        this.quote = c;
        this.start = false;
      } else if (c === '[' || c === '{') {
        this.depth++;
        this.start = true;
      } else {
        if (c === ']' || c === '}') this.depth = Math.max(0, this.depth - 1);
        this.start = c === ',' || c === ':';
      }
    }
    return { text: s };
  }
}

/** True when a double-quoted line ends with an escaping backslash (an escaped line break). */
const endsWithEscape = (s: string): boolean => /(?:^|[^\\])(?:\\\\)*\\$/.test(s);

/** Text of a folded (`>`) block scalar, YAML 1.2.2 §8.1.3. */
function foldLines(lines: readonly string[]): string {
  let out = '';
  let blanks = 0;
  let prev: string | undefined;
  for (const line of lines) {
    if (line === '') {
      blanks++;
      continue;
    }
    if (prev === undefined) out += '\n'.repeat(blanks);
    else if (isWs(prev[0]) || isWs(line[0])) out += '\n'.repeat(blanks + 1);
    else out += blanks ? '\n'.repeat(blanks) : ' ';
    out += line;
    prev = line;
    blanks = 0;
  }
  return out;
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
          message: 'The string ends with a backslash.',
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
              message: `Two hex digits must follow \\x.`,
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
              message: `Four hex digits must follow \\u.`,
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
              message: `Eight hex digits must follow \\U.`,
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
              message: `U+${hex} is not a character.`,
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
            message: `YAML has no escape "\\${esc}". Use single quotes for text with plain backslashes, such as a Windows path.`,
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

/** A comment inside an inline collection. `at` is its place in the text with comments removed. */
interface FlowComment {
  at: number;
  text: string;
  /** Alone on its line, so it describes what follows. */
  ownLine: boolean;
}

const isEmptyPlain = (node: YamlNode): boolean =>
  node.kind === 'scalar' && node.style === 'plain' && node.raw === '' && !node.anchor;

/** `{{ name }}` without quotes: a mapping whose only key is a mapping, and no values anywhere. */
function isUnquotedTemplate(source: string, entries: readonly YamlMapEntry[]): boolean {
  const [entry] = entries;
  return (
    source.startsWith('{{') &&
    entries.length === 1 &&
    entry?.key.kind === 'map' &&
    entry.key.entries.length > 0 &&
    isEmptyPlain(entry.value) &&
    entry.key.entries.every((e) => isEmptyPlain(e.value))
  );
}

export interface YamlParseOptions {
  /** Accepts tags such as `!Ref`, which are valid YAML but have no meaning here. Values stay text. */
  customTags?: boolean;
}

class YamlParser {
  private lines: RawLine[];
  private idx = 0;
  private nodeCount = 0;
  private warnings: Diagnostic[] = [];
  /** Comments of the inline collection being parsed that have no entry yet, in order. */
  private flowComments: FlowComment[] = [];
  private flowLength = 0;

  constructor(
    private readonly input: string,
    private readonly ctx?: EngineContext,
    private readonly options: YamlParseOptions = {},
  ) {
    this.lines = splitPhysicalLines(input);
  }

  private bumpNode(pos: YamlPos): Diagnostic | null {
    this.nodeCount++;
    if (this.nodeCount > YAML_MAX_NODES) {
      return {
        severity: 'error',
        code: 'INPUT_TOO_COMPLEX',
        message: `The document has more than ${YAML_MAX_NODES.toLocaleString('en-US')} values.`,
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
        if (!m || !m[1]) return this.err(pos, 'YAML_INVALID_ANCHOR', 'A name must follow the &.');
        anchor = m[1];
        work = (m[2] ?? '').trim();
      } else if (work.startsWith('!')) {
        const m = /^(!\S*)(?:\s+(.*))?$/.exec(work);
        if (!m || !m[1])
          return this.err(pos, 'YAML_INVALID_TAG', 'This tag is not written correctly.');
        const tag = m[1];
        if (!this.options.customTags && !ALLOWED_CORE_TAGS.has(tag)) {
          return this.err(
            pos,
            'YAML_UNSUPPORTED_TAG',
            `The tag "${tag}" is not one of the standard YAML tags.`,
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

  /** Takes the comments before `rest`, the text that is still to be parsed. */
  private takeFlowComments(rest: string): FlowComment[] {
    const at = this.flowLength - rest.length;
    let count = 0;
    while ((this.flowComments[count]?.at ?? Infinity) <= at) count++;
    return this.flowComments.splice(0, count);
  }

  /**
   * Gives the comments after an entry to that entry when they end its line, and otherwise to the
   * next entry. Returns those for the next one.
   */
  private placeFlowComments(entry: YamlSeqItem | YamlMapEntry, rest: string): string[] {
    const found = this.takeFlowComments(rest);
    const [first] = found;
    if (first && !first.ownLine) {
      found.shift();
      const { value } = entry;
      const isBlock =
        (value.kind === 'seq' && value.items.length > 0) ||
        (value.kind === 'map' && value.entries.length > 0);
      if (value.inlineComment || (isBlock && !('key' in entry))) {
        entry.leadingComments = [...(entry.leadingComments ?? []), first.text];
      } else {
        value.inlineComment = first.text;
      }
    }
    return found.map((c) => c.text);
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
        if (!m || !m[1]) return this.err(pos, 'YAML_INVALID_ANCHOR', 'A name must follow the &.');
        anchor = m[1];
        s = s.slice(m[0].length).trimStart();
      } else if (s.startsWith('!')) {
        const m = /^(!\S*)/.exec(s);
        if (!m || !m[1])
          return this.err(pos, 'YAML_INVALID_TAG', 'This tag is not written correctly.');
        if (!this.options.customTags && !ALLOWED_CORE_TAGS.has(m[1])) {
          return this.err(
            pos,
            'YAML_UNSUPPORTED_TAG',
            `The tag "${m[1]}" is not one of the standard YAML tags.`,
          );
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
      if (!m || !m[1]) return this.err(pos, 'YAML_INVALID_ALIAS', 'A name must follow the *.');
      return {
        ok: true,
        node: { kind: 'alias', name: m[1], ...meta },
        rest: s.slice(m[0].length),
      };
    }

    if (s.startsWith('[')) {
      const items: YamlSeqItem[] = [];
      let cur = s.slice(1).trimStart();
      const opening = this.takeFlowComments(cur).map((c) => c.text);
      let pending: string[] = [];
      while (cur.length > 0 && !cur.startsWith(']')) {
        const elem = this.parseFlowValue(cur, pos, depth + 1);
        if (!elem.ok) return elem;
        cur = elem.rest.trimStart();
        if (cur.startsWith(':')) {
          // Single pair `[key: value]`, a mapping with one entry
          cur = cur.slice(1).trimStart();
          let value: YamlNode = this.nullNode(pos);
          if (!/^[,\]]/.test(cur)) {
            const valRes = this.parseFlowValue(cur, pos, depth + 1);
            if (!valRes.ok) return valRes;
            value = valRes.node;
            cur = valRes.rest.trimStart();
          }
          const entries = [{ key: elem.node, value, pos }];
          items.push({ value: { kind: 'map', flow: true, entries, pos }, pos });
        } else {
          items.push({ value: elem.node, pos });
        }
        if (cur.startsWith(',')) {
          cur = cur.slice(1).trimStart();
        } else if (!cur.startsWith(']')) {
          return this.err(
            pos,
            'YAML_UNCLOSED_FLOW',
            'Expected a comma or a closing ] in this list.',
          );
        }
        const item = items[items.length - 1];
        if (item) {
          if (pending.length) item.leadingComments = pending;
          pending = this.placeFlowComments(item, cur);
        }
      }
      if (!cur.startsWith(']')) {
        return this.err(pos, 'YAML_UNCLOSED_FLOW', 'This [ is never closed.');
      }
      return {
        ok: true,
        node: {
          kind: 'seq',
          flow: true,
          items,
          ...meta,
          ...(opening.length ? { leadingComments: opening } : {}),
          ...(pending.length ? { trailingComments: pending } : {}),
        },
        rest: cur.slice(1),
      };
    }

    if (s.startsWith('{')) {
      const entries: YamlMapEntry[] = [];
      const seenKeys = new Set<string>();
      let cur = s.slice(1).trimStart();
      const opening = this.takeFlowComments(cur).map((c) => c.text);
      let pending: string[] = [];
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
        this.warnDuplicateKey(seenKeys, keyRes.node, pos);
        const entry: YamlMapEntry = { key: keyRes.node, value: valNode, pos };
        entries.push(entry);
        if (cur.startsWith(',')) {
          cur = cur.slice(1).trimStart();
        } else if (!cur.startsWith('}')) {
          return this.err(pos, 'YAML_UNCLOSED_FLOW', 'Expected a comma or a closing } here.');
        }
        if (pending.length) entry.leadingComments = pending;
        pending = this.placeFlowComments(entry, cur);
      }
      if (!cur.startsWith('}')) {
        return this.err(pos, 'YAML_UNCLOSED_FLOW', 'This { is never closed.');
      }
      if (isUnquotedTemplate(s, entries)) {
        this.warnings.push({
          severity: 'warning',
          code: 'YAML_UNQUOTED_TEMPLATE',
          message:
            'YAML reads {{ … }} without quotes as an object, not as text. Put quotes around the value.',
          line: pos.line,
          column: pos.column,
          offset: pos.offset,
        });
      }
      return {
        ok: true,
        node: {
          kind: 'map',
          flow: true,
          entries,
          ...meta,
          ...(opening.length ? { leadingComments: opening } : {}),
          ...(pending.length ? { trailingComments: pending } : {}),
        },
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
              source: s.slice(0, i + 1),
              resolvedType: resolveCoreScalarTag(dec.value, 'double', explicitTag),
              ...meta,
            },
            rest: s.slice(i + 1),
          };
        }
        i++;
      }
      return this.err(pos, 'YAML_UNCLOSED_STRING', 'This string has no closing double quote.');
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
              source: s.slice(0, i + 1),
              resolvedType: resolveCoreScalarTag(val, 'single', explicitTag),
              ...meta,
            },
            rest: s.slice(i + 1),
          };
        }
        i++;
      }
      return this.err(pos, 'YAML_UNCLOSED_STRING', 'This string has no closing single quote.');
    }

    // Plain scalar inside flow context stops at comma / closing bracket or brace
    let end = 0;
    while (end < s.length) {
      const c = s[end] ?? '';
      if (c === ',' || c === ']' || c === '}') break;
      if (c === ':' && /^(?:[\s,\]}]|$)/.test(s.slice(end + 1, end + 2))) break;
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
      s.startsWith('*') ||
      s.startsWith('&') ||
      s.startsWith('!')
    ) {
      return this.parseFlowValue(s, pos, depth);
    }
    let end = 0;
    while (end < s.length) {
      const c = s[end] ?? '';
      if (c === ',' || c === '}') break;
      if (c === ':' && /^(?:[\s,\]}]|$)/.test(s.slice(end + 1, end + 2))) break;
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

  /** `parentIndent` bounds the lines a value may continue on; Infinity (keys) allows none. */
  private parseInlineScalarOrFlow(
    text: string,
    pos: YamlPos,
    depth: number,
    parentIndent = Infinity,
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
    const applyMeta = (node: YamlNode) => {
      if (anchor) node.anchor = anchor;
      if (explicitTag) node.explicitTag = explicitTag;
      if (inlineComment) node.inlineComment = inlineComment;
    };

    if (body.startsWith('|') || body.startsWith('>')) {
      const header = /^([|>])(?:([+-])([1-9])?|([1-9])([+-])?)?$/.exec(body);
      if (!header) {
        return this.err(
          pos,
          'YAML_SYNTAX_ERROR',
          'A value without quotes cannot start with | or >. Put quotes around it.',
        );
      }
      const digit = header[3] ?? header[4];
      const blockRes = this.consumeBlockScalar(
        header[1] === '>',
        (header[2] ?? header[5] ?? '') as BlockChomp,
        digit ? Number(digit) : null,
        parentIndent === Infinity ? -1 : parentIndent,
        pos,
      );
      if (!blockRes.ok) return blockRes;
      return {
        ok: true,
        node: {
          kind: 'scalar',
          raw: blockRes.value,
          value: blockRes.value,
          style: header[1] === '|' ? 'literal' : 'folded',
          resolvedType: 'str',
          block: { chomp: blockRes.chomp, lines: blockRes.lines },
          ...baseMeta,
        },
      };
    }

    if (body.startsWith('[') || body.startsWith('{')) {
      // Collect balanced flow text across subsequent lines if multiline
      // (the scan state carries over, so each line is read once).
      const comments: FlowComment[] = [];
      let closingComment: string | undefined;
      const scan = new FlowScan();
      const parts: string[] = [];
      let length = 0;
      const add = (separator: string, line: string) => {
        const { text: piece, comment } = scan.feed(line);
        parts.push(separator, piece);
        length += separator.length + piece.length;
        if (comment && scan.depth > 0) {
          comments.push({ at: length, text: comment, ownLine: piece === '' });
        } else if (comment) closingComment = comment;
      };
      add('', body);
      let blanks = 0;
      while (scan.depth > 0 && this.idx < this.lines.length) {
        const nextLine = this.lines[this.idx];
        if (!nextLine || isDocBoundary(nextLine.raw)) break;
        this.idx++;
        const content = nextLine.raw.trim();
        if (content === '') {
          blanks++;
          continue;
        }
        const last = parts.length - 1;
        const tail = parts[last] ?? '';
        if (scan.quote === '"' && endsWithEscape(tail)) {
          parts[last] = tail.slice(0, -1);
          length--;
          add('', content);
        } else {
          add(scan.quote && blanks ? '\n'.repeat(blanks) : ' ', content);
        }
        blanks = 0;
      }
      this.flowComments = comments;
      this.flowLength = length;
      const flowRes = this.parseFlowValue(parts.join(''), pos, depth);
      if (!flowRes.ok) return flowRes;
      if (flowRes.rest.trim().length > 0) {
        return this.err(
          pos,
          'YAML_SYNTAX_ERROR',
          `There is more text after the closing bracket: "${flowRes.rest.trim()}".`,
        );
      }
      applyMeta(flowRes.node);
      if (closingComment) flowRes.node.inlineComment = closingComment;
      return { ok: true, node: flowRes.node };
    }

    if (body.startsWith('*')) {
      const m = /^\*([^\s[\]{},]+)$/.exec(body);
      if (!m || !m[1])
        return this.err(pos, 'YAML_INVALID_ALIAS', `"${body}" is not a valid alias.`);
      return { ok: true, node: { kind: 'alias', name: m[1], ...baseMeta } };
    }

    if (body.startsWith('"') || body.startsWith("'")) {
      const joined = this.joinQuotedLines(body, parentIndent);
      const flowRes = this.parseFlowValue(joined ?? body, pos, depth);
      if (!flowRes.ok) return flowRes;
      const rest = flowRes.rest.trim();
      const restIsComment = joined !== null && rest.startsWith('#') && /^\s/.test(flowRes.rest);
      if (rest.length > 0 && !restIsComment) {
        return this.err(pos, 'YAML_SYNTAX_ERROR', `There is more text after the closing quote.`);
      }
      applyMeta(flowRes.node);
      if (restIsComment) flowRes.node.inlineComment = rest;
      if (joined !== null && flowRes.node.kind === 'scalar') delete flowRes.node.source;
      return { ok: true, node: flowRes.node };
    }

    if (findMappingColonOutsideQuotes(body) >= 0) {
      return this.err(
        pos,
        'YAML_SYNTAX_ERROR',
        'A value without quotes cannot contain a colon followed by a space. Put quotes around it.',
      );
    }

    const errNode = this.bumpNode(pos);
    if (errNode) return { ok: false, diagnostics: [errNode] };

    const plain =
      body.length > 0 && !inlineComment
        ? this.joinPlainLines(body, parentIndent)
        : { value: body, comment: undefined };
    return {
      ok: true,
      node: {
        kind: 'scalar',
        raw: plain.value,
        value: plain.value,
        style: 'plain',
        resolvedType: resolveCoreScalarTag(plain.value, 'plain', explicitTag),
        ...baseMeta,
        ...(plain.comment ? { inlineComment: plain.comment } : {}),
      },
    };
  }

  /**
   * Adds the lines an unquoted value continues on. A continuation that looks like a key or a list
   * item is left alone, so it is reported as an indentation error instead of joining the text.
   */
  private joinPlainLines(
    first: string,
    parentIndent: number,
  ): { value: string; comment: string | undefined } {
    let value = first;
    let blanks = 0;
    for (let i = this.idx; i < this.lines.length; i++) {
      const raw = this.lines[i]?.raw ?? '';
      const content = raw.trim();
      if (content === '') {
        blanks++;
        continue;
      }
      const indent = raw.length - raw.trimStart().length;
      if (
        isDocBoundary(raw) ||
        indent <= parentIndent ||
        /^ *\t/.test(raw) ||
        content.startsWith('#') ||
        /^[-?](?:\s|$)/.test(content)
      )
        break;
      // Quotes have no meaning in the middle of an unquoted value.
      if (/:(?:\s|$)/.test(content)) break;
      const hash = /\s#/.exec(content);
      value +=
        (blanks ? '\n'.repeat(blanks) : ' ') +
        (hash ? content.slice(0, hash.index).trimEnd() : content);
      blanks = 0;
      this.idx = i + 1;
      if (hash) return { value, comment: content.slice(hash.index + 1) };
    }
    return { value, comment: undefined };
  }

  /** Joins a quoted value that closes on a later line; null when it is closed already or never. */
  private joinQuotedLines(first: string, parentIndent: number): string | null {
    const quote = first[0] ?? '';
    const isClosed = (s: string, from: number): boolean => {
      for (let i = from; i < s.length; i++) {
        if (quote === '"' && s[i] === '\\') i++;
        else if (s[i] === quote) {
          if (quote === "'" && s[i + 1] === "'") i++;
          else return true;
        }
      }
      return false;
    };
    if (isClosed(first, 1)) return null;
    const parts = [first];
    let blanks = 0;
    for (let i = this.idx; i < this.lines.length; i++) {
      const raw = this.lines[i]?.raw ?? '';
      const content = raw.trim();
      if (content === '') {
        blanks++;
        continue;
      }
      const indent = raw.length - raw.trimStart().length;
      if (isDocBoundary(raw) || indent <= parentIndent) return null;
      const last = parts.length - 1;
      const tail = parts[last] ?? '';
      if (quote === '"' && blanks === 0 && endsWithEscape(tail)) parts[last] = tail.slice(0, -1);
      else parts.push(blanks ? '\n'.repeat(blanks) : ' ');
      parts.push(content);
      blanks = 0;
      if (isClosed(content, 0)) {
        this.idx = i + 1;
        return parts.join('');
      }
    }
    return null;
  }

  private consumeBlockScalar(
    folded: boolean,
    chomp: BlockChomp,
    digit: number | null,
    parentIndent: number,
    pos: YamlPos,
  ): { ok: true; value: string; chomp: BlockChomp; lines: string[] } | YamlParseError {
    const errNode = this.bumpNode(pos);
    if (errNode) return { ok: false, diagnostics: [errNode] };

    let contentIndent = digit === null ? -1 : parentIndent + digit;
    const lines: string[] = [];

    while (this.idx < this.lines.length) {
      const line = this.lines[this.idx];
      if (!line || isDocBoundary(line.raw)) break;
      const indent = /^ */.exec(line.raw)?.[0].length ?? 0;

      if (line.raw.trim().length === 0) {
        const extra = contentIndent >= 0 ? line.raw.slice(contentIndent) : '';
        lines.push(extra);
        this.idx++;
        continue;
      }
      const limit = contentIndent === -1 ? parentIndent + 1 : contentIndent;
      if (indent < limit) {
        // A tab where indentation is still expected; after it, tabs are ordinary text.
        const tabCheck = countIndentAndCheckTabs(line);
        if (tabCheck.error && indent > parentIndent) {
          return { ok: false, diagnostics: [tabCheck.error] };
        }
        break;
      }
      if (contentIndent === -1) contentIndent = indent;
      lines.push(line.raw.slice(contentIndent));
      this.idx++;
    }

    let trailing = 0;
    while (lines.length > 0 && lines[lines.length - 1] === '') {
      lines.pop();
      trailing++;
    }
    const atEnd = this.idx >= this.lines.length;
    // The last physical line has no line break after it, so it is not an empty content line.
    if (atEnd && trailing > 0) trailing--;

    const body = folded ? foldLines(lines) : lines.join('\n');
    const value =
      chomp === '+'
        ? `${body}${'\n'.repeat(trailing + (lines.length > 0 ? 1 : 0))}`
        : chomp === '-' || lines.length === 0
          ? body
          : `${body}\n`;
    if (chomp === '+') for (let i = 0; i < trailing; i++) lines.push('');
    return { ok: true, value, chomp, lines };
  }

  private peekNextContentInfo():
    | { ok: true; kind: 'eof' | 'doc-boundary' | 'line'; indent: number; line?: RawLine }
    | YamlParseError {
    for (let scan = this.idx; scan < this.lines.length; scan++) {
      const line = this.lines[scan];
      if (!line) break;
      const trimmed = line.raw.trim();
      if (trimmed.length === 0) continue;
      const tabCheck = countIndentAndCheckTabs(line);
      if (tabCheck.error) return { ok: false, diagnostics: [tabCheck.error] };
      if (trimmed.startsWith('#')) continue;
      if (isDocBoundary(line.raw)) return { ok: true, kind: 'doc-boundary', indent: -1, line };
      return { ok: true, kind: 'line', indent: tabCheck.indent, line };
    }
    return { ok: true, kind: 'eof', indent: -1 };
  }

  /** Moves past blank lines and the comments indented at least `minIndent`. */
  private takeComments(minIndent = 0): string[] {
    const comments: string[] = [];
    let end = this.idx;
    for (let i = this.idx; i < this.lines.length; i++) {
      const raw = this.lines[i]?.raw ?? '';
      const trimmed = raw.trim();
      if (trimmed.length > 0) {
        if (!trimmed.startsWith('#') || raw.length - raw.trimStart().length < minIndent) break;
        comments.push(trimmed);
      }
      end = i + 1;
    }
    this.idx = end;
    return comments;
  }

  /** Comments that close a block: at least as deep as it, and deeper than what follows. */
  private takeTrailingComments(blockIndent: number, nextIndent: number): string[] {
    return this.takeComments(Math.max(blockIndent, nextIndent + 1));
  }

  private nullNode(pos: YamlPos): YamlScalarNode {
    return { kind: 'scalar', raw: '', value: '', style: 'plain', resolvedType: 'null', pos };
  }

  /** Parses what follows `key:`, `-`, `?` or `---`, on the same line or as a block below it. */
  private parseValue(
    text: string,
    pos: YamlPos,
    parentIndent: number,
    depth: number,
    allowSameIndentSeq = false,
  ): { ok: true; node: YamlNode } | YamlParseError {
    const props = this.stripPropsAndComment(text, pos);
    if (!props.ok) return props;
    if (props.body.length > 0) return this.parseInlineScalarOrFlow(text, pos, depth, parentIndent);

    let minIndent = parentIndent + 1;
    if (allowSameIndentSeq) {
      const next = this.peekNextContentInfo();
      if (!next.ok) return next;
      const isSeq = /^-(?:\s|$)/.test(next.line?.raw.slice(parentIndent) ?? '');
      if (next.kind === 'line' && next.indent === parentIndent && isSeq) minIndent = parentIndent;
    }
    const child = this.parseBlock(minIndent, depth);
    if (!child.ok) return child;
    const { node } = child;
    if ((props.anchor && node.anchor) || (props.explicitTag && node.explicitTag)) {
      return this.err(pos, 'YAML_SYNTAX_ERROR', 'A value can have only one anchor and one tag.');
    }
    if (node.kind === 'alias' && (props.anchor || props.explicitTag)) {
      return this.err(pos, 'YAML_SYNTAX_ERROR', 'An alias cannot have its own anchor or tag.');
    }
    if (props.anchor) node.anchor = props.anchor;
    if (props.explicitTag) {
      node.explicitTag = props.explicitTag;
      if (node.kind === 'scalar') {
        node.resolvedType = resolveCoreScalarTag(node.value, node.style, props.explicitTag);
      }
    }
    if (props.inlineComment) {
      const isCollection = node.kind === 'seq' || node.kind === 'map';
      if (node.inlineComment || (node.leadingComments && !isCollection)) {
        node.leadingComments = [props.inlineComment, ...(node.leadingComments ?? [])];
      } else {
        node.inlineComment = props.inlineComment;
      }
    }
    return child;
  }

  /** Parses the rest of the current line after a `-`, `?` or `:` in column `indent`. */
  private parseAfterIndicator(
    line: RawLine,
    indent: number,
    pos: YamlPos,
    depth: number,
  ): { ok: true; node: YamlNode } | YamlParseError {
    const rest = line.raw.slice(indent + 1).trimStart();
    if (/^[-?](?:\s|$)/.test(rest) || findMappingColonOutsideQuotes(rest) >= 0) {
      // `- key: value` and `- - item`: read the rest of the line as a block of its own, with
      // the indicator replaced by a space so that columns and offsets stay the same.
      const column = line.raw.length - rest.length;
      this.lines[this.idx] = { ...line, raw: ' '.repeat(column) + rest };
      return this.parseBlock(column, depth);
    }
    this.idx++;
    return this.parseValue(rest, pos, indent, depth, line.raw[indent] === ':');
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
        `The document is nested more than ${YAML_MAX_DEPTH} levels deep.`,
      );
    }

    const peek = this.peekNextContentInfo();
    if (!peek.ok) return peek;
    if (peek.kind !== 'line' || !peek.line || peek.indent < minIndent) {
      // Pending comments stay where they are: they describe the next entry, not this empty value.
      return {
        ok: true,
        node: this.nullNode(
          peek.line
            ? { line: peek.line.lineNo, column: 1, offset: peek.line.offset }
            : { line: this.lines.length, column: 1, offset: this.input.length },
        ),
      };
    }

    const leadingComments = this.takeComments();
    const blockIndent = peek.indent;
    const content = peek.line.raw.slice(blockIndent);
    let res: { ok: true; node: YamlNode } | YamlParseError;
    if (/^-(?:\s|$)/.test(content)) {
      res = this.parseBlockSeq(blockIndent, depth);
    } else if (/^\?(?:\s|$)/.test(content) || findMappingColonOutsideQuotes(content) >= 0) {
      res = this.parseBlockMap(blockIndent, depth);
    } else {
      this.idx++;
      const pos: YamlPos = {
        line: peek.line.lineNo,
        column: blockIndent + 1,
        offset: peek.line.offset + blockIndent,
      };
      res = this.parseValue(content, pos, minIndent - 1, depth + 1);
    }
    if (res.ok && leadingComments.length) {
      res.node.leadingComments = [...leadingComments, ...(res.node.leadingComments ?? [])];
    }
    return res;
  }

  private parseBlockSeq(
    seqIndent: number,
    depth: number,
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
    let trailingComments: string[];
    for (;;) {
      const peek = this.peekNextContentInfo();
      if (!peek.ok) return peek;
      const content = peek.line?.raw.slice(seqIndent) ?? '';
      const isItem = /^-(?:\s|$)/.test(content);
      if (
        peek.kind !== 'line' ||
        !peek.line ||
        peek.indent < seqIndent ||
        (peek.indent === seqIndent && !isItem)
      ) {
        trailingComments = this.takeTrailingComments(seqIndent, peek.indent);
        break;
      }
      if (peek.indent > seqIndent) {
        return this.err(
          {
            line: peek.line.lineNo,
            column: peek.indent + 1,
            offset: peek.line.offset + peek.indent,
          },
          'YAML_BAD_INDENT',
          'This line is indented differently from the list items above it.',
        );
      }

      const itemComments = this.takeComments();
      const itemPos: YamlPos = {
        line: peek.line.lineNo,
        column: seqIndent + 1,
        offset: peek.line.offset + seqIndent,
      };
      const valRes = this.parseAfterIndicator(peek.line, seqIndent, itemPos, depth + 1);
      if (!valRes.ok) return valRes;
      items.push({
        value: valRes.node,
        pos: itemPos,
        ...(itemComments.length ? { leadingComments: itemComments } : {}),
      });
    }

    return {
      ok: true,
      node: {
        kind: 'seq',
        flow: false,
        items,
        pos: startPos,
        ...(trailingComments.length ? { trailingComments } : {}),
      },
    };
  }

  private warnDuplicateKey(seen: Set<string>, key: YamlNode, pos: YamlPos): void {
    if (key.kind !== 'scalar') return;
    const label = `${key.resolvedType}:${key.value}`;
    if (seen.has(label)) {
      this.warnings.push({
        severity: 'warning',
        code: 'YAML_DUPLICATE_KEY',
        message: `The key "${key.value}" is used twice in the same place.`,
        line: pos.line,
        column: pos.column,
        offset: pos.offset,
      });
    }
    seen.add(label);
  }

  private parseBlockMap(
    mapIndent: number,
    depth: number,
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
    let trailingComments: string[];

    for (;;) {
      const peek = this.peekNextContentInfo();
      if (!peek.ok) return peek;
      const content = peek.line?.raw.slice(mapIndent) ?? '';
      if (
        peek.kind !== 'line' ||
        !peek.line ||
        peek.indent < mapIndent ||
        (peek.indent === mapIndent && /^-(?:\s|$)/.test(content))
      ) {
        trailingComments = this.takeTrailingComments(mapIndent, peek.indent);
        break;
      }
      if (peek.indent > mapIndent) {
        return this.err(
          {
            line: peek.line.lineNo,
            column: peek.indent + 1,
            offset: peek.line.offset + peek.indent,
          },
          'YAML_BAD_INDENT',
          'This line is indented differently from the keys above it.',
        );
      }

      const entryComments = this.takeComments();
      const entryPos: YamlPos = {
        line: peek.line.lineNo,
        column: mapIndent + 1,
        offset: peek.line.offset + mapIndent,
      };

      let key: YamlNode;
      let value: YamlNode;
      if (/^\?(?:\s|$)/.test(content)) {
        // Explicit key `? <key>` followed by `: <value>`
        const keyRes = this.parseAfterIndicator(peek.line, mapIndent, entryPos, depth + 1);
        if (!keyRes.ok) return keyRes;
        key = keyRes.node;
        value = this.nullNode(entryPos);
        const next = this.peekNextContentInfo();
        if (!next.ok) return next;
        const nextContent = next.line?.raw.slice(mapIndent) ?? '';
        if (
          next.kind === 'line' &&
          next.line &&
          next.indent === mapIndent &&
          /^:(?:\s|$)/.test(nextContent)
        ) {
          entryComments.push(...this.takeComments());
          const valRes = this.parseAfterIndicator(next.line, mapIndent, entryPos, depth + 1);
          if (!valRes.ok) return valRes;
          value = valRes.node;
        }
      } else {
        this.idx++;
        const colonIdx = findMappingColonOutsideQuotes(content);
        if (colonIdx < 0) {
          return this.err(
            entryPos,
            'YAML_SYNTAX_ERROR',
            'Expected a key with a colon and a space after it, as in port: 8080.',
          );
        }
        const keyRes = this.parseInlineScalarOrFlow(
          content.slice(0, colonIdx).trim(),
          entryPos,
          depth + 1,
        );
        if (!keyRes.ok) return keyRes;
        key = keyRes.node;
        const valueText = content.slice(colonIdx + 1).trimStart();
        const valRes = this.parseValue(valueText, entryPos, mapIndent, depth + 1, true);
        if (!valRes.ok) return valRes;
        value = valRes.node;
      }
      this.warnDuplicateKey(seenKeys, key, entryPos);
      entries.push({
        key,
        value,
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
        ...(trailingComments.length ? { trailingComments } : {}),
      },
    };
  }

  public parseStream(): YamlParseSuccess | YamlParseError {
    const documents: YamlDocument[] = [];
    const emptyDocument = (leadingComments: string[]): YamlDocument => ({
      directives: [],
      explicitStart: false,
      explicitEnd: false,
      leadingComments,
      endComments: [],
      trailingComments: [],
      root: this.nullNode({ line: 1, column: 1, offset: 0 }),
    });

    while (this.idx < this.lines.length) {
      const last = documents[documents.length - 1];
      const leadingComments = this.takeComments();
      if (this.idx >= this.lines.length) {
        if (last) last.trailingComments.push(...leadingComments);
        else if (leadingComments.length > 0) documents.push(emptyDocument(leadingComments));
        break;
      }

      const directives: string[] = [];
      while (this.lines[this.idx]?.raw.startsWith('%')) {
        directives.push(this.lines[this.idx]?.raw.trimEnd() ?? '');
        this.idx++;
        leadingComments.push(...this.takeComments());
      }

      const peek = this.peekNextContentInfo();
      if (!peek.ok) return peek;
      const marker = peek.kind === 'doc-boundary' ? peek.line : undefined;
      if (directives.length > 0 && !marker?.raw.startsWith('---')) {
        const at = this.lines[this.idx - 1];
        return this.err(
          { line: at?.lineNo ?? 1, column: 1, offset: at?.offset ?? 0 },
          'YAML_SYNTAX_ERROR',
          'A "%" directive must be followed by a "---" line.',
        );
      }
      if (marker?.raw.startsWith('...')) {
        this.idx++;
        if (last) {
          last.explicitEnd = true;
          last.endComments.push(...leadingComments);
        }
        continue;
      }

      let rootRes: { ok: true; node: YamlNode } | YamlParseError;
      let startComment: string | undefined;
      if (marker) {
        this.idx++;
        let afterMarker = marker.raw.slice(3).trim();
        if (afterMarker.startsWith('#')) {
          startComment = afterMarker;
          afterMarker = '';
        }
        const pos: YamlPos = { line: marker.lineNo, column: 5, offset: marker.offset + 4 };
        rootRes = this.parseValue(afterMarker, pos, -1, 0);
      } else {
        rootRes = this.parseBlock(0, 0);
      }
      if (!rootRes.ok) return rootRes;

      const after = this.peekNextContentInfo();
      if (!after.ok) return after;
      if (after.kind === 'line' && after.line) {
        const pos: YamlPos = {
          line: after.line.lineNo,
          column: after.indent + 1,
          offset: after.line.offset + after.indent,
        };
        return this.err(
          pos,
          'YAML_SYNTAX_ERROR',
          'This line does not fit the value above it. Check the indentation, and that the ":" after each key is followed by a space.',
        );
      }
      const endComments = this.takeComments();
      let explicitEnd = false;
      if (after.line?.raw.startsWith('...')) {
        explicitEnd = true;
        this.idx++;
      }

      documents.push({
        directives,
        explicitStart: marker !== undefined,
        explicitEnd,
        leadingComments,
        ...(startComment ? { startComment } : {}),
        endComments,
        trailingComments: [],
        root: rootRes.node,
      });
    }

    if (documents.length === 0) documents.push(emptyDocument([]));

    this.ctx?.progress(this.lines.length, this.lines.length);
    return { ok: true, documents, diagnostics: this.warnings };
  }
}

export function parseYamlDocuments(
  input: string,
  ctx?: EngineContext,
  options: YamlParseOptions = {},
): YamlParseSuccess | YamlParseError {
  const bytes = utf8ByteLength(input);
  if (bytes > YAML_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `The input is larger than the ${formatBytes(YAML_HARD_BYTES)} limit.`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }
  return new YamlParser(input, ctx, options).parseStream();
}
