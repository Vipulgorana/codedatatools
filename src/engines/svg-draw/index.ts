/**
 * A small SVG tree for tools that draw (ADR-095). The same tree becomes a file with `svgText` and
 * React elements on the page, so text from the visitor is never put together as markup by hand and
 * never reaches the page as HTML.
 */
export interface SvgNode {
  tag: string;
  attrs: Record<string, string | number | undefined>;
  children: readonly (SvgNode | string)[];
}

export const FONT = 'Arial, Helvetica, sans-serif';

export function el(
  tag: string,
  attrs: SvgNode['attrs'] = {},
  ...children: readonly (SvgNode | string | null | undefined | false)[]
): SvgNode {
  return { tag, attrs, children: children.filter((c): c is SvgNode | string => Boolean(c)) };
}

/** Two decimals are finer than any screen or printer needs. */
export const px = (n: number): number => Math.round(n * 100) / 100 || 0;

/** Characters that XML 1.0 does not allow, also not as entities. */
// eslint-disable-next-line no-control-regex
const NOT_XML = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;

const escapeText = (s: string) =>
  s.replace(NOT_XML, ' ').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function write(node: SvgNode): string {
  const attrs = Object.entries(node.attrs)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => ` ${k}="${escapeText(String(v)).replaceAll('"', '&quot;')}"`)
    .join('');
  if (node.children.length === 0) return `<${node.tag}${attrs}/>`;
  const inner = node.children.map((c) => (typeof c === 'string' ? escapeText(c) : write(c)));
  return `<${node.tag}${attrs}>${inner.join('')}</${node.tag}>`;
}

export const svgText = (node: SvgNode): string => write(node);

export function figure(
  size: { width: number; height: number },
  label: string,
  background: string | null,
  children: readonly (SvgNode | null | false)[],
): SvgNode {
  const { width, height } = size;
  return el(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      'font-family': FONT,
    },
    el('title', {}, label),
    background !== null && el('rect', { width, height, fill: background }),
    ...children,
  );
}

/** Widths of the characters from space to ~ in thousandths of the size. Arial and Helvetica share them. */
const widthsOf = (list: string) => list.split(' ').map((n) => Number(n) / 1000);
const REGULAR = widthsOf(
  '278 278 355 556 556 889 667 222 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 222 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584',
);
const BOLD = widthsOf(
  '278 333 474 556 556 889 722 278 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 278 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584',
);

const widthOf = (char: string, widths: readonly number[]): number => {
  let code = char.codePointAt(0) ?? 0;
  if (code >= 0x0300 && code <= 0x036f) return 0;
  if (code > 0x7e) code = char.normalize('NFD').codePointAt(0) ?? code; // é is as wide as e
  const known = widths[code - 32];
  if (known !== undefined) return known;
  // East Asian characters and emoji fill a square; other scripts and signs are narrower.
  return code >= 0x1100 && (code < 0x2000 || code >= 0x2e80) ? 1 : 0.64;
};

/**
 * Width of a text in Arial. Engines have no canvas to measure with, and the
 * reader's device can use another font.
 */
export function textWidth(text: string, size: number, bold = false): number {
  const widths = bold ? BOLD : REGULAR;
  let sum = 0;
  for (const char of text) sum += widthOf(char, widths);
  return sum * size;
}

const graphemes = new Intl.Segmenter('und', { granularity: 'grapheme' });

/** Cuts a text to a width and ends it with an ellipsis. */
export function fitText(text: string, maxWidth: number, size: number, bold = false): string {
  const line = text.replace(/\s+/g, ' ').trim();
  if (textWidth(line, size, bold) <= maxWidth) return line;
  let out = '';
  let used = textWidth('…', size, bold);
  for (const { segment } of graphemes.segment(line)) {
    used += textWidth(segment, size, bold);
    if (used > maxWidth) break;
    out += segment;
  }
  return `${out.trimEnd()}…`;
}

/** Breaks a text at spaces into at most `maxLines` lines; the last one is cut if needed. */
export function wrapText(text: string, maxWidth: number, size: number, maxLines: number): string[] {
  const lines: string[] = [];
  const words = text.trim().split(/\s+/);
  while (words.length > 0 && lines.length < maxLines) {
    let line = words.shift() ?? '';
    if (lines.length === maxLines - 1) {
      lines.push(fitText([line, ...words].join(' '), maxWidth, size));
      return lines;
    }
    while (words[0] !== undefined && textWidth(`${line} ${words[0]}`, size) <= maxWidth)
      line += ` ${words.shift()}`;
    lines.push(fitText(line, maxWidth, size));
  }
  return lines;
}

export interface ExamplePicture {
  src: string;
  width: number;
  height: number;
  alt: string;
}

/** The drawing in an engine's `data`, as an address for an <img>. */
export function pictureOf(data: unknown): ExamplePicture | undefined {
  if (typeof data !== 'object' || data === null || !('tree' in data) || !('svg' in data))
    return undefined;
  const { svg, tree, name } = data as { svg: unknown; tree: unknown; name?: unknown };
  if (typeof svg !== 'string' || typeof tree !== 'object') return undefined;
  const { attrs } = tree as SvgNode;
  return {
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    width: Number(attrs.width),
    height: Number(attrs.height),
    alt: String(name ?? ''),
  };
}
