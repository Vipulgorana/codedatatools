import { decodeHtmlEntities } from '../html-entity-shared';

export interface HtmlElement {
  tag: string;
  attrs: Record<string, string>;
  children: HtmlNode[];
}
export type HtmlNode = string | HtmlElement;

const VOID = new Set(
  'area base br col embed hr img input link meta param source track wbr'.split(' '),
);
/** Their content is not read as HTML. */
const RAW = new Set([
  'script',
  'style',
  'textarea',
  'title',
  'xmp',
  'noscript',
  'iframe',
  'svg',
  'template',
]);
const BLOCKS =
  'address article aside blockquote details div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p pre section table ul'.split(
    ' ',
  );
/** An opening tag that ends an open element of the listed kinds, up to the nearest boundary. */
const CLOSES: Record<string, { ends: string[]; until: string[] }> = {
  li: { ends: ['li'], until: ['ul', 'ol'] },
  dt: { ends: ['dt', 'dd'], until: ['dl'] },
  dd: { ends: ['dt', 'dd'], until: ['dl'] },
  tr: { ends: ['tr', 'td', 'th'], until: ['table'] },
  td: { ends: ['td', 'th'], until: ['tr', 'table'] },
  th: { ends: ['td', 'th'], until: ['tr', 'table'] },
  tbody: { ends: ['thead', 'tbody', 'tr', 'td', 'th'], until: ['table'] },
  tfoot: { ends: ['tbody', 'tr', 'td', 'th'], until: ['table'] },
  option: { ends: ['option'], until: ['select'] },
};
for (const tag of BLOCKS)
  CLOSES[tag] = { ends: ['p'], until: ['td', 'th', 'li', 'div', 'blockquote', 'dd'] };

const decode = (text: string) =>
  text.includes('&') ? (decodeHtmlEntities(text).output ?? text) : text;

export const MAX_NODES = 3_000_000;
export const MAX_DEPTH = 400;
export class HtmlTooComplexError extends Error {}

const TAG = /<(\/?)([a-z][a-z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/iy;
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function attributes(source: string): Record<string, string> {
  const out: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const match of source.matchAll(ATTRIBUTE)) {
    const name = (match[1] ?? '').toLowerCase();
    if (!(name in out)) out[name] = decode(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return out;
}

/** A forgiving reader for pasted HTML. It repairs what browsers repair often, not every case. */
export function parseHtml(source: string): HtmlElement {
  const root: HtmlElement = { tag: '#root', attrs: {}, children: [] };
  const stack: HtmlElement[] = [root];
  let nodes = 0;
  const top = () => stack.at(-1) ?? root;
  const add = (node: HtmlNode) => {
    if (++nodes > MAX_NODES) throw new HtmlTooComplexError();
    top().children.push(node);
  };
  let at = 0;
  let textFrom = 0;
  const flush = (end: number) => {
    if (end > textFrom) add(decode(source.slice(textFrom, end)));
  };
  while (at < source.length) {
    const open = source.indexOf('<', at);
    if (open < 0) break;
    if (source.startsWith('<!--', open)) {
      flush(open);
      const end = source.indexOf('-->', open + 4);
      at = textFrom = end < 0 ? source.length : end + 3;
      continue;
    }
    if (/^<[!?]/.test(source.slice(open, open + 2))) {
      flush(open);
      const cdata = source.startsWith('<![CDATA[', open);
      const end = source.indexOf(cdata ? ']]>' : '>', open);
      at = textFrom = end < 0 ? source.length : end + (cdata ? 3 : 1);
      continue;
    }
    TAG.lastIndex = open;
    const match = TAG.exec(source);
    if (!match) {
      at = open + 1; // a plain < in the text
      continue;
    }
    flush(open);
    at = textFrom = open + match[0].length;
    const tag = (match[2] ?? '').toLowerCase();
    if (match[1]) {
      const index = stack.findLastIndex((e) => e.tag === tag);
      if (index > 0) stack.length = index;
      continue;
    }
    const rule = Object.hasOwn(CLOSES, tag) ? CLOSES[tag] : undefined;
    if (rule) {
      let cut = -1;
      for (let i = stack.length - 1; i > 0; i--) {
        const name = stack[i]?.tag ?? '';
        if (rule.until.includes(name)) break;
        if (rule.ends.includes(name)) cut = i;
      }
      if (cut > 0) stack.length = cut;
    }
    const element: HtmlElement = { tag, attrs: attributes(match[3] ?? ''), children: [] };
    add(element);
    if (VOID.has(tag) || /\/\s*$/.test(match[3] ?? '')) continue;
    if (RAW.has(tag)) {
      const end = new RegExp(`</${tag}\\s*>`, 'i').exec(source.slice(at));
      const stop = end ? at + end.index : source.length;
      if (tag === 'textarea' || tag === 'title')
        element.children.push(decode(source.slice(at, stop)));
      at = textFrom = end ? stop + end[0].length : source.length;
      continue;
    }
    if (stack.length > MAX_DEPTH) throw new HtmlTooComplexError();
    stack.push(element);
  }
  flush(source.length);
  return root;
}
