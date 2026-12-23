import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { utf8ByteLength } from '../../workspace/utf8';
import { textLocation } from '../json-shared/location';

export type HtmlIndentChoice = '2' | '4' | 'tab';
export type HtmlWrapWidth = '80' | '100' | '120' | '0';

export interface HtmlFormatOptions {
  indent?: HtmlIndentChoice;
  wrapWidth?: HtmlWrapWidth;
}

export const HTML_FORMAT_HARD_BYTES = 10 * 1024 * 1024;
export const HTML_FORMAT_MAX_OUTPUT_BYTES = 20 * 1024 * 1024;
export const HTML_FORMAT_MAX_DEPTH = 1_000;
export const HTML_FORMAT_MAX_NODES = 500_000;

export const HTML_FORMAT_ERROR_CODES = [
  'HTML_EMPTY_INPUT',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_DEEP',
  'INPUT_TOO_COMPLEX',
  'OUTPUT_TOO_LARGE',
] as const;

export const HTML_FORMAT_WARNING_CODES = [
  'HTML_UNCLOSED_COMMENT',
  'HTML_UNCLOSED_RAW_ELEMENT',
  'HTML_UNCLOSED_TAG',
  'HTML_UNEXPECTED_CLOSING_TAG',
] as const;

const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const RAW_PRESERVE_ELEMENTS = new Set(['pre', 'textarea', 'script', 'style']);

const INLINE_ELEMENTS = new Set([
  'a',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'br',
  'button',
  'cite',
  'code',
  'data',
  'del',
  'dfn',
  'em',
  'i',
  'img',
  'input',
  'ins',
  'kbd',
  'label',
  'mark',
  'q',
  'rp',
  'rt',
  'ruby',
  's',
  'samp',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'time',
  'u',
  'var',
  'wbr',
]);

const INLINE_CONTAINER_TAGS = new Set([
  ...INLINE_ELEMENTS,
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'dt',
  'dd',
  'li',
  'th',
  'td',
  'caption',
  'figcaption',
  'legend',
  'option',
  'summary',
  'title',
]);

const names = (list: string): ReadonlySet<string> => new Set(list.split(' '));

/** Elements whose end tag may be left out (HTML Standard, "Optional tags"). */
const OPTIONAL_END = names(
  'html head body li dt dd p rt rp optgroup option colgroup caption thead tbody tfoot tr td th',
);
/** A `p` inside these needs its end tag. */
const P_NEEDS_END_IN = names('a audio del ins map noscript video');
const HEAD_CONTENT = names(
  'base basefont bgsound link meta noframes noscript script style template title',
);
const CLOSES_P = names(
  'address article aside blockquote center dd details dialog dir div dl dt fieldset figcaption ' +
    'figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li main menu nav ol p pre search ' +
    'section table ul',
);
const TABLE_SECTIONS = names('caption colgroup thead tbody tfoot tr td th');
/** Open elements that a start tag ends. */
const CLOSED_BY: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['li', names('li p')],
  ['dt', names('dt dd p')],
  ['dd', names('dt dd p')],
  ['rt', names('rt rp')],
  ['rp', names('rt rp')],
  ['option', names('option')],
  ['optgroup', names('option optgroup')],
  ['hr', names('option optgroup p')],
  ['colgroup', TABLE_SECTIONS],
  ['thead', TABLE_SECTIONS],
  ['tbody', TABLE_SECTIONS],
  ['tfoot', TABLE_SECTIONS],
  ['tr', names('caption colgroup tr td th')],
  ['td', names('caption colgroup td th')],
  ['th', names('caption colgroup td th')],
  ['body', names('head')],
]);

/**
 * How many of the innermost open elements the start tag `tag` ends. Only elements with an optional
 * end tag are looked through, so other missing end tags are still reported where they happen.
 */
function countImpliedEnds(open: readonly { lowerTag: string }[], tag: string): number {
  let count = 0;
  for (let s = open.length - 1; s >= 0; s--) {
    const name = open[s]?.lowerTag ?? '';
    if (!OPTIONAL_END.has(name)) break;
    const ends =
      CLOSED_BY.get(tag)?.has(name) ||
      (name === 'p' && CLOSES_P.has(tag)) ||
      (s === open.length - 1 &&
        ((name === 'head' && !HEAD_CONTENT.has(tag)) ||
          (name === 'colgroup' && tag !== 'col' && tag !== 'template')));
    if (ends) count = open.length - s;
  }
  return count;
}

interface HtmlAttr {
  name: string;
  rawValue: string | null; // includes quote + value, or null for boolean attr
}

type HtmlNode =
  | { kind: 'doctype'; raw: string }
  | { kind: 'comment'; raw: string }
  | { kind: 'cdata'; raw: string }
  | { kind: 'text'; raw: string }
  | {
      kind: 'rawElement';
      tag: string;
      attrs: HtmlAttr[];
      selfClosing: boolean;
      inner: string;
      closeTag: string;
    }
  | { kind: 'strayClose'; raw: string }
  | {
      kind: 'element';
      tag: string;
      lowerTag: string;
      attrs: HtmlAttr[];
      selfClosing: boolean;
      voidTag: boolean;
      children: HtmlNode[];
      hasExplicitClose: boolean;
    };

function resolveIndent(choice?: HtmlIndentChoice): string {
  if (choice === '4') return '    ';
  if (choice === 'tab') return '\t';
  return '  ';
}

function resolveWrapWidth(choice?: HtmlWrapWidth): number {
  if (choice === '0') return 0;
  if (choice === '100') return 100;
  if (choice === '120') return 120;
  return 80;
}

function warnAt(
  diagnostics: Diagnostic[],
  input: string,
  offset: number,
  code: string,
  message: string,
): void {
  if (diagnostics.length >= 25) return;
  const loc = textLocation(input, offset);
  diagnostics.push({ severity: 'warning', code, message, ...loc });
}

function parseAttributes(rawAttrs: string): HtmlAttr[] {
  const attrs: HtmlAttr[] = [];
  let i = 0;
  const n = rawAttrs.length;
  while (i < n) {
    while (i < n && /\s/.test(rawAttrs[i] ?? '')) i++;
    if (i >= n) break;
    const nameStart = i;
    while (i < n && !/[\s=/>]/.test(rawAttrs[i] ?? '')) i++;
    const name = rawAttrs.slice(nameStart, i);
    if (!name) {
      i++;
      continue;
    }
    while (i < n && /\s/.test(rawAttrs[i] ?? '')) i++;
    if (rawAttrs[i] !== '=') {
      attrs.push({ name, rawValue: null });
      continue;
    }
    i++; // '='
    while (i < n && /\s/.test(rawAttrs[i] ?? '')) i++;
    if (i >= n) {
      attrs.push({ name, rawValue: null });
      break;
    }
    const q = rawAttrs[i];
    if (q === '"' || q === "'") {
      const valStart = i;
      i++;
      while (i < n && rawAttrs[i] !== q) i++;
      if (i < n) i++;
      attrs.push({ name, rawValue: rawAttrs.slice(valStart, i) });
    } else {
      const valStart = i;
      while (i < n && !/[\s>]/.test(rawAttrs[i] ?? '')) i++;
      attrs.push({ name, rawValue: rawAttrs.slice(valStart, i) });
    }
  }
  return attrs;
}

function findTagClose(input: string, start: number): number {
  let quote: '"' | "'" | null = null;
  for (let i = start; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  return -1;
}

function formatOpenTag(
  tag: string,
  attrs: HtmlAttr[],
  selfClosing: boolean,
  depth: number,
  indentUnit: string,
  wrapWidth: number,
): string {
  const closingBracket = selfClosing ? ' />' : '>';
  if (attrs.length === 0) return `<${tag}${closingBracket}`;
  const flatAttrs = attrs.map((a) => (a.rawValue !== null ? `${a.name}=${a.rawValue}` : a.name));
  const singleLine = `<${tag} ${flatAttrs.join(' ')}${closingBracket}`;
  const pad = indentUnit.repeat(depth);
  if (wrapWidth <= 0 || pad.length + singleLine.length <= wrapWidth || attrs.length === 1) {
    return singleLine;
  }
  const attrPad = indentUnit.repeat(depth + 1);
  return `<${tag}\n${flatAttrs.map((a) => `${attrPad}${a}`).join('\n')}\n${pad}${selfClosing ? '/>' : '>'}`;
}

function collapseInlineSpaces(raw: string): string {
  return raw.replace(/[ \t\r\n]+/g, ' ');
}

function isWhitespaceOnly(raw: string): boolean {
  return /^[ \t\r\n]*$/.test(raw);
}

/** Iterative conservative HTML5 formatter. Preserves <pre>/<textarea>/<script>/<style> and inline spacing. */
export const engine: Engine<HtmlFormatOptions | undefined> = (
  input,
  options,
  ctx,
): EngineResult => {
  const inputBytes = utf8ByteLength(input);
  if (inputBytes > HTML_FORMAT_HARD_BYTES) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'INPUT_TOO_LARGE',
          message: `Input is ${inputBytes.toLocaleString('en-US')} bytes; the HTML Formatter limit is ${HTML_FORMAT_HARD_BYTES.toLocaleString('en-US')} bytes (10 MiB).`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  if (input.trim().length === 0) {
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'HTML_EMPTY_INPUT',
          message: 'Input is empty or contains whitespace only. Paste HTML markup to format.',
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  }

  const indentUnit = resolveIndent(options?.indent);
  const wrapWidth = resolveWrapWidth(options?.wrapWidth);
  const diagnostics: Diagnostic[] = [];

  const rootChildren: HtmlNode[] = [];
  const stack: Extract<HtmlNode, { kind: 'element' }>[] = [];
  const currentChildren = (): HtmlNode[] =>
    stack.length > 0 ? (stack[stack.length - 1]?.children ?? rootChildren) : rootChildren;

  let nodeCount = 0;
  let i = 0;
  let nextProgress = 0;

  while (i < input.length) {
    if (i >= nextProgress) {
      ctx?.progress(i, input.length);
      nextProgress = i + 65536;
    }

    if (++nodeCount > HTML_FORMAT_MAX_NODES) {
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'INPUT_TOO_COMPLEX',
            message: `Document exceeds the ${HTML_FORMAT_MAX_NODES.toLocaleString('en-US')}-node HTML formatting cap.`,
            ...textLocation(input, i),
          },
        ],
      };
    }

    if (input[i] !== '<') {
      const nextLt = input.indexOf('<', i);
      const end = nextLt >= 0 ? nextLt : input.length;
      currentChildren().push({ kind: 'text', raw: input.slice(i, end) });
      i = end;
      continue;
    }

    // Comment
    if (input.startsWith('<!--', i)) {
      const closeIdx = input.indexOf('-->', i + 4);
      if (closeIdx < 0) {
        warnAt(
          diagnostics,
          input,
          i,
          'HTML_UNCLOSED_COMMENT',
          'HTML comment is missing closing "-->". Preserved remainder verbatim.',
        );
        currentChildren().push({ kind: 'comment', raw: input.slice(i) });
        break;
      }
      currentChildren().push({ kind: 'comment', raw: input.slice(i, closeIdx + 3) });
      i = closeIdx + 3;
      continue;
    }

    // CDATA
    if (input.startsWith('<![CDATA[', i)) {
      const closeIdx = input.indexOf(']]>', i + 9);
      const end = closeIdx < 0 ? input.length : closeIdx + 3;
      currentChildren().push({ kind: 'cdata', raw: input.slice(i, end) });
      i = end;
      continue;
    }

    // DOCTYPE or bogus declaration
    if (input[i + 1] === '!') {
      const gt = findTagClose(input, i + 2);
      const end = gt < 0 ? input.length : gt + 1;
      currentChildren().push({ kind: 'doctype', raw: input.slice(i, end) });
      i = end;
      continue;
    }

    // Processing instruction
    if (input[i + 1] === '?') {
      const closeIdx = input.indexOf('?>', i + 2);
      const end = closeIdx < 0 ? input.length : closeIdx + 2;
      currentChildren().push({ kind: 'doctype', raw: input.slice(i, end) });
      i = end;
      continue;
    }

    // Closing tag </tag>
    if (input[i + 1] === '/') {
      const gt = findTagClose(input, i + 2);
      if (gt < 0) {
        warnAt(diagnostics, input, i, 'HTML_UNCLOSED_TAG', 'Unclosed closing tag at end of input.');
        currentChildren().push({ kind: 'strayClose', raw: input.slice(i) });
        break;
      }
      const rawClose = input.slice(i, gt + 1);
      const match = /^<\/([A-Za-z][A-Za-z0-9:-]*)\s*>$/.exec(rawClose);
      if (!match) {
        currentChildren().push({ kind: 'strayClose', raw: rawClose });
        i = gt + 1;
        continue;
      }
      const lowerClose = (match[1] ?? '').toLowerCase();
      let foundIdx = -1;
      for (let s = stack.length - 1; s >= 0; s--) {
        if (stack[s]?.lowerTag === lowerClose) {
          foundIdx = s;
          break;
        }
      }
      if (foundIdx < 0) {
        warnAt(
          diagnostics,
          input,
          i,
          'HTML_UNEXPECTED_CLOSING_TAG',
          `Closing tag "</${match[1]}>" has no matching open element.`,
        );
        currentChildren().push({ kind: 'strayClose', raw: rawClose });
      } else {
        for (let s = stack.length - 1; s > foundIdx; s--) {
          const orphan = stack.pop();
          const parent = stack[stack.length - 1]?.lowerTag ?? '';
          const mayStayOpen =
            orphan !== undefined &&
            OPTIONAL_END.has(orphan.lowerTag) &&
            !(orphan.lowerTag === 'p' && (P_NEEDS_END_IN.has(parent) || parent.includes('-')));
          if (orphan && !mayStayOpen) {
            warnAt(
              diagnostics,
              input,
              i,
              'HTML_UNCLOSED_TAG',
              `Element "<${orphan.tag}>" was not explicitly closed before "</${match[1]}>".`,
            );
          }
        }
        const closed = stack.pop();
        if (closed) closed.hasExplicitClose = true;
      }
      i = gt + 1;
      continue;
    }

    // Opening tag <tag ...>
    const openNameMatch = /^<([A-Za-z][A-Za-z0-9:-]*)/.exec(input.slice(i, i + 128));
    if (!openNameMatch) {
      currentChildren().push({ kind: 'text', raw: '<' });
      i++;
      continue;
    }

    const gt = findTagClose(input, i + openNameMatch[0].length);
    if (gt < 0) {
      warnAt(
        diagnostics,
        input,
        i,
        'HTML_UNCLOSED_TAG',
        `Tag "<${openNameMatch[1]}>" is missing closing ">".`,
      );
      currentChildren().push({ kind: 'text', raw: input.slice(i) });
      break;
    }

    const tagName = openNameMatch[1] ?? 'div';
    const lowerTag = tagName.toLowerCase();
    const afterName = input.slice(i + 1 + tagName.length, gt);
    const trimmedAfter = afterName.trimEnd();
    const selfClosing = trimmedAfter.endsWith('/');
    const attrSlice = selfClosing ? trimmedAfter.slice(0, -1) : afterName;
    const attrs = parseAttributes(attrSlice);
    i = gt + 1;
    stack.length -= countImpliedEnds(stack, lowerTag);

    if (RAW_PRESERVE_ELEMENTS.has(lowerTag) && !selfClosing) {
      const closeRe = new RegExp(`</${lowerTag}\\s*>`, 'gi');
      closeRe.lastIndex = i;
      const closeMatch = closeRe.exec(input);
      if (!closeMatch) {
        warnAt(
          diagnostics,
          input,
          i - 1,
          'HTML_UNCLOSED_RAW_ELEMENT',
          `Raw/preformatted element "<${tagName}>" is missing closing "</${tagName}>".`,
        );
        currentChildren().push({
          kind: 'rawElement',
          tag: tagName,
          attrs,
          selfClosing: false,
          inner: input.slice(i),
          closeTag: '',
        });
        break;
      }
      currentChildren().push({
        kind: 'rawElement',
        tag: tagName,
        attrs,
        selfClosing: false,
        inner: input.slice(i, closeMatch.index),
        closeTag: closeMatch[0],
      });
      i = closeMatch.index + closeMatch[0].length;
      continue;
    }

    const isVoid = VOID_ELEMENTS.has(lowerTag);
    const node: Extract<HtmlNode, { kind: 'element' }> = {
      kind: 'element',
      tag: tagName,
      lowerTag,
      attrs,
      selfClosing,
      voidTag: isVoid,
      children: [],
      hasExplicitClose: false,
    };
    currentChildren().push(node);

    if (!isVoid && !selfClosing) {
      if (stack.length >= HTML_FORMAT_MAX_DEPTH) {
        return {
          ok: false,
          diagnostics: [
            {
              severity: 'error',
              code: 'INPUT_TOO_DEEP',
              message: `Element nesting depth exceeds the ${HTML_FORMAT_MAX_DEPTH.toLocaleString('en-US')}-level cap.`,
              ...textLocation(input, i),
            },
          ],
        };
      }
      stack.push(node);
    }
  }

  // Serializing parsed AST back into clean, deterministic formatted HTML
  let totalOutputLen = 0;
  const appendLimitCheck = (s: string) => {
    totalOutputLen += s.length;
    if (totalOutputLen > HTML_FORMAT_MAX_OUTPUT_BYTES) {
      throw new RangeError('OUTPUT_TOO_LARGE');
    }
  };

  function isInlineNode(node: HtmlNode): boolean {
    if (node.kind === 'text') return true;
    if (node.kind === 'element') {
      if (!INLINE_ELEMENTS.has(node.lowerTag)) return false;
      return !hasBlockDescendant(node);
    }
    return false;
  }

  function hasBlockDescendant(el: Extract<HtmlNode, { kind: 'element' }>): boolean {
    const walk: HtmlNode[] = [...el.children];
    while (walk.length > 0) {
      const n = walk.pop();
      if (!n) continue;
      if (
        n.kind === 'doctype' ||
        n.kind === 'comment' ||
        n.kind === 'cdata' ||
        n.kind === 'rawElement' ||
        n.kind === 'strayClose'
      ) {
        return true;
      }
      if (n.kind === 'element') {
        if (!INLINE_ELEMENTS.has(n.lowerTag)) return true;
        for (const c of n.children) walk.push(c);
      }
    }
    return false;
  }

  function renderInline(nodes: HtmlNode[], depth: number): string {
    const parts: string[] = [];
    for (let k = 0; k < nodes.length; k++) {
      const n = nodes[k];
      if (!n) continue;
      if (n.kind === 'text') {
        let collapsed = collapseInlineSpaces(n.raw);
        if (k === 0) collapsed = collapsed.replace(/^ +/, '');
        if (k === nodes.length - 1) collapsed = collapsed.replace(/ +$/, '');
        parts.push(collapsed);
      } else if (n.kind === 'element') {
        const open = formatOpenTag(n.tag, n.attrs, n.selfClosing, depth, indentUnit, wrapWidth);
        if (n.voidTag || n.selfClosing) {
          parts.push(open);
        } else {
          const inner = renderInline(n.children, depth);
          const close = n.hasExplicitClose ? `</${n.tag}>` : '';
          parts.push(`${open}${inner}${close}`);
        }
      }
    }
    return parts.join('');
  }

  function renderChildren(nodes: HtmlNode[], depth: number): string[] {
    const lines: string[] = [];
    const pad = indentUnit.repeat(depth);

    // Strip whitespace-only boundary text inside block containers
    const filtered = nodes.filter((n) => !(n.kind === 'text' && isWhitespaceOnly(n.raw)));
    const inlineOnly = filtered.every(isInlineNode);

    if (inlineOnly && filtered.length > 0) {
      const line = renderInline(nodes, depth).trim();
      if (line.length > 0) {
        const formattedLine = `${pad}${line}`;
        appendLimitCheck(formattedLine);
        lines.push(formattedLine);
      }
      return lines;
    }

    let k = 0;
    while (k < nodes.length) {
      const n = nodes[k];
      if (!n) {
        k++;
        continue;
      }
      if (n.kind === 'text' && isWhitespaceOnly(n.raw)) {
        k++;
        continue;
      }
      if (isInlineNode(n)) {
        const run: HtmlNode[] = [];
        while (k < nodes.length && nodes[k] && isInlineNode(nodes[k] as HtmlNode)) {
          run.push(nodes[k] as HtmlNode);
          k++;
        }
        const inlineStr = renderInline(run, depth).trim();
        if (inlineStr.length > 0) {
          const line = `${pad}${inlineStr}`;
          appendLimitCheck(line);
          lines.push(line);
        }
        continue;
      }

      if (
        n.kind === 'doctype' ||
        n.kind === 'comment' ||
        n.kind === 'cdata' ||
        n.kind === 'strayClose'
      ) {
        const line = `${pad}${n.raw}`;
        appendLimitCheck(line);
        lines.push(line);
      } else if (n.kind === 'rawElement') {
        const open = formatOpenTag(n.tag, n.attrs, n.selfClosing, depth, indentUnit, wrapWidth);
        const block = `${pad}${open}${n.inner}${n.closeTag}`;
        appendLimitCheck(block);
        lines.push(block);
      } else if (n.kind === 'element') {
        const open = formatOpenTag(n.tag, n.attrs, n.selfClosing, depth, indentUnit, wrapWidth);
        if (n.voidTag || n.selfClosing) {
          const line = `${pad}${open}`;
          appendLimitCheck(line);
          lines.push(line);
        } else {
          const meaningful = n.children.filter(
            (c) => !(c.kind === 'text' && isWhitespaceOnly(c.raw)),
          );
          const hasOnlyTextChildren = meaningful.every((c) => c.kind === 'text');
          const stayInline =
            hasOnlyTextChildren ||
            (INLINE_CONTAINER_TAGS.has(n.lowerTag) && meaningful.every(isInlineNode));
          if (meaningful.length === 0) {
            const line = `${pad}${open}${n.hasExplicitClose ? `</${n.tag}>` : ''}`;
            appendLimitCheck(line);
            lines.push(line);
          } else if (stayInline) {
            const inlineInner = renderInline(n.children, depth).trim();
            const line = `${pad}${open}${inlineInner}${n.hasExplicitClose ? `</${n.tag}>` : ''}`;
            appendLimitCheck(line);
            lines.push(line);
          } else {
            const openLine = `${pad}${open}`;
            appendLimitCheck(openLine);
            lines.push(openLine);
            const innerLines = renderChildren(n.children, depth + 1);
            lines.push(...innerLines);
            if (n.hasExplicitClose) {
              const closeLine = `${pad}</${n.tag}>`;
              appendLimitCheck(closeLine);
              lines.push(closeLine);
            }
          }
        }
      }
      k++;
    }
    return lines;
  }

  let output: string;
  try {
    output = renderChildren(rootChildren, 0).join('\n');
  } catch (err) {
    if (err instanceof RangeError && err.message === 'OUTPUT_TOO_LARGE') {
      return {
        ok: false,
        diagnostics: [
          {
            severity: 'error',
            code: 'OUTPUT_TOO_LARGE',
            message: `Formatted HTML output exceeds the ${HTML_FORMAT_MAX_OUTPUT_BYTES.toLocaleString('en-US')} byte limit.`,
            line: 1,
            column: 1,
            offset: 0,
          },
        ],
      };
    }
    throw err;
  }

  ctx?.progress(input.length, input.length);
  return { ok: true, output, diagnostics };
};
