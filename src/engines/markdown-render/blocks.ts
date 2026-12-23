/**
 * Block half of the Markdown parser: CommonMark 0.31.2 §4–5 plus GitHub Flavored Markdown tables and
 * task lists. Works line by line on a stack of open blocks, as the appendix of the specification
 * describes, and parses inline text only after all link definitions are known.
 */
import type { Align, Block, Inline, ListItem } from './ast';
import {
  normalizeLabel,
  parseInline,
  scanDestination,
  scanLabel,
  scanTitle,
  skipSpace,
  TAG_LINE,
  unescapeMarkdown,
  type InlineContext,
  type Reference,
} from './inline';

/** Quotes and list levels inside each other; deeper markers stay ordinary text. */
export const MAX_BLOCK_DEPTH = 50;
/** Elements in one document. Reached only by input written to be expensive. */
export const MAX_NODES = 1_000_000;

export class TooComplexError extends Error {}

export interface ParsedMarkdown {
  blocks: Block[];
  nodes: number;
  tooDeep: boolean;
}

interface ListData {
  ordered: boolean;
  /** `-`, `+`, `*`, `.` or `)`. */
  marker: string;
  start: number;
  /** Columns that a line must be indented to stay inside the item. */
  indent: number;
}

type OpenKind =
  | 'document'
  | 'quote'
  | 'list'
  | 'item'
  | 'paragraph'
  | 'heading'
  | 'code'
  | 'html'
  | 'rule'
  | 'table';

interface Open {
  kind: OpenKind;
  parent: Open | null;
  children: Open[];
  open: boolean;
  startLine: number;
  endLine: number;
  /** Lines of text, joined when the block closes. */
  lines: string[];
  text: string;
  level: number;
  info: string;
  fence: { char: string; length: number; indent: number } | null;
  htmlEnd: RegExp | null;
  list: ListData;
  align: Align[];
  rows: string[][];
}

const NO_LIST: ListData = { ordered: false, marker: '', start: 1, indent: 0 };
const THEMATIC_BREAK = /^(?:\*[ \t]*){3,}$|^(?:_[ \t]*){3,}$|^(?:-[ \t]*){3,}$/;
const ATX_HEADING = /^#{1,6}(?:[ \t]+|$)/;
const OPENING_FENCE = /^(?:`{3,}(?!.*`)|~{3,})/;
const SETEXT_LINE = /^(?:=+|-+)[ \t]*$/;
const BULLET = /^[*+-]/;
const ORDERED = /^(\d{1,9})([.)])/;
const DELIMITER_ROW = /^\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const HTML_BLOCKS: readonly (readonly [open: RegExp, close: RegExp | null])[] = [
  [/^<(?:script|pre|textarea|style)(?:[\s>]|$)/i, /<\/(?:script|pre|textarea|style)>/i],
  [/^<!--/, /-->/],
  [/^<\?/, /\?>/],
  [/^<![A-Za-z]/, />/],
  [/^<!\[CDATA\[/, /\]\]>/],
  [
    /^<\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[123456]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|section|search|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(?:\s|\/?>|$)/i,
    null,
  ],
  [TAG_LINE, null],
];

/** Splits a table row at unescaped pipes. Escaped pipes lose their backslash, also in code. */
function splitRow(line: string): string[] {
  const row = line.trim();
  const cells: string[] = [];
  let cell = '';
  let from = row.startsWith('|') ? 1 : 0;
  for (let i = from; i < row.length; i++) {
    const c = row[i];
    if (c === '\\' && row[i + 1] === '|') {
      cell += row.slice(from, i);
      from = ++i;
    } else if (c === '\\') i++;
    else if (c === '|') {
      cells.push((cell + row.slice(from, i)).trim());
      cell = '';
      from = i + 1;
    }
  }
  const last = (cell + row.slice(from)).trim();
  if (last !== '' || !row.endsWith('|') || cells.length === 0) cells.push(last);
  return cells;
}

export function parseMarkdown(source: string): ParsedMarkdown {
  const references = new Map<string, Reference>();
  const ctx: InlineContext = {
    references,
    expansionLeft: Math.max(100_000, source.length),
    nodes: 0,
    tooDeep: false,
  };

  let lineNumber = 0;
  let line = '';
  let offset = 0;
  let column = 0;
  let nonspace = 0;
  let nonspaceColumn = 0;
  let indent = 0;
  let blank = false;
  let insideTab = false;
  let depth = 0;

  const open = (kind: OpenKind, parent: Open | null, startLine: number): Open => ({
    kind,
    parent,
    children: [],
    open: true,
    startLine,
    endLine: startLine,
    lines: [],
    text: '',
    level: 0,
    info: '',
    fence: null,
    htmlEnd: null,
    list: NO_LIST,
    align: [],
    rows: [],
  });
  const root = open('document', null, 1);
  let tip = root;

  function findNonspace(): void {
    let i = offset;
    let cols = column;
    for (; i < line.length; i++) {
      const c = line[i];
      if (c === ' ') cols++;
      else if (c === '\t') cols += 4 - (cols % 4);
      else break;
    }
    blank = i >= line.length;
    nonspace = i;
    nonspaceColumn = cols;
    indent = cols - column;
  }

  function advanceToNonspace(): void {
    offset = nonspace;
    column = nonspaceColumn;
    insideTab = false;
  }

  /** Moves forward by characters, or by columns, which may end inside a tab. */
  function advance(count: number, columns = false): void {
    while (count > 0 && offset < line.length) {
      if (line[offset] === '\t') {
        const toStop = 4 - (column % 4);
        if (columns) {
          insideTab = toStop > count;
          const step = Math.min(count, toStop);
          column += step;
          if (!insideTab) offset++;
          count -= step;
        } else {
          insideTab = false;
          column += toStop;
          offset++;
          count--;
        }
      } else {
        insideTab = false;
        offset++;
        column++;
        count--;
      }
    }
  }

  function restOfLine(): string {
    if (!insideTab) return line.slice(offset);
    const spaces = 4 - (column % 4);
    insideTab = false;
    return ' '.repeat(spaces) + line.slice(offset + 1);
  }

  const isContainer = (b: Open): boolean =>
    b.kind === 'document' || b.kind === 'quote' || b.kind === 'item';
  const isNestable = (kind: OpenKind): boolean => kind === 'quote' || kind === 'item';

  /** Removes link definitions from the start of a paragraph. False when nothing else is left. */
  function takeDefinitions(b: Open): boolean {
    let text = b.lines.join('\n');
    let at = 0;
    while (text[at] === '[') {
      const end = readDefinition(text, at);
      if (end < 0) break;
      at = end;
    }
    if (at > 0) {
      text = text.slice(at);
      b.lines = text === '' ? [] : text.split('\n');
    }
    return text.trim() !== '';
  }

  /** Position after the definition at `at`, or -1. */
  function readDefinition(text: string, at: number): number {
    const labelEnd = scanLabel(text, at);
    if (labelEnd < 0 || text[labelEnd] !== ':') return -1;
    const label = normalizeLabel(text.slice(at + 1, labelEnd - 1));
    if (label === '') return -1;
    const destinationAt = skipSpace(text, labelEnd + 1);
    const destination = scanDestination(text, destinationAt);
    if (!destination || destination.end === destinationAt) return -1;
    const lineEnd = (from: number): number => {
      let i = from;
      while (text[i] === ' ' || text[i] === '\t') i++;
      return i >= text.length ? i : text[i] === '\n' ? i + 1 : -1;
    };
    const titleAt = skipSpace(text, destination.end);
    const title = titleAt > destination.end ? scanTitle(text, titleAt) : null;
    let end = title ? lineEnd(title.end) : -1;
    const withTitle = end >= 0;
    if (!withTitle) end = lineEnd(destination.end);
    if (end < 0) return -1;
    if (!references.has(label))
      references.set(label, {
        href: destination.value,
        title: withTitle ? (title?.value ?? '') : '',
      });
    return end;
  }

  function close(b: Open, endLine: number): void {
    const parent = b.parent;
    b.open = false;
    b.endLine = endLine;
    if (isNestable(b.kind)) depth--;
    switch (b.kind) {
      case 'paragraph':
        if (!takeDefinitions(b)) parent?.children.pop();
        else b.text = b.lines.join('\n');
        break;
      case 'code':
        if (b.fence) {
          b.info = unescapeMarkdown((b.lines.shift() ?? '').trim());
        } else {
          while (b.lines.length > 0 && /^[ \t]*$/.test(b.lines.at(-1) ?? '')) b.lines.pop();
          b.endLine = b.startLine + b.lines.length - 1;
        }
        b.text = b.lines.map((l) => `${l}\n`).join('');
        break;
      case 'html':
        b.text = b.lines.join('\n').replace(/(?:\n[ \t]*)+$/, '');
        break;
      case 'item':
        // An empty item ends where it starts, even when blank lines follow.
        b.endLine = b.children.at(-1)?.endLine ?? b.startLine;
        break;
      case 'list':
        b.endLine = b.children.at(-1)?.endLine ?? endLine;
        break;
      default:
    }
    b.lines = [];
    tip = parent ?? root;
  }

  function add(kind: OpenKind): Open {
    // Anything but a list fits in a container; a list holds only items.
    while (!(kind === 'item' ? tip.kind === 'list' : isContainer(tip))) close(tip, lineNumber - 1);
    const b = open(kind, tip, lineNumber);
    tip.children.push(b);
    if (++ctx.nodes > MAX_NODES) throw new TooComplexError();
    if (isNestable(kind)) depth++;
    tip = b;
    return b;
  }

  /** Whether an open block goes on in this line: 'yes', 'no', or 'done' when it used up the line. */
  function continues(b: Open): 'yes' | 'no' | 'done' {
    switch (b.kind) {
      case 'quote':
        if (indent > 3 || line[nonspace] !== '>') return 'no';
        advanceToNonspace();
        advance(1);
        if (line[offset] === ' ' || line[offset] === '\t') advance(1, true);
        return 'yes';
      case 'item':
        if (blank) {
          if (b.children.length === 0) return 'no'; // an item starts with at most one blank line
          advanceToNonspace();
        } else if (indent >= b.list.indent) advance(b.list.indent, true);
        else return 'no';
        return 'yes';
      case 'heading':
      case 'rule':
        return 'no';
      case 'paragraph':
      case 'table':
        return blank ? 'no' : 'yes';
      case 'html':
        return blank && b.htmlEnd === null ? 'no' : 'yes';
      case 'code': {
        const { fence } = b;
        if (!fence) {
          if (indent >= 4) advance(4, true);
          else if (blank) advanceToNonspace();
          else return 'no';
          return 'yes';
        }
        const closing =
          indent <= 3 ? /^(?:`{3,}|~{3,})(?=[ \t]*$)/.exec(line.slice(nonspace)) : null;
        if (closing && closing[0][0] === fence.char && closing[0].length >= fence.length) {
          close(b, lineNumber);
          return 'done';
        }
        for (let i = fence.indent; i > 0 && /[ \t]/.test(line[offset] ?? ''); i--) advance(1, true);
        return 'yes';
      }
      default:
        return 'yes';
    }
  }

  function parseListMarker(container: Open): ListData | null {
    const rest = line.slice(nonspace);
    const bullet = BULLET.exec(rest);
    const ordered = bullet ? null : ORDERED.exec(rest);
    const marker = bullet?.[0] ?? ordered?.[0];
    if (marker === undefined) return null;
    const after = rest[marker.length];
    if (after !== undefined && after !== ' ' && after !== '\t') return null;
    if (container.kind === 'paragraph') {
      if (rest.slice(marker.length).trim() === '') return null;
      if (ordered && Number(ordered[1]) !== 1) return null;
    }
    const markerIndent = indent;
    advanceToNonspace();
    advance(marker.length, true);
    const afterColumn = column;
    const saved = { offset, column, insideTab };
    do advance(1, true);
    while (column - afterColumn < 5 && /[ \t]/.test(line[offset] ?? ''));
    const empty = offset >= line.length || line.slice(offset).trim() === '';
    const spaces = column - afterColumn;
    let padding = marker.length + spaces;
    if (spaces >= 5 || spaces < 1 || empty) {
      padding = marker.length + 1;
      ({ offset, column, insideTab } = saved);
      if (/[ \t]/.test(line[offset] ?? '')) advance(1, true);
    }
    return {
      ordered: ordered !== null,
      marker: ordered?.[2] ?? marker,
      start: ordered ? Number(ordered[1]) : 1,
      indent: markerIndent + padding,
    };
  }

  /** Turns the last line of a paragraph into a table header, if this line is its delimiter row. */
  function startTable(container: Open): boolean {
    const rest = line.slice(nonspace);
    if (!/[|:]/.test(rest) || !DELIMITER_ROW.test(rest)) return false;
    const headerLine = container.lines.at(-1) ?? '';
    const head = splitRow(headerLine);
    const marks = splitRow(rest);
    if (head.length !== marks.length || headerLine.trim() === '|') return false;
    container.lines.pop();
    closeUnmatched();
    if (container.lines.length === 0) {
      container.parent?.children.pop();
      container.open = false;
      tip = container.parent ?? root;
    } else close(container, lineNumber - 2);
    const table = add('table');
    table.startLine = lineNumber - 1;
    table.align = marks.map((m) =>
      m.startsWith(':') ? (m.endsWith(':') ? 'center' : 'left') : m.endsWith(':') ? 'right' : null,
    );
    table.rows.push(head);
    offset = line.length;
    return true;
  }

  let oldTip = root;
  let lastMatched = root;
  let allClosed = true;

  function closeUnmatched(): void {
    if (allClosed) return;
    while (oldTip !== lastMatched) {
      const { parent } = oldTip;
      close(oldTip, lineNumber - 1);
      oldTip = parent ?? root;
    }
    allClosed = true;
  }

  /** Tries to start a block here: 'container', 'leaf' (the rest of the line is its text) or 'none'. */
  function startBlock(container: Open): 'container' | 'leaf' | 'none' {
    const rest = line.slice(nonspace);
    if (indent >= 4) {
      if (tip.kind === 'paragraph' || blank) return 'none';
      advance(4, true);
      closeUnmatched();
      add('code');
      return 'leaf';
    }
    const nestable = depth < MAX_BLOCK_DEPTH;
    if (rest.startsWith('>')) {
      if (!nestable) {
        ctx.tooDeep = true;
        return 'none';
      }
      advanceToNonspace();
      advance(1);
      if (line[offset] === ' ' || line[offset] === '\t') advance(1, true);
      closeUnmatched();
      add('quote');
      return 'container';
    }
    const atx = ATX_HEADING.exec(rest);
    if (atx) {
      advanceToNonspace();
      advance(atx[0].length);
      closeUnmatched();
      const heading = add('heading');
      heading.level = atx[0].trim().length;
      heading.text = trimClosingHashes(line.slice(offset));
      offset = line.length;
      return 'leaf';
    }
    const fence = OPENING_FENCE.exec(rest);
    if (fence) {
      const [ticks] = fence;
      const fenceIndent = indent;
      closeUnmatched();
      const code = add('code');
      code.fence = { char: ticks[0] ?? '`', length: ticks.length, indent: fenceIndent };
      advanceToNonspace();
      advance(ticks.length);
      return 'leaf';
    }
    if (rest.startsWith('<')) {
      for (const [i, [start, end]] of HTML_BLOCKS.entries()) {
        // Type 7 cannot interrupt a paragraph, not even a lazy one.
        if (
          i === 6 &&
          (container.kind === 'paragraph' || (!allClosed && !blank && tip.kind === 'paragraph'))
        )
          break;
        if (!start.test(rest)) continue;
        closeUnmatched();
        add('html').htmlEnd = end;
        return 'leaf'; // keeps the leading spaces
      }
    }
    if (container.kind === 'paragraph') {
      if (SETEXT_LINE.test(rest)) {
        closeUnmatched();
        if (takeDefinitions(container)) {
          container.kind = 'heading';
          container.level = rest.startsWith('=') ? 1 : 2;
          container.text = container.lines.join('\n');
          offset = line.length;
          return 'leaf';
        }
        return 'none';
      }
    }
    if (THEMATIC_BREAK.test(rest)) {
      closeUnmatched();
      add('rule');
      offset = line.length;
      return 'leaf';
    }
    const data = nestable ? parseListMarker(container) : null;
    if (!data) {
      if (!nestable && /^(?:[*+-]|\d{1,9}[.)])[ \t]/.test(rest)) ctx.tooDeep = true;
      return container.kind === 'paragraph' && startTable(container) ? 'leaf' : 'none';
    }
    closeUnmatched();
    if (
      tip.kind !== 'list' ||
      container.kind !== 'list' ||
      tip.list.ordered !== data.ordered ||
      tip.list.marker !== data.marker
    )
      add('list').list = data;
    add('item').list = data;
    return 'container';
  }

  function readLine(text: string): void {
    line = text;
    lineNumber++;
    offset = column = 0;
    insideTab = false;
    oldTip = tip;
    let container = root;
    for (let child = root.children.at(-1); child?.open; child = container.children.at(-1)) {
      findNonspace();
      const result = continues(child);
      if (result === 'done') return;
      if (result === 'no') break;
      container = child;
    }
    allClosed = container === oldTip;
    lastMatched = container;
    let leaf = container.kind === 'code' || container.kind === 'html';
    while (!leaf) {
      findNonspace();
      const started = startBlock(container);
      if (started === 'none') {
        advanceToNonspace();
        break;
      }
      container = tip;
      leaf = started === 'leaf';
    }
    if (!allClosed && !blank && tip.kind === 'paragraph') {
      tip.lines.push(restOfLine()); // lazy continuation
      return;
    }
    closeUnmatched();
    switch (container.kind) {
      case 'code':
        container.lines.push(restOfLine());
        break;
      case 'html': {
        const rest = restOfLine();
        container.lines.push(rest);
        if (container.htmlEnd?.test(rest)) close(container, lineNumber);
        break;
      }
      case 'paragraph':
        container.lines.push(restOfLine());
        break;
      case 'table':
        if (offset < line.length) container.rows.push(splitRow(line.slice(offset)));
        break;
      case 'heading':
      case 'rule':
        break;
      default:
        if (offset < line.length && !blank) add('paragraph').lines.push(restOfLine());
    }
  }

  const lines = source.split(/\r\n|\n|\r/);
  if (lines.at(-1) === '') lines.pop();
  for (const l of lines) readLine(l.includes('\0') ? l.replaceAll('\0', '\uFFFD') : l);
  while (tip !== root) close(tip, lineNumber);

  // ---- open blocks → public tree -------------------------------------------------------------

  const inline = (text: string): Inline[] => {
    const parsed = parseInline(text, ctx);
    if (ctx.nodes > MAX_NODES) throw new TooComplexError();
    return parsed;
  };

  /** Loose when blank lines separate two items or two blocks inside an item. */
  function isTight(list: Open): boolean {
    const gap = (blocks: readonly Open[], i: number): boolean => {
      const next = blocks[i + 1];
      return next !== undefined && (blocks[i]?.endLine ?? 0) !== next.startLine - 1;
    };
    return !list.children.some(
      (item, i) => gap(list.children, i) || item.children.some((_, j) => gap(item.children, j)),
    );
  }

  function convertItem(item: Open): ListItem {
    const first = item.children[0];
    const task = first?.kind === 'paragraph' ? /^\[([ \txX])\](?=\s+\S)/.exec(first.text) : null;
    if (first && task) first.text = first.text.slice(3).trimStart();
    const children = item.children.map(convert);
    return task ? { checked: /x/i.test(task[1] ?? ''), children } : { children };
  }

  function convertTable(b: Open): Block {
    const [head = [], ...rows] = b.rows;
    // Missing cells are added, so a wide header with many short rows could fill memory.
    ctx.nodes += head.length * rows.length;
    if (ctx.nodes > MAX_NODES) throw new TooComplexError();
    return {
      type: 'table',
      align: b.align,
      head: head.map(inline),
      rows: rows.map((row) => head.map((_, i) => inline(row[i] ?? ''))),
    };
  }

  function convert(b: Open): Block {
    switch (b.kind) {
      case 'heading':
        return { type: 'heading', level: b.level as 1, children: inline(b.text) };
      case 'code':
      case 'html':
        return b.kind === 'code'
          ? { type: 'code', info: b.info, text: b.text }
          : { type: 'html', text: b.text };
      case 'rule':
        return { type: 'rule' };
      case 'quote':
        return { type: 'quote', children: b.children.map(convert) };
      case 'list':
        return {
          type: 'list',
          ordered: b.list.ordered,
          start: b.list.start,
          tight: isTight(b),
          items: b.children.map(convertItem),
        };
      case 'table':
        return convertTable(b);
      default:
        return { type: 'paragraph', children: inline(b.text) };
    }
  }

  const blocks = root.children.map(convert);
  return { blocks, nodes: ctx.nodes, tooDeep: ctx.tooDeep };
}

/** Removes the optional closing sequence of an ATX heading without rescanning. */
function trimClosingHashes(text: string): string {
  const trimmed = text.trim();
  let end = trimmed.length;
  while (end > 0 && trimmed[end - 1] === '#') end--;
  if (end === trimmed.length) return trimmed;
  if (end === 0) return '';
  return /[ \t]/.test(trimmed[end - 1] ?? '') ? trimmed.slice(0, end).trimEnd() : trimmed;
}
