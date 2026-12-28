/**
 * Two documents line by line with their differences marked, side by side from 1024 px and in one
 * column below. Only the blocks of rows near the visible part are in the page, because a document
 * can have several hundred thousand lines. Text is always rendered as text nodes.
 */
import {
  memo,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';

export type DiffRowTone = 'same' | 'removed' | 'added' | 'type' | 'value';

export interface DiffCell {
  line: number;
  content: ReactNode;
}

export interface DiffRowView {
  tone: DiffRowTone;
  /** Read out before the row, in place of the general name of its tone. */
  name?: string;
  left: DiffCell | null;
  right: DiffCell | null;
}

export interface DiffRowsHandle {
  /** Brings a row into view: inside the panel, then the page as far as needed. */
  scrollToRow(row: number): void;
}

const TONES: Record<
  Exclude<DiffRowTone, 'same'>,
  { row: string; sign: string; left: string; right: string; name: string }
> = {
  removed: {
    row: 'bg-error-container',
    sign: 'text-error-fg',
    left: '−',
    right: '',
    name: 'Only in left',
  },
  added: {
    row: 'bg-success-container',
    sign: 'text-success-fg',
    left: '',
    right: '+',
    name: 'Only in right',
  },
  type: {
    row: 'bg-primary-container',
    sign: 'text-primary',
    left: 'T',
    right: 'T',
    name: 'Type changed',
  },
  value: {
    row: 'bg-warning-container',
    sign: 'text-warning-fg',
    left: '~',
    right: '~',
    name: 'Value changed',
  },
};

/** The changed part inside a changed line. The underline replaces the colour in contrast themes. */
export const MARK_CLASS: Record<'type' | 'value', string> = {
  type: 'rounded-sm bg-primary/30 text-on-primary-container forced-colors:underline',
  value: 'rounded-sm bg-warning-fg/40 text-on-warning-container forced-colors:underline',
};

const BLOCK = 100;
const ROW_HEIGHT = 20;
/** Equal lines kept around a difference when the others are hidden. */
const CONTEXT = 2;

/** Row numbers to show; a negative number stands for that many hidden equal lines. */
export function visibleRows(count: number, isEqual: (row: number) => boolean): number[] {
  const near = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    if (isEqual(i)) continue;
    near.fill(1, Math.max(0, i - CONTEXT), i + CONTEXT + 1);
  }
  const items: number[] = [];
  let hidden = 0;
  for (let i = 0; i < count; i++) {
    if (near[i]) {
      if (hidden) items.push(-hidden);
      hidden = 0;
      items.push(i);
    } else hidden++;
  }
  if (hidden) items.push(-hidden);
  return items;
}

const cellText = 'min-h-[1lh] min-w-0 pr-md whitespace-pre-wrap [overflow-wrap:anywhere]';
const lineNo =
  'bg-surface-secondary pr-sm text-right text-on-surface-muted tabular-nums select-none';
const gap = 'bg-diff-gap';
/** A bar in the color of the difference, so that it can be found at a glance. */
const edge = 'shadow-[inset_3px_0_0_currentColor]';

function SplitRow({ view, active }: { view: DiffRowView; active: boolean }) {
  const tone = view.tone === 'same' ? null : TONES[view.tone];
  const side = (cell: DiffCell | null, which: 'left' | 'right') => {
    const fill = cell ? (tone?.row ?? '') : gap;
    return (
      <>
        <span className={`${lineNo} ${which === 'right' ? 'border-l border-border' : ''}`}>
          {cell?.line}
        </span>
        <span
          aria-hidden="true"
          className={`text-center font-bold select-none ${fill} ${tone?.sign ?? ''} ${cell && tone ? edge : ''}`}
        >
          {cell && tone?.[which]}
        </span>
        <span className={`${cellText} ${fill}`}>{cell?.content}</span>
      </>
    );
  };
  return (
    <div
      className={`grid grid-cols-[3.5rem_1.25rem_minmax(0,1fr)_3.5rem_1.25rem_minmax(0,1fr)] ${active ? 'relative z-1 outline-2 -outline-offset-2 outline-primary' : ''}`}
      data-diff-row={view.tone}
      data-active-row={active ? 'true' : undefined}
    >
      {tone && <span className="sr-only">{view.name ?? tone.name}: </span>}
      {side(view.left, 'left')}
      {side(view.right, 'right')}
    </div>
  );
}

function UnifiedRow({ view, active }: { view: DiffRowView; active: boolean }) {
  const tone = view.tone === 'same' ? null : TONES[view.tone];
  const line = (sign: string, cell: DiffCell) => (
    <div className={`grid grid-cols-[1.25rem_minmax(0,1fr)] ${tone?.row ?? ''}`}>
      <span
        aria-hidden="true"
        className={`text-center font-bold select-none ${tone?.sign ?? ''} ${tone ? edge : ''}`}
      >
        {sign}
      </span>
      <span className={cellText}>{cell.content}</span>
    </div>
  );
  return (
    <div
      className={active ? 'relative z-1 outline-2 -outline-offset-2 outline-primary' : ''}
      data-diff-row={view.tone}
      data-active-row={active ? 'true' : undefined}
    >
      {tone && <span className="sr-only">{view.name ?? tone.name}: </span>}
      {tone ? (
        <>
          {view.left && line(tone.left, view.left)}
          {view.right && line(view.left ? '→' : tone.right, view.right)}
        </>
      ) : (
        view.right && line('', view.right)
      )}
    </div>
  );
}

const Block = memo(function Block(props: {
  items: readonly number[];
  rowView: (row: number) => DiffRowView;
  split: boolean;
  /** Item position inside this block, or -1. */
  active: number;
}) {
  const Row = props.split ? SplitRow : UnifiedRow;
  return props.items.map((item, i) =>
    item < 0 ? (
      <p
        key={i}
        className="border-y border-border bg-surface-muted px-md font-sans text-label-md text-on-surface-secondary"
      >
        {(-item).toLocaleString('en-US')} equal {item === -1 ? 'line' : 'lines'}
      </p>
    ) : (
      <Row key={i} view={props.rowView(item)} active={i === props.active} />
    ),
  );
});

export function DiffRows(props: {
  label: string;
  items: readonly number[];
  /** Must keep its identity while the result and the filters stay the same. */
  rowView: (row: number) => DiffRowView;
  split: boolean;
  activeRow: number;
  stale: boolean;
  ref?: Ref<DiffRowsHandle>;
}) {
  const { items, rowView, split, activeRow, ref } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const target = useRef<number | null>(null);
  /** Blocks in the page, and the last known height of those taken out. */
  const [{ shown, heights }, setDrawn] = useState<{
    shown: ReadonlySet<number>;
    heights: ReadonlyMap<number, number>;
  }>({ shown: new Set([0]), heights: new Map() });
  const [scrollRequest, setScrollRequest] = useState(0);

  const blocks = useMemo(
    () =>
      Array.from({ length: Math.ceil(items.length / BLOCK) }, (_, b) =>
        items.slice(b * BLOCK, (b + 1) * BLOCK),
      ),
    [items],
  );
  const activeItem = useMemo(() => items.indexOf(activeRow), [items, activeRow]);

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    let measured = new Map<number, number>();
    const observer = new IntersectionObserver(
      (changes) => {
        const updates = changes.map(({ target: el, isIntersecting }) => ({
          b: Number((el as HTMLElement).dataset['block']),
          isIntersecting,
          height: el.getBoundingClientRect().height,
        }));
        measured = new Map(measured);
        for (const u of updates) if (!u.isIntersecting) measured.set(u.b, u.height);
        const heights = measured;
        setDrawn((before) => {
          const next = new Set(before.shown);
          for (const u of updates)
            if (u.isIntersecting) next.add(u.b);
            else next.delete(u.b);
          return { shown: next, heights };
        });
      },
      { root, rootMargin: '800px 0px' },
    );
    for (const el of root.querySelectorAll('[data-block]')) observer.observe(el);
    return () => observer.disconnect();
  }, [blocks, split]);

  useImperativeHandle(
    ref,
    () => ({
      scrollToRow(row) {
        const item = items.indexOf(row);
        if (item < 0) return;
        target.current = item;
        setDrawn((before) => ({
          ...before,
          shown: new Set(before.shown).add(Math.floor(item / BLOCK)),
        }));
        setScrollRequest((n) => n + 1);
      },
    }),
    [items],
  );

  useEffect(() => {
    const root = scroller.current;
    const item = target.current;
    if (!root || item === null) return;
    target.current = null;
    const block = root.querySelector(`[data-block="${Math.floor(item / BLOCK)}"]`);
    const row = block?.children[item % BLOCK];
    if (!row) return;
    const box = root.getBoundingClientRect();
    const at = row.getBoundingClientRect();
    if (at.top < box.top || at.bottom > box.bottom)
      root.scrollTop += at.top - box.top - (root.clientHeight - at.height) / 2;
    // The panel itself can reach below the window.
    row.scrollIntoView({ block: 'nearest' });
  }, [scrollRequest]);

  return (
    <div
      ref={scroller}
      role="region"
      aria-label={props.label}
      // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
      tabIndex={0} // scrollable, so it needs keyboard access
      className={`max-h-[max(24rem,70dvh)] overflow-y-auto bg-editor py-xs font-mono text-mono-md text-on-editor ${props.stale ? 'grayscale' : ''}`}
      data-diff-view={split ? 'side-by-side' : 'unified'}
    >
      {blocks.map((block, b) => (
        <div
          key={b}
          data-block={b}
          style={shown.has(b) ? undefined : { height: heights.get(b) ?? block.length * ROW_HEIGHT }}
        >
          {shown.has(b) && (
            <Block
              items={block}
              rowView={rowView}
              split={split}
              active={Math.floor(activeItem / BLOCK) === b ? activeItem % BLOCK : -1}
            />
          )}
        </div>
      ))}
    </div>
  );
}
