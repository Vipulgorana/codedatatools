/** Writes the document tree as HTML text. The text is never given to the page as markup. */
import { isSafeAddress, type Block, type Inline } from './ast';

export interface HtmlOptions {
  /** Keep HTML from the source and every link address. The result is then only as safe as the source. */
  raw: boolean;
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (s: string): string => s.replace(/[&<>"]/g, (c) => ENTITIES[c] ?? c);

const TAGS = { emphasis: 'em', strong: 'strong', strike: 'del' } as const;
const titleAttribute = (title: string): string => (title ? ` title="${escapeHtml(title)}"` : '');

function inlineHtml(items: readonly Inline[], options: HtmlOptions): string {
  let out = '';
  for (const item of items) {
    switch (item.type) {
      case 'text':
        out += escapeHtml(item.text);
        break;
      case 'code':
        out += `<code>${escapeHtml(item.text)}</code>`;
        break;
      case 'html':
        out += options.raw ? item.text : item.text.startsWith('<!--') ? '' : escapeHtml(item.text);
        break;
      case 'break':
        out += item.raw === undefined ? '<br />\n' : options.raw ? item.raw : '<br />';
        break;
      case 'softbreak':
        out += '\n';
        break;
      case 'link': {
        const text = inlineHtml(item.children, options);
        out +=
          options.raw || isSafeAddress(item.href)
            ? `<a href="${escapeHtml(item.href)}"${titleAttribute(item.title)}>${text}</a>`
            : text;
        break;
      }
      case 'image':
        out +=
          options.raw || isSafeAddress(item.src)
            ? `<img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt)}"${titleAttribute(item.title)} />`
            : escapeHtml(item.alt);
        break;
      case 'tag': {
        const text = inlineHtml(item.children, options);
        out += options.raw ? item.open + text + item.close : `<${item.name}>${text}</${item.name}>`;
        break;
      }
      default:
        out += `<${TAGS[item.type]}>${inlineHtml(item.children, options)}</${TAGS[item.type]}>`;
    }
  }
  return out;
}

const checkbox = (checked: boolean | undefined): string =>
  checked === undefined
    ? ''
    : `<input type="checkbox"${checked ? ' checked=""' : ''} disabled="" /> `;

function itemHtml(
  item: { checked?: boolean; children: readonly Block[] },
  tight: boolean,
  options: HtmlOptions,
): string {
  let out = '<li>';
  let box = checkbox(item.checked);
  let afterText = true; // the text of a tight item stays on the line of its <li>
  for (const block of item.children) {
    if (block.type === 'paragraph') {
      const text = box + inlineHtml(block.children, options);
      out += tight ? (afterText ? '' : '\n') + text : `\n<p>${text}</p>`;
      box = '';
      afterText = tight ? false : afterText;
    } else out += `\n${blockHtml(block, options)}`;
    if (block.type !== 'paragraph' || !tight) afterText = false;
  }
  const last = item.children.at(-1);
  const inlineEnd = !last || (tight && last.type === 'paragraph');
  return `${out}${inlineEnd ? '' : '\n'}</li>\n`;
}

function blockHtml(block: Block, options: HtmlOptions): string {
  switch (block.type) {
    case 'paragraph':
      return `<p>${inlineHtml(block.children, options)}</p>`;
    case 'heading':
      return `<h${block.level}>${inlineHtml(block.children, options)}</h${block.level}>`;
    case 'code': {
      const language = /^\S+/.exec(block.info)?.[0];
      const name = language ? ` class="language-${escapeHtml(language)}"` : '';
      return `<pre><code${name}>${escapeHtml(block.text)}</code></pre>`;
    }
    case 'html':
      return options.raw ? block.text : `<pre><code>${escapeHtml(block.text)}\n</code></pre>`;
    case 'rule':
      return '<hr />';
    case 'quote':
      return `<blockquote>\n${blocksHtml(block.children, options)}</blockquote>`;
    case 'list': {
      const tag = block.ordered ? 'ol' : 'ul';
      const start = block.ordered && block.start !== 1 ? ` start="${block.start}"` : '';
      const items = block.items.map((item) => itemHtml(item, block.tight, options)).join('');
      return `<${tag}${start}>\n${items}</${tag}>`;
    }
    case 'table': {
      const row = (cells: readonly Inline[][], tag: 'th' | 'td'): string =>
        `<tr>\n${cells
          .map((cell, i) => {
            const align = block.align[i] ? ` align="${block.align[i]}"` : '';
            return `<${tag}${align}>${inlineHtml(cell, options)}</${tag}>\n`;
          })
          .join('')}</tr>\n`;
      const body = block.rows.map((cells) => row(cells, 'td')).join('');
      return `<table>\n<thead>\n${row(block.head, 'th')}</thead>\n${body ? `<tbody>\n${body}</tbody>\n` : ''}</table>`;
    }
  }
}

export function blocksHtml(blocks: readonly Block[], options: HtmlOptions): string {
  let out = '';
  for (const block of blocks) {
    if (!options.raw && isComment(block)) continue;
    out += `${blockHtml(block, options)}\n`;
  }
  return out;
}

/** An HTML block that is one comment. Browsers show nothing for it, so neither do we. */
export const isComment = (block: Block): boolean =>
  block.type === 'html' && /^\s*<!--(?:(?!-->)[^])*-->\s*$/.test(block.text);

/** Text of inline content, for the title of a full page. */
export function plainText(items: readonly Inline[]): string {
  let out = '';
  for (const item of items) {
    if (item.type === 'text' || item.type === 'code') out += item.text;
    else if (item.type === 'image') out += item.alt;
    else if ('children' in item) out += plainText(item.children);
    else if (item.type !== 'html') out += ' ';
  }
  return out;
}
