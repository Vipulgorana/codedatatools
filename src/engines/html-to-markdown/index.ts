import type { Diagnostic, Engine, EngineResult } from '../../workspace/contracts';
import { formatBytes } from '../../workspace/format';
import { utf8ByteLength } from '../../workspace/utf8';
import {
  HtmlTooComplexError,
  MAX_DEPTH,
  parseHtml,
  type HtmlElement,
  type HtmlNode,
} from './parse';

export interface HtmlToMarkdownOptions {
  bullet?: '-' | '*' | '+';
  /** Links with their address behind the text, or collected at the end. */
  links?: 'inline' | 'reference' | 'none';
  images?: boolean;
  /** Completes addresses such as /about. */
  baseUrl?: string;
}
export const HTML_TO_MARKDOWN_CODES = [
  'HTML_EMPTY_INPUT',
  'HTML_NO_TEXT',
  'HTML_TABLE_SIMPLIFIED',
  'HTML_DROPPED',
  'INPUT_TOO_LARGE',
  'INPUT_TOO_COMPLEX',
] as const;
const HARD_BYTES = 5 * 1024 * 1024;

const SKIP = new Set(
  'script style head title meta link noscript template iframe object embed canvas svg audio video select button textarea'.split(
    ' ',
  ),
);
/** Reported when dropped, because a reader may miss them. */
const MISSED = new Set(['iframe', 'video', 'audio', 'svg', 'object', 'embed']);
const BLOCK = new Set(
  'address article aside blockquote body center details dd div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr html legend li main nav ol p pre section summary table ul'.split(
    ' ',
  ),
);

const isElement = (node: HtmlNode): node is HtmlElement => typeof node !== 'string';
const isBlock = (node: HtmlNode) => isElement(node) && BLOCK.has(node.tag);

/** Only what would otherwise change the meaning, so that the text stays readable. */
const escapeText = (text: string) =>
  text
    .replace(/([\\`*[\]])/g, '\\$1')
    .replace(
      /(^|[^\p{L}\p{N}])(_+)|(_+)(?=$|[^\p{L}\p{N}])/gu,
      (_, before: string | undefined, a: string | undefined, b: string | undefined) =>
        `${before ?? ''}${(a ?? b ?? '').replaceAll('_', '\\_')}`,
    )
    .replace(/~~/g, '\\~\\~')
    .replace(/<(?=[a-z/!?])/gi, '\\<')
    .replace(/&(?=#?\w+;)/g, '\\&');
/** A line that starts like a heading, list or quote needs a backslash too. */
const escapeStart = (line: string) =>
  line
    .replace(/^(\s*)([#>+-]|={3,})(?=\s|$|-)/, '$1\\$2')
    .replace(/^(\s*\d{1,9})([.)])(?=\s|$)/, '$1\\$2');

const allText = (node: HtmlNode): string =>
  isElement(node) ? (node.tag === 'br' ? '\n' : node.children.map(allText).join('')) : node;

class Writer {
  readonly references: string[] = [];
  private readonly numbers = new Map<string, number>();
  readonly dropped = new Set<string>();
  simplified = false;

  constructor(private readonly options: HtmlToMarkdownOptions) {}

  private address(url: string): string {
    let full = url.trim();
    if (this.options.baseUrl && !/^(?:[a-z][a-z\d+.-]*:|#)/i.test(full))
      try {
        full = new URL(full, this.options.baseUrl).href;
      } catch {
        /* The address stays as it is. */
      }
    return full
      .replace(/[\s<>]/g, encodeURIComponent)
      .replace(/\(|\)/g, (c) => (c === '(' ? '%28' : '%29'));
  }

  private wrap(mark: string, text: string): string {
    // Spaces have to stand outside the marks, and marks around nothing would show.
    const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
    const inner = match?.[2] ?? '';
    return inner ? `${match?.[1] ?? ''}${mark}${inner}${mark}${match?.[3] ?? ''}` : text;
  }

  inline(nodes: readonly HtmlNode[], inside = ''): string {
    let out = '';
    for (const node of nodes) {
      const next = isElement(node)
        ? this.element(node, inside)
        : escapeText(node.replace(/[ \t\r\n\f]+/g, ' '));
      // Two spaces in a row count as one, also across tags.
      out += /\s$/.test(out) && next.startsWith(' ') ? next.replace(/^ +/, '') : next;
    }
    return out;
  }

  private element(node: HtmlElement, inside: string): string {
    const { tag, attrs } = node;
    if (SKIP.has(tag)) {
      if (MISSED.has(tag)) this.dropped.add(tag);
      return '';
    }
    const style = attrs['style'] ?? '';
    let bold = tag === 'b' || tag === 'strong' || /font-weight:\s*(?:bold|[6-9]00)/i.test(style);
    // Google Docs puts everything into a <b> that is not bold.
    if (/font-weight:\s*(?:normal|[1-5]00)/i.test(style)) bold = false;
    let italic = tag === 'i' || tag === 'em' || /font-style:\s*italic/i.test(style);
    if (/font-style:\s*normal/i.test(style)) italic = false;
    if (inside.includes('b')) bold = false;
    if (inside.includes('i')) italic = false;
    const content = () => {
      let text = this.inline(node.children, `${inside}${bold ? 'b' : ''}${italic ? 'i' : ''}`);
      if (italic) text = this.wrap('*', text);
      if (bold) text = this.wrap('**', text);
      return text;
    };
    switch (tag) {
      case 'br':
        return '  \n';
      case 'code':
      case 'kbd':
      case 'samp':
      case 'tt': {
        const text = allText(node).replace(/\s+/g, ' ');
        if (text.trim() === '') return text;
        const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
        const fence = '`'.repeat(longest + 1);
        const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
        return `${fence}${pad}${text}${pad}${fence}`;
      }
      case 'del':
      case 's':
      case 'strike':
        return this.wrap('~~', content());
      case 'img': {
        if (this.options.images === false || !attrs['src'])
          return attrs['alt'] ? escapeText(attrs['alt']) : '';
        const title = attrs['title'] ? ` "${attrs['title'].replaceAll('"', '\\"')}"` : '';
        const source = attrs['src'].startsWith('data:') ? 'data:' : this.address(attrs['src']);
        return `![${escapeText((attrs['alt'] ?? '').replace(/\s+/g, ' '))}](${source}${title})`;
      }
      case 'a': {
        const text = content();
        const href = attrs['href'];
        if (
          !href ||
          this.options.links === 'none' ||
          text.trim() === '' ||
          /^javascript:/i.test(href.trim())
        )
          return text;
        const url = this.address(href);
        const plain = text.trim();
        const title = attrs['title'] ? ` "${attrs['title'].replaceAll('"', '\\"')}"` : '';
        if (plain === url && /^https?:/.test(url)) return text.replace(plain, `<${url}>`);
        if (this.options.links === 'reference') {
          const key = url + title;
          const number = this.numbers.get(key) ?? this.numbers.size + 1;
          if (!this.numbers.has(key)) {
            this.numbers.set(key, number);
            this.references.push(`[${number}]: ${url}${title}`);
          }
          return text.replace(plain, () => `[${plain}][${number}]`);
        }
        return text.replace(plain, () => `[${plain}](${url}${title})`);
      }
      case 'input':
        return attrs['type']?.toLowerCase() === 'checkbox'
          ? 'checked' in attrs
            ? '[x] '
            : '[ ] '
          : '';
      case 'q':
        return `"${content()}"`;
      case 'sup':
      case 'sub': {
        const text = content();
        return text.trim() ? `<${tag}>${text}</${tag}>` : '';
      }
      default:
        // A block inside a line, as in a table cell or a link around a card.
        return isBlock(node) ? ` ${content().trim()} ` : content();
    }
  }

  private paragraph(nodes: readonly HtmlNode[]): string {
    return this.inline(nodes)
      .split('\n')
      .map((line, i, lines) => {
        const start = escapeStart(line.replace(/^ +/, ''));
        // A line break at the end of a paragraph does nothing.
        return i === lines.length - 1 ? start.trimEnd() : start;
      })
      .join('\n')
      .replace(/^(?: {2}\n)+|(?: {2}\n)+$/g, '')
      .trim();
  }

  /** The blocks inside a node, each without a blank line at its ends. */
  blocks(nodes: readonly HtmlNode[]): string[] {
    const out: string[] = [];
    let run: HtmlNode[] = [];
    const flush = () => {
      const text = this.paragraph(run);
      if (text) out.push(text);
      run = [];
    };
    const holdsBlock = (node: HtmlNode): boolean =>
      isElement(node) && !SKIP.has(node.tag) && (isBlock(node) || node.children.some(holdsBlock));
    for (const node of nodes) {
      if (!holdsBlock(node) || !isElement(node)) {
        run.push(node);
        continue;
      }
      flush();
      out.push(...this.block(node));
    }
    flush();
    return out;
  }

  private block(node: HtmlElement): string[] {
    const { tag, attrs, children } = node;
    const heading = /^h([1-6])$/.exec(tag);
    if (heading) {
      const text = this.inline(children).replace(/\s+/g, ' ').trim();
      return text ? [`${'#'.repeat(Number(heading[1]))} ${text}`] : [];
    }
    switch (tag) {
      case 'hr':
        return ['---'];
      case 'pre': {
        const code = children.find((c) => isElement(c) && c.tag === 'code');
        const names = `${attrs['class'] ?? ''} ${code && isElement(code) ? (code.attrs['class'] ?? '') : ''}`;
        const language =
          /(?:^|\s)(?:lang(?:uage)?|highlight-source|brush:)-?\s*([\w+#-]+)/.exec(names)?.[1] ??
          // Pandoc and Hugo write the language alone, sometimes after a word for the design.
          /^(?:(?:sourceCode|hljs|highlight|chroma|prettyprint|code)\s+)*(?!(?:sourceCode|hljs|highlight|chroma|prettyprint|code)$)([\w+#-]+)$/.exec(
            names.trim(),
          )?.[1] ??
          '';
        const text = allText(node).replace(/\r\n?/g, '\n').replace(/^\n/, '').replace(/\n+$/, '');
        const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((run) => run.length));
        const fence = '`'.repeat(longest + 1);
        return [`${fence}${language}\n${text}\n${fence}`];
      }
      case 'blockquote': {
        const inner = this.blocks(children).join('\n\n');
        return inner ? [inner.replace(/^/gm, '> ').replace(/^> $/gm, '>')] : [];
      }
      case 'ul':
      case 'ol':
        return this.list(node);
      case 'dl':
        return children.flatMap((child) => {
          if (!isElement(child)) return [];
          if (child.tag === 'dt') {
            const text = this.inline(child.children, 'b').trim();
            return text ? [`**${text}**`] : [];
          }
          return this.blocks([child]);
        });
      case 'table':
        return this.table(node);
      default:
        return this.blocks(children);
    }
  }

  private list(node: HtmlElement): string[] {
    const ordered = node.tag === 'ol';
    let number = Number.parseInt(node.attrs['start'] ?? '1', 10) || 1;
    const items: string[] = [];
    let loose = false;
    for (const child of node.children) {
      if (!isElement(child)) continue;
      // Some editors put a nested list beside the items instead of inside one.
      const content = child.tag === 'li' ? child.children : [child];
      const parts = this.blocks(content);
      if (child.tag !== 'li' && items.length > 0) {
        items[items.length - 1] +=
          `\n${parts.join('\n').replace(/^(?=.)/gm, ordered ? '   ' : '  ')}`;
        continue;
      }
      const marker = ordered ? `${number++}. ` : `${this.options.bullet ?? '-'} `;
      const isList = (text: string) => /^(?:[-*+]|\d+\.) /.test(text);
      const tight = parts.length <= 1 || (parts.length === 2 && isList(parts[1] ?? ''));
      if (!tight) loose = true;
      const text = parts
        .join(tight ? '\n' : '\n\n')
        .replace(/\n(?=.)/g, `\n${' '.repeat(marker.length)}`);
      items.push((marker + text).trimEnd());
    }
    return items.length > 0 ? [items.join(loose ? '\n\n' : '\n')] : [];
  }

  private table(node: HtmlElement): string[] {
    const rows: HtmlElement[] = [];
    const captions: HtmlElement[] = [];
    const collect = (element: HtmlElement) => {
      for (const child of element.children)
        if (isElement(child)) {
          if (child.tag === 'tr') rows.push(child);
          else if (child.tag === 'caption') captions.push(child);
          else if (['thead', 'tbody', 'tfoot'].includes(child.tag)) collect(child);
        }
    };
    collect(node);
    const cellsOf = (row: HtmlElement) =>
      row.children.filter(
        (c): c is HtmlElement => isElement(c) && (c.tag === 'td' || c.tag === 'th'),
      );
    const caption = captions.flatMap((c) => this.blocks(c.children));
    const hasBlocks = (n: HtmlNode): boolean =>
      isElement(n) &&
      (['table', 'ul', 'ol', 'pre', 'blockquote'].includes(n.tag) || n.children.some(hasBlocks));
    const width = Math.max(0, ...rows.map((row) => cellsOf(row).length));
    if (width === 0) return caption;
    // A table with one column only shapes the page, as in old sites and e-mails.
    if (width === 1 || node.attrs['role'] === 'presentation')
      return [
        ...caption,
        ...rows.flatMap((row) => cellsOf(row).flatMap((cell) => this.blocks(cell.children))),
      ];

    const grid = rows.map((row) =>
      cellsOf(row).flatMap((cell) => {
        const span = Math.min(50, Number.parseInt(cell.attrs['colspan'] ?? '1', 10) || 1);
        if (
          span > 1 ||
          Number(cell.attrs['rowspan'] ?? 1) > 1 ||
          hasBlocks({ ...cell, tag: 'div' })
        )
          this.simplified = true;
        const text = this.blocks(cell.children)
          .join('<br>')
          .replace(/ *\n/g, '<br>')
          .replaceAll('|', '\\|');
        return [text, ...Array.from({ length: span - 1 }, () => '')];
      }),
    );
    const columns = Math.max(...grid.map((row) => row.length));
    const first = rows[0];
    const firstIsHeader = first !== undefined && cellsOf(first).every((cell) => cell.tag === 'th');
    const header = firstIsHeader ? (grid.shift() ?? []) : [];
    const align = Array.from({ length: columns }, (_, i) => {
      const cell = rows[0] && cellsOf(rows[0])[i];
      const value =
        cell?.attrs['align'] ?? /text-align:\s*(\w+)/i.exec(cell?.attrs['style'] ?? '')?.[1] ?? '';
      return { right: '--:', center: ':-:' }[value.toLowerCase()] ?? '---';
    });
    const line = (cells: readonly string[]) =>
      `| ${Array.from({ length: columns }, (_, i) => cells[i] ?? '').join(' | ')} |`;
    return [...caption, [line(header), `| ${align.join(' | ')} |`, ...grid.map(line)].join('\n')];
  }
}

export const engine: Engine<HtmlToMarkdownOptions | undefined> = (input, options): EngineResult => {
  const note = (
    severity: Diagnostic['severity'],
    code: (typeof HTML_TO_MARKDOWN_CODES)[number],
    message: string,
  ): Diagnostic => ({
    severity,
    code,
    message,
    line: 1,
    column: 1,
    offset: 0,
  });
  if (utf8ByteLength(input) > HARD_BYTES)
    return {
      ok: false,
      diagnostics: [
        note('error', 'INPUT_TOO_LARGE', `The HTML is larger than ${formatBytes(HARD_BYTES)}.`),
      ],
    };
  if (input.trim() === '')
    return {
      ok: false,
      diagnostics: [note('error', 'HTML_EMPTY_INPUT', 'Enter HTML to convert.')],
    };
  const writer = new Writer(options ?? {});
  let blocks: string[];
  try {
    blocks = writer.blocks(parseHtml(input).children);
  } catch (error) {
    if (!(error instanceof HtmlTooComplexError)) throw error;
    return {
      ok: false,
      diagnostics: [
        note(
          'error',
          'INPUT_TOO_COMPLEX',
          `The HTML has more than 300,000 parts or ${MAX_DEPTH} levels.`,
        ),
      ],
    };
  }
  if (blocks.length === 0)
    return {
      ok: false,
      diagnostics: [
        note(
          'error',
          'HTML_NO_TEXT',
          'There is no text in this HTML, only tags, scripts or styles.',
        ),
      ],
    };
  const diagnostics: Diagnostic[] = [];
  if (writer.simplified)
    diagnostics.push(
      note(
        'warning',
        'HTML_TABLE_SIMPLIFIED',
        'A table has merged cells or lists in its cells. Markdown tables cannot do that, so check the result.',
      ),
    );
  if (writer.dropped.size > 0)
    diagnostics.push(
      note(
        'info',
        'HTML_DROPPED',
        `Left out, because Markdown has nothing for it: ${[...writer.dropped].join(', ')}.`,
      ),
    );
  if (writer.references.length > 0) blocks.push(writer.references.join('\n'));
  return { ok: true, output: `${blocks.join('\n\n')}\n`, diagnostics };
};
