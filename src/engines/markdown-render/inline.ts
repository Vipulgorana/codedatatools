/**
 * Inline half of the Markdown parser: CommonMark 0.31.2 §6 plus the GitHub Flavored Markdown
 * extensions strikethrough and autolinks. Follows the delimiter-stack method from the appendix of
 * the CommonMark specification. Every scan that can fail remembers that it failed, so that hostile
 * input stays close to linear.
 */
import { getWhatwgEntities } from '../html-entity-shared/whatwg-entities';
import { INLINE_TAGS, type Inline, type InlineTag } from './ast';

/** Elements inside each other within one paragraph; deeper markup is dropped, its text is kept. */
export const MAX_INLINE_DEPTH = 50;
/** Open `INLINE_TAGS` per element, so that tags cannot multiply the depth above. */
const MAX_OPEN_TAGS = 4;

export interface Reference {
  href: string;
  title: string;
}

/** Shared by all inline text of one document. */
export interface InlineContext {
  references: ReadonlyMap<string, Reference>;
  /** Characters that reference links may still add, so that a few definitions cannot fill memory. */
  expansionLeft: number;
  nodes: number;
  tooDeep: boolean;
}

// ---- shared text helpers ---------------------------------------------------------------------

const ESCAPABLE = /[!-/:-@[-`{-~]/;
const ENTITY = /&(?:#x[a-f0-9]{1,6}|#[0-9]{1,7}|[a-z][a-z0-9]{1,31});/iy;
const ESCAPE_OR_ENTITY =
  /\\([!-/:-@[-`{-~])|&(?:#x[a-f0-9]{1,6}|#[0-9]{1,7}|[a-z][a-z0-9]{1,31});/gi;

function decodeEntity(entity: string): string {
  if (entity[1] !== '#') return getWhatwgEntities().decodeMap.get(entity.slice(1, -1)) ?? entity;
  const hex = entity[2] === 'x' || entity[2] === 'X';
  const cp = Number.parseInt(entity.slice(hex ? 3 : 2, -1), hex ? 16 : 10);
  const valid = cp > 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff);
  return valid ? String.fromCodePoint(cp) : '\uFFFD';
}

/** Resolves backslash escapes and character references. */
export const unescapeMarkdown = (s: string): string =>
  /[\\&]/.test(s)
    ? s.replace(ESCAPE_OR_ENTITY, (m, char: string | undefined) => char ?? decodeEntity(m))
    : s;

/** Percent-encodes what a URL cannot hold and leaves existing `%XX` sequences alone. */
export const normalizeAddress = (s: string): string =>
  s.replace(/%(?![0-9a-f]{2})|[^\w%;,/?:@&=+$.!~*'()#-]+/gi, (part) =>
    encodeURI(
      part.replace(
        /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
        '\uFFFD',
      ),
    ),
  );

export const normalizeLabel = (s: string): string =>
  s
    .trim()
    .replace(/[ \t\r\n]+/g, ' ')
    .toLowerCase()
    .toUpperCase();

const match = (re: RegExp, text: string, at: number): string | null => {
  re.lastIndex = at;
  return re.exec(text)?.[0] ?? null;
};

const LABEL = /\[(?:[^\\[\]]|\\[^]){0,999}\]/y;
const SPACE_ONE_NEWLINE = /[ \t]*(?:\n[ \t]*)?/y;
const TITLE = /"(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'|\((?:[^()\\]|\\[^])*\)/y;
const POINTY = /<(?:[^<>\n\\]|\\.)*>/y;

/** End of the link label that starts at `at`, or -1. The label must hold more than white space. */
export function scanLabel(text: string, at: number): number {
  const label = match(LABEL, text, at);
  return label === null ? -1 : at + label.length;
}

export const skipSpace = (text: string, at: number): number =>
  at + (match(SPACE_ONE_NEWLINE, text, at)?.length ?? 0);

export function scanDestination(text: string, at: number): { value: string; end: number } | null {
  if (text[at] === '<') {
    const pointy = match(POINTY, text, at);
    return pointy === null
      ? null
      : { value: normalizeAddress(unescapeMarkdown(pointy.slice(1, -1))), end: at + pointy.length };
  }
  let depth = 0;
  let i = at;
  for (; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 0x5c && ESCAPABLE.test(text[i + 1] ?? '')) i++;
    else if (c === 0x28) {
      if (++depth > 32) return null;
    } else if (c === 0x29) {
      if (depth === 0) break;
      depth--;
    } else if (c <= 0x20 || c === 0x7f) break;
  }
  if (depth > 0 || (i === at && text[i] !== ')')) return null;
  return { value: normalizeAddress(unescapeMarkdown(text.slice(at, i))), end: i };
}

export function scanTitle(text: string, at: number): { value: string; end: number } | null {
  const title = match(TITLE, text, at);
  return title === null
    ? null
    : { value: unescapeMarkdown(title.slice(1, -1)), end: at + title.length };
}

// ---- tree under construction -----------------------------------------------------------------

type Kind = 'root' | 'text' | 'code' | 'break' | 'softbreak' | 'html' | 'link' | 'image' | Mark;
type Mark = 'emphasis' | 'strong' | 'strike';

/** Linked siblings, because closing a delimiter moves a whole run of nodes into a new element. */
interface Node {
  kind: Kind;
  text: string;
  title: string;
  /** Link made from a bare address; it is undone inside a real link. */
  auto: boolean;
  prev: Node | null;
  next: Node | null;
  first: Node | null;
  last: Node | null;
}

const node = (kind: Kind, text = '', title = '', auto = false): Node => ({
  kind,
  text,
  title,
  auto,
  prev: null,
  next: null,
  first: null,
  last: null,
});

function append(parent: Node, child: Node): void {
  child.prev = parent.last;
  child.next = null;
  if (parent.last) parent.last.next = child;
  else parent.first = child;
  parent.last = child;
}

function insertAfter(parent: Node, at: Node, added: Node): void {
  added.prev = at;
  added.next = at.next;
  if (at.next) at.next.prev = added;
  else parent.last = added;
  at.next = added;
}

function remove(parent: Node, child: Node): void {
  if (child.prev) child.prev.next = child.next;
  else parent.first = child.next;
  if (child.next) child.next.prev = child.prev;
  else parent.last = child.prev;
  child.prev = child.next = null;
}

/** Moves the siblings after `from`, up to but not including `until`, into `target`. */
function moveRange(parent: Node, from: Node, until: Node | null, target: Node): void {
  const first = from.next;
  if (!first || first === until) return;
  const last = until ? until.prev : parent.last;
  if (!last) return;
  from.next = until;
  if (until) until.prev = from;
  else parent.last = from;
  first.prev = null;
  last.next = null;
  target.first = first;
  target.last = last;
}

interface Delimiter {
  /** Order in the text; tells which side of a search limit it is on, also after removals. */
  index: number;
  char: string;
  count: number;
  original: number;
  node: Node;
  prev: Delimiter | null;
  next: Delimiter | null;
  canOpen: boolean;
  canClose: boolean;
}

interface Bracket {
  node: Node;
  prev: Bracket | null;
  prevDelimiter: Delimiter | null;
  /** Position after the bracket. */
  index: number;
  image: boolean;
  depth: number;
  bracketAfter: boolean;
}

// ---- scanners --------------------------------------------------------------------------------

const TAG_NAME = '[A-Za-z][A-Za-z0-9-]*';
const ATTRIBUTE =
  '[ \\t\\n]+[A-Za-z_:][\\w.:-]*(?:[ \\t\\n]*=[ \\t\\n]*(?:[^\\s"\'=<>`]+|\'[^\']*\'|"[^"]*"))?';
const TAG = new RegExp(
  `<(?:${TAG_NAME}(?:${ATTRIBUTE})*[ \\t\\n]*/?|/${TAG_NAME}[ \\t\\n]*)>`,
  'y',
);
/** A complete open or closing tag alone on its line starts an HTML block (CommonMark §4.6, 7). */
export const TAG_LINE = new RegExp(
  `^<(?:${TAG_NAME}(?:${ATTRIBUTE})*[ \\t]*/?|/${TAG_NAME}[ \\t]*)>[ \\t]*$`,
);
const URI_AUTOLINK = /<([A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*)>/y;
const EMAIL_AUTOLINK =
  /<([\w.!#$%&'*+/=?^`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*)>/iy;
const PLAIN = /[^\n`[\]\\!<&*_~]+/y;
const BARE_ADDRESS = /https?:\/\/|www\./gi;
const BARE_REST = /[^\s<]*/y;
const MAX_DOMAIN = 253;
const DOMAIN = /[\w\u0080-\uFFFF-]+(?:\.[\w\u0080-\uFFFF-]+)*/y;
const EMAIL_DOMAIN = /[a-z0-9_-]+(?:\.[a-z0-9_-]+)+/iy;
const EMAIL_LOCAL = /[a-z0-9.+_-]/i;
const SPACE = /\s/;
const PUNCTUATION = /[\p{P}\p{S}]/u;

/** Length of the bare web address at `at`, or 0 (GFM "Autolinks (extension)"). */
function bareAddressLength(text: string, at: number): number {
  const scheme = match(/https?:\/\//iy, text, at)?.length ?? 0;
  // The specification allows both only after white space, "*", "_", "~" and "(". GitHub also links
  // "https://" after other characters, such as quotation marks and Chinese text.
  if (at > 0 && !(scheme > 0 ? /[^a-z0-9]/i : /[\s*_~(]/).test(text[at - 1] ?? '')) return 0;
  const domainAt = at + scheme;
  const domain = match(DOMAIN, text.slice(domainAt, domainAt + MAX_DOMAIN + 1), 0);
  if (domain === null || domain.length > MAX_DOMAIN) return 0;
  const parts = domain.replace(/_+$/, '').split('.');
  if (parts.slice(-2).some((part) => part.includes('_'))) return 0;
  if (domainAt === at && parts.length < 2) return 0;
  let end = domainAt + (match(BARE_REST, text, domainAt)?.length ?? 0);
  // A "]" that closes a link label is not part of the address.
  for (let i = domainAt; i < end; i++)
    if (text[i] === ']' && (i + 1 >= text.length || /[\s([]/.test(text[i + 1] ?? ''))) end = i;
  let open = 0;
  let close = 0;
  for (let i = domainAt; i < end; i++) {
    if (text[i] === '(') open++;
    else if (text[i] === ')') close++;
  }
  for (; end > domainAt; end--) {
    const c = text[end - 1] ?? '';
    if (c === ')') {
      if (close <= open) break;
      close--;
    } else if (c === ';') {
      let i = end - 2;
      while (i > domainAt && /[a-z0-9]/i.test(text[i] ?? '')) i--;
      if (text[i] === '&' && i < end - 2) end = i + 1;
      // A lone ";" is trailing punctuation as well.
    } else if (!/[?!.,:*_~'"]/.test(c)) break;
  }
  return end > domainAt ? end - at : 0;
}

const MARKS: Record<string, readonly [single: Mark, double: Mark]> = {
  '*': ['emphasis', 'strong'],
  _: ['emphasis', 'strong'],
  '~': ['strike', 'strike'],
};

/** Parses the inline content of one block. */
export function parseInline(source: string, ctx: InlineContext): Inline[] {
  const text = source.trim();
  if (text === '') return [];
  const root = node('root');
  let pos = 0;
  let delimiters: Delimiter | null = null;
  let delimiterCount = 0;
  let brackets: Bracket | null = null;
  /** Link brackets below this depth contain a link already, so they cannot become one. */
  let linkFloor = 0;
  /** Next possible bare address; -1 when there are no more. */
  let nextBare = -2;
  /** Backtick runs of these lengths have no closing run after the current position. */
  const noCloser = new Set<number>();
  /** Terminators of comments and similar that do not occur again. */
  const missing = new Set<string>();

  const add = (kind: Kind, value = '', title = '', auto = false): Node => {
    const n = node(kind, value, title, auto);
    append(root, n);
    return n;
  };

  function codeSpan(): void {
    const ticks = match(/`+/y, text, pos) ?? '`';
    const start = pos + ticks.length;
    if (!noCloser.has(ticks.length)) {
      const run = /`+/g;
      run.lastIndex = start;
      for (let m = run.exec(text); m; m = run.exec(text)) {
        if (m[0].length !== ticks.length) continue;
        const code = text.slice(start, m.index).replaceAll('\n', ' ');
        const strip = /^ [^]* $/.test(code) && /[^ ]/.test(code);
        add('code', strip ? code.slice(1, -1) : code);
        pos = run.lastIndex;
        return;
      }
      noCloser.add(ticks.length);
    }
    add('text', ticks);
    pos = start;
  }

  /** `<!-- -->`, `<? ?>`, `<!X >` and `<![CDATA[ ]]>`. */
  function scanDeclaration(): string | null {
    const until = (from: number, end: string): string | null => {
      if (missing.has(end)) return null;
      const i = text.indexOf(end, from);
      if (i < 0) {
        missing.add(end);
        return null;
      }
      return text.slice(pos, i + end.length);
    };
    if (text.startsWith('<!-->', pos)) return '<!-->';
    if (text.startsWith('<!--->', pos)) return '<!--->';
    if (text.startsWith('<!--', pos)) return until(pos + 4, '-->');
    if (text.startsWith('<?', pos)) return until(pos + 2, '?>');
    if (text.startsWith('<![CDATA[', pos)) return until(pos + 9, ']]>');
    return /<![A-Za-z]/y.test(text.slice(pos, pos + 3)) ? until(pos + 3, '>') : null;
  }

  function lessThan(): void {
    const uri = match(URI_AUTOLINK, text, pos);
    const email = uri === null ? match(EMAIL_AUTOLINK, text, pos) : null;
    const found = uri ?? email;
    if (found !== null) {
      const address = found.slice(1, -1);
      const link = add('link', normalizeAddress(email === null ? address : `mailto:${address}`));
      append(link, node('text', address));
      pos += found.length;
      return;
    }
    const html = match(TAG, text, pos) ?? scanDeclaration();
    add(html === null ? 'text' : 'html', html ?? '<');
    pos += html?.length ?? 1;
  }

  function delimiterRun(char: string): void {
    let end = pos + 1;
    while (text[end] === char) end++;
    const count = end - pos;
    const n = add('text', text.slice(pos, end));
    if (char !== '~' || count <= 2) {
      let beforeAt = pos - 1;
      if (/[\uDC00-\uDFFF]/.test(text[beforeAt] ?? '')) beforeAt--;
      const before = beforeAt < 0 ? '\n' : String.fromCodePoint(text.codePointAt(beforeAt) ?? 10);
      const after = end >= text.length ? '\n' : String.fromCodePoint(text.codePointAt(end) ?? 10);
      const spaceBefore = SPACE.test(before);
      const spaceAfter = SPACE.test(after);
      const punctuationBefore = PUNCTUATION.test(before);
      const punctuationAfter = PUNCTUATION.test(after);
      const left = !spaceAfter && (!punctuationAfter || spaceBefore || punctuationBefore);
      const right = !spaceBefore && (!punctuationBefore || spaceAfter || punctuationAfter);
      const underscore = char === '_';
      const added: Delimiter = {
        index: delimiterCount++,
        char,
        count,
        original: count,
        node: n,
        prev: delimiters,
        next: null,
        canOpen: left && (!underscore || !right || punctuationBefore),
        canClose: right && (!underscore || !left || punctuationAfter),
      };
      if (delimiters) delimiters.next = added;
      delimiters = added;
    }
    pos = end;
  }

  function removeDelimiter(d: Delimiter): void {
    if (d.prev) d.prev.next = d.next;
    if (d.next) d.next.prev = d.prev;
    else delimiters = d.prev;
  }

  function processEmphasis(bottom: Delimiter | null): void {
    const openersBottom = new Map<string, number>();
    let closer = delimiters;
    if (closer === bottom) return;
    while (closer && closer.prev !== bottom) closer = closer.prev;
    while (closer) {
      if (!closer.canClose) {
        closer = closer.next;
        continue;
      }
      const { char } = closer;
      const strike = char === '~';
      const key = strike
        ? `~${closer.count}`
        : `${char}${closer.canOpen ? 1 : 0}${closer.original % 3}`;
      const floor = openersBottom.get(key) ?? -1;
      let opener = closer.prev;
      let found = false;
      while (opener && opener !== bottom && opener.index > floor) {
        if (opener.char === char && opener.canOpen) {
          found = strike
            ? opener.count === closer.count
            : !(
                (closer.canOpen || opener.canClose) &&
                closer.original % 3 !== 0 &&
                (opener.original + closer.original) % 3 === 0
              );
          if (found) break;
        }
        opener = opener.prev;
      }
      const old: Delimiter = closer;
      if (!found || !opener) {
        closer = closer.next;
        openersBottom.set(key, old.index - 1);
        if (!old.canOpen) removeDelimiter(old);
        continue;
      }
      const use: number = strike ? closer.count : closer.count >= 2 && opener.count >= 2 ? 2 : 1;
      opener.count -= use;
      closer.count -= use;
      opener.node.text = opener.node.text.slice(use);
      closer.node.text = closer.node.text.slice(use);
      const element = node((MARKS[char] ?? ['emphasis', 'strong'])[use === 1 ? 0 : 1]);
      moveRange(root, opener.node, closer.node, element);
      insertAfter(root, opener.node, element);
      // Delimiters between the two can no longer match anything.
      if (opener.next !== closer) {
        opener.next = closer;
        closer.prev = opener;
      }
      if (opener.count === 0) {
        remove(root, opener.node);
        removeDelimiter(opener);
      }
      if (closer.count === 0) {
        const next: Delimiter | null = closer.next;
        remove(root, closer.node);
        removeDelimiter(closer);
        closer = next;
      }
    }
    while (delimiters && delimiters !== bottom) removeDelimiter(delimiters);
  }

  function openBracket(image: boolean): void {
    const n = add('text', image ? '![' : '[');
    const depth = brackets ? brackets.depth + 1 : 0;
    pos += image ? 2 : 1;
    if (brackets) brackets.bracketAfter = true;
    brackets = {
      node: n,
      prev: brackets,
      prevDelimiter: delimiters,
      index: pos,
      image,
      depth,
      bracketAfter: false,
    };
    linkFloor = Math.min(linkFloor, depth);
  }

  /** `(destination "title")` right after the closing bracket. */
  function inlineTarget(): Reference | null {
    if (text[pos] !== '(') return null;
    const destination = scanDestination(text, skipSpace(text, pos + 1));
    if (!destination) return null;
    let end = skipSpace(text, destination.end);
    let title = '';
    if (end > destination.end) {
      const scanned = scanTitle(text, end);
      if (scanned) {
        title = scanned.value;
        end = skipSpace(text, scanned.end);
      }
    }
    if (text[end] !== ')') return null;
    pos = end + 1;
    return { href: destination.value, title };
  }

  function referenceTarget(opener: Bracket, closedAt: number): Reference | null {
    const end = scanLabel(text, pos);
    let label: string;
    if (end > pos + 2) label = text.slice(pos + 1, end - 1);
    else if (!opener.bracketAfter && closedAt - opener.index <= 999)
      label = text.slice(opener.index, closedAt);
    else return null;
    const reference = ctx.references.get(normalizeLabel(label));
    if (!reference) return null;
    const cost = reference.href.length + reference.title.length;
    if (cost > ctx.expansionLeft) return null;
    ctx.expansionLeft -= cost;
    if (end >= 0) pos = end;
    return reference;
  }

  function closeBracket(): void {
    const closedAt = pos++;
    const opener = brackets;
    if (!opener) {
      add('text', ']');
      return;
    }
    const active = opener.image || opener.depth >= linkFloor;
    const target = active ? (inlineTarget() ?? referenceTarget(opener, closedAt)) : null;
    if (!target) {
      brackets = opener.prev;
      add('text', ']');
      return;
    }
    const element = node(opener.image ? 'image' : 'link', target.href, target.title);
    moveRange(root, opener.node, null, element);
    append(root, element);
    // Delimiters inside the brackets pair up with each other only. They are now children of the
    // element, so the element takes the place of the root while they are matched.
    processEmphasisIn(element, opener.prevDelimiter);
    remove(root, opener.node);
    brackets = opener.prev;
    if (!opener.image) linkFloor = opener.depth;
  }

  function processEmphasisIn(element: Node, bottom: Delimiter | null): void {
    const { first, last } = root;
    root.first = element.first;
    root.last = element.last;
    processEmphasis(bottom);
    element.first = root.first;
    element.last = root.last;
    root.first = first;
    root.last = last;
  }

  function lineBreak(): void {
    const { last } = root;
    let hard = false;
    if (last?.kind === 'text' && last.text.endsWith(' ')) {
      hard = last.text.endsWith('  ');
      last.text = last.text.replace(/ +$/, '');
    }
    add(hard ? 'break' : 'softbreak');
    pos++;
    while (text[pos] === ' ' || text[pos] === '\t') pos++;
  }

  /** Text up to the next special character, with the bare web addresses in it. */
  function plain(run: string): void {
    const end = pos + run.length;
    let from = pos;
    for (;;) {
      if (nextBare !== -1 && nextBare < from) {
        BARE_ADDRESS.lastIndex = from;
        nextBare = BARE_ADDRESS.exec(text)?.index ?? -1;
      }
      if (nextBare === -1 || nextBare >= end) break;
      const at = nextBare;
      const length = bareAddressLength(text, at);
      if (length === 0) {
        BARE_ADDRESS.lastIndex = at + 1;
        nextBare = BARE_ADDRESS.exec(text)?.index ?? -1;
        continue;
      }
      if (at > from) add('text', text.slice(from, at));
      const address = text.slice(at, at + length);
      const href = /^w/i.test(address) ? `http://${address}` : address;
      append(add('link', normalizeAddress(href), '', true), node('text', address));
      from = at + length;
      if (from >= end) {
        pos = from; // the address went past a special character
        return;
      }
    }
    add('text', text.slice(from, end));
    pos = end;
  }

  while (pos < text.length) {
    const c = text[pos] ?? '';
    if (c === '\n') lineBreak();
    else if (c === '\\') {
      const next = text[pos + 1] ?? '';
      if (next === '\n') {
        add('break');
        pos += 2;
        while (text[pos] === ' ' || text[pos] === '\t') pos++;
      } else {
        const escaped = ESCAPABLE.test(next);
        add('text', escaped ? next : '\\');
        pos += escaped ? 2 : 1;
      }
    } else if (c === '`') codeSpan();
    else if (c === '*' || c === '_' || c === '~') delimiterRun(c);
    else if (c === '[') openBracket(false);
    else if (c === '!' && text[pos + 1] === '[') openBracket(true);
    else if (c === ']') closeBracket();
    else if (c === '<') lessThan();
    else if (c === '&') {
      const entity = match(ENTITY, text, pos);
      add('text', entity === null ? '&' : decodeEntity(entity));
      pos += entity?.length ?? 1;
    } else {
      const run = match(PLAIN, text, pos);
      if (run === null) {
        add('text', c);
        pos++;
      } else plain(run);
    }
  }
  processEmphasis(null);
  return finish(root, ctx);
}

// ---- conversion to the public tree -----------------------------------------------------------

/** Plain text of an image description. */
function addAlt(image: { alt: string }, n: Node): void {
  if (n.kind === 'text' || n.kind === 'code') image.alt += n.text;
  else if (n.kind === 'break' || n.kind === 'softbreak') image.alt += '\n';
}

/** Walks the linked tree without recursion, because its depth is chosen by the input. */
function finish(root: Node, ctx: InlineContext): Inline[] {
  const out: Inline[] = [];
  interface Frame {
    next: Node | null;
    into: Inline[];
    inLink: boolean;
    image: { alt: string } | null;
    done: ((children: Inline[]) => void) | null;
  }
  const stack: Frame[] = [{ next: root.first, into: out, inLink: false, image: null, done: null }];
  for (let frame = stack.at(-1); frame; frame = stack.at(-1)) {
    const n = frame.next;
    if (!n) {
      frame.done?.(frame.into);
      stack.pop();
      continue;
    }
    frame.next = n.next;
    ctx.nodes++;
    const { into, inLink, image } = frame;
    const nested = (children: Inline[], extra: Partial<Frame> = {}): void => {
      stack.push({ next: n.first, into: children, inLink, image, done: null, ...extra });
    };
    if (image) {
      addAlt(image, n);
      if (n.first) nested(into);
      continue;
    }
    switch (n.kind) {
      case 'text': {
        const last = into.at(-1);
        if (last?.type === 'text') last.text += n.text;
        else if (n.text) into.push({ type: 'text', text: n.text });
        break;
      }
      case 'code':
      case 'html':
        into.push({ type: n.kind, text: n.text });
        break;
      case 'break':
      case 'softbreak':
        into.push({ type: n.kind });
        break;
      case 'image': {
        const added = { type: 'image' as const, src: n.text, title: n.title, alt: '' };
        into.push(added);
        nested([], { image: added });
        break;
      }
      default: {
        // A bare address inside a link is ordinary text; links cannot be nested.
        const flat = n.kind === 'link' && n.auto && inLink;
        if (!flat && stack.length > MAX_INLINE_DEPTH) ctx.tooDeep = true;
        if (flat || stack.length > MAX_INLINE_DEPTH) {
          nested(into);
          break;
        }
        const children: Inline[] = [];
        if (n.kind === 'link') into.push({ type: 'link', href: n.text, title: n.title, children });
        else if (n.kind !== 'root') into.push({ type: n.kind, children });
        const link = inLink || n.kind === 'link';
        nested(children, { inLink: link, done: (c) => polish(c, link, ctx) });
      }
    }
  }
  polish(out, false, ctx);
  return out;
}

/** Last steps on one list of siblings: bare email addresses, then known HTML tags. */
function polish(items: Inline[], inLink: boolean, ctx: InlineContext): void {
  if (!inLink && items.some((i) => i.type === 'text' && i.text.includes('@'))) {
    const linked = items.flatMap((i) => (i.type === 'text' ? linkEmails(i.text, ctx) : [i]));
    items.splice(0, items.length);
    for (const i of linked) items.push(i);
  }
  if (items.some((i) => i.type === 'html')) pairTags(items);
}

function linkEmails(text: string, ctx: InlineContext): Inline[] {
  const out: Inline[] = [];
  let from = 0;
  for (let at = text.indexOf('@'); at >= 0; at = text.indexOf('@', at + 1)) {
    let start = at;
    while (start > from && EMAIL_LOCAL.test(text[start - 1] ?? '')) start--;
    const domain = match(EMAIL_DOMAIN, text, at + 1);
    if (start === at || domain === null || /[-_]$/.test(domain) || text[start - 1] === '/')
      continue;
    const end = at + 1 + domain.length;
    const address = text.slice(start, end);
    if (start > from) out.push({ type: 'text', text: text.slice(from, start) });
    out.push({
      type: 'link',
      href: `mailto:${address}`,
      title: '',
      children: [{ type: 'text', text: address }],
    });
    ctx.nodes += 2;
    from = end;
  }
  if (from < text.length) out.push({ type: 'text', text: text.slice(from) });
  return out;
}

const PLAIN_TAG = /^<(\/?)([a-z]+)[ \t\n]*(\/?)>$/i;
const isInlineTag = (name: string): name is InlineTag =>
  (INLINE_TAGS as readonly string[]).includes(name);

/** Turns `<kbd>x</kbd>` and the like into elements. Whatever has no partner stays `html`. */
function pairTags(items: Inline[]): void {
  const out: Inline[] = [];
  const open: { name: InlineTag; at: number }[] = [];
  for (const item of items) {
    const tag = item.type === 'html' ? PLAIN_TAG.exec(item.text) : null;
    const name = tag?.[2]?.toLowerCase() ?? '';
    if (item.type !== 'html' || !tag) out.push(item);
    else if (name === 'br' && !tag[1]) out.push({ type: 'break', raw: item.text });
    else if (!isInlineTag(name) || tag[3]) out.push(item);
    else if (!tag[1]) {
      if (open.length < MAX_OPEN_TAGS) open.push({ name, at: out.length });
      out.push(item);
    } else {
      let i = open.length - 1;
      while (i >= 0 && open[i]?.name !== name) i--;
      const start = open[i];
      if (!start) {
        out.push(item);
        continue;
      }
      open.length = i;
      const [opening, ...children] = out.splice(start.at);
      out.push({
        type: 'tag',
        name,
        open: opening?.type === 'html' ? opening.text : '',
        close: item.text,
        children,
      });
    }
  }
  items.splice(0, items.length);
  for (const i of out) items.push(i);
}
