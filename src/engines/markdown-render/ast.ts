/** Document tree shared by the Markdown parser, the HTML writer and the preview. Plain data only. */

export type Align = 'left' | 'right' | 'center' | null;

/** Tags without attributes that are kept as elements, because they cannot load or run anything. */
export const INLINE_TAGS = [
  'b',
  'cite',
  'del',
  'em',
  'i',
  'ins',
  'kbd',
  'mark',
  'q',
  's',
  'samp',
  'small',
  'strong',
  'sub',
  'sup',
  'u',
  'var',
] as const;
export type InlineTag = (typeof INLINE_TAGS)[number];

export type Inline =
  | { type: 'text' | 'code'; text: string }
  /** `raw` is set when the source used a `<br>` tag instead of Markdown. */
  | { type: 'break'; raw?: string }
  | { type: 'softbreak' }
  | { type: 'emphasis' | 'strong' | 'strike'; children: Inline[] }
  | { type: 'link'; href: string; title: string; children: Inline[] }
  | { type: 'image'; src: string; title: string; alt: string }
  /** An `INLINE_TAGS` pair. `open` and `close` are the tags as written. */
  | { type: 'tag'; name: InlineTag; open: string; close: string; children: Inline[] }
  | { type: 'html'; text: string };

export interface ListItem {
  /** Task list state; undefined for an ordinary item. */
  checked?: boolean;
  children: Block[];
}

export type Block =
  | { type: 'paragraph'; children: Inline[] }
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: Inline[] }
  | { type: 'code'; info: string; text: string }
  | { type: 'html'; text: string }
  | { type: 'rule' }
  | { type: 'quote'; children: Block[] }
  | { type: 'list'; ordered: boolean; start: number; tight: boolean; items: ListItem[] }
  | { type: 'table'; align: Align[]; head: Inline[][]; rows: Inline[][][] };

const SAFE_LINK = /^(?:https?|mailto|tel|ftp):/i;
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * True for relative addresses and for schemes that cannot run code. An allowlist, so that an unknown
 * scheme is refused. The parser has already percent-encoded spaces and control characters, so a
 * scheme cannot be hidden behind them.
 */
export const isSafeAddress = (address: string): boolean =>
  SAFE_LINK.test(address) || !SCHEME.test(address);
