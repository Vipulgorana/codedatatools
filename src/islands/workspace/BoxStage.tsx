/** A picture or page with rectangles on it that can be drawn, moved and resized (ADR-079). */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  type Box,
  boxBetween,
  CORNERS,
  dragBox,
  EDGES,
  type Handle,
  SMALLEST,
} from '../../workspace/boxes';

export interface StageBox {
  id: number;
  box: Box;
  /** For screen readers, for example "Signature". */
  label: string;
  /** Keeps the shape. */
  isFixedShape?: boolean;
  content?: ReactNode;
}
const PLACE: Record<Handle, string> = {
  move: '',
  n: 'left-1/2 top-0 cursor-ns-resize',
  s: 'left-1/2 top-full cursor-ns-resize',
  w: 'left-0 top-1/2 cursor-ew-resize',
  e: 'left-full top-1/2 cursor-ew-resize',
  nw: 'left-0 top-0 cursor-nwse-resize',
  se: 'left-full top-full cursor-nwse-resize',
  ne: 'left-full top-0 cursor-nesw-resize',
  sw: 'left-0 top-full cursor-nesw-resize',
};
/** Outside the corners of a small box, so that its middle stays free for moving it. */
const OUTSIDE: Partial<Record<Handle, string>> = {
  nw: '-translate-x-3/4 -translate-y-3/4 items-end justify-end',
  ne: '-translate-x-1/4 -translate-y-3/4 items-end justify-start',
  sw: '-translate-x-3/4 -translate-y-1/4 items-start justify-end',
  se: '-translate-x-1/4 -translate-y-1/4 items-start justify-start',
};
const percent = (value: number) => `${Math.round(value * 1000) / 10}%`;
const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const place = (box: Box) => ({
  left: percent(box.x),
  top: percent(box.y),
  width: percent(box.width),
  height: percent(box.height),
});

function MovableBox(props: {
  item: StageBox;
  isOn: boolean;
  isCrop: boolean;
  boxClass: string;
  onSelect: () => void;
  onStart: (e: React.PointerEvent, handle: Handle) => void;
  onKey: (e: React.KeyboardEvent) => void;
}) {
  const { item, isOn, isCrop, boxClass, onStart } = props;
  const { box, label } = item;
  const element = useRef<HTMLDivElement>(null);
  // A box that was just added may be below the part of the page in view.
  const isNew = useRef(isOn && !isCrop);
  useEffect(() => {
    if (isNew.current) element.current?.scrollIntoView({ block: 'nearest' });
    isNew.current = false;
  }, []);
  return (
    <div
      ref={element}
      role="button"
      tabIndex={0}
      aria-label={`${label}, ${percent(box.x)} from the left, ${percent(box.y)} from the top, ${percent(box.width)} wide, ${percent(box.height)} high`}
      aria-roledescription="movable box"
      aria-pressed={isOn}
      className={`absolute touch-none cursor-move ${boxClass} ${isCrop ? 'shadow-[0_0_0_200vmax_rgb(15_23_42/0.55)]' : ''} ${isOn && !isCrop ? 'outline-2 outline-offset-1 outline-primary' : ''}`}
      style={place(box)}
      onFocus={props.onSelect}
      onPointerDown={(e) => onStart(e, 'move')}
      onKeyDown={props.onKey}
      data-box
    >
      {item.content}
      {(isOn || isCrop) &&
        [...(isCrop ? EDGES : []), ...CORNERS].map((handle) => (
          <span
            key={handle}
            className={`absolute flex size-7 pointer-coarse:size-10 ${PLACE[handle]} ${isCrop ? '-translate-x-1/2 -translate-y-1/2 items-center justify-center' : OUTSIDE[handle]}`}
            onPointerDown={(e) => onStart(e, handle)}
            data-handle={handle}
          >
            <span className="size-2.5 rounded-full border-2 border-primary bg-white pointer-coarse:size-3.5" />
          </span>
        ))}
    </div>
  );
}

export function BoxStage(props: {
  boxes: readonly StageBox[];
  selected: number | null;
  onSelect: (id: number | null) => void;
  onChange: (id: number, box: Box) => void;
  /** With a mouse or a pen. A finger scrolls the page instead. */
  onDraw?: (box: Box) => void;
  onRemove?: (id: number) => void;
  /** Darkens what lies outside, for a crop. */
  isCrop?: boolean;
  /** Frame and fill of a box. */
  boxClass?: string;
  className?: string;
  children: ReactNode;
}) {
  const { boxes, selected, onSelect, onChange, onDraw, onRemove, isCrop } = props;
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    pointer: number;
    x: number;
    y: number;
    from: { id: number; box: Box; handle: Handle; ratio: number | undefined } | null;
  } | null>(null);
  const [drawn, setDrawn] = useState<Box | null>(null);

  const at = (e: { clientX: number; clientY: number }) => {
    const frame = stage.current?.getBoundingClientRect() ?? new DOMRect(0, 0, 1, 1);
    return {
      x: (e.clientX - frame.left) / (frame.width || 1),
      y: (e.clientY - frame.top) / (frame.height || 1),
    };
  };
  const ratioOf = (item: StageBox) =>
    item.isFixedShape ? item.box.width / item.box.height : undefined;

  function start(e: React.PointerEvent, item: StageBox | null, handle: Handle) {
    if (e.button !== 0 || drag.current) return;
    if (!item && (!onDraw || e.pointerType === 'touch')) {
      onSelect(null);
      return;
    }
    e.stopPropagation();
    const point = at(e);
    drag.current = {
      pointer: e.pointerId,
      ...point,
      from: item && { id: item.id, box: item.box, handle, ratio: ratioOf(item) },
    };
    stage.current?.setPointerCapture(e.pointerId);
    onSelect(item?.id ?? null);
  }
  function move(e: React.PointerEvent) {
    const now = drag.current;
    if (now?.pointer !== e.pointerId) return;
    const point = at(e);
    if (now.from)
      onChange(
        now.from.id,
        dragBox(now.from.box, now.from.handle, point.x - now.x, point.y - now.y, now.from.ratio),
      );
    else setDrawn(boxBetween(now.x, now.y, point.x, point.y));
  }
  function end(e: React.PointerEvent, isDone: boolean) {
    const now = drag.current;
    if (now?.pointer !== e.pointerId) return;
    drag.current = null;
    setDrawn(null);
    if (now.from || !isDone) return;
    const point = at(e);
    const box = boxBetween(now.x, now.y, point.x, point.y);
    if (box.width >= SMALLEST / 2 && box.height >= SMALLEST / 2) onDraw?.(box);
  }
  function onKey(e: React.KeyboardEvent, item: StageBox) {
    if ((e.key === 'Delete' || e.key === 'Backspace') && onRemove) {
      e.preventDefault();
      onRemove(item.id);
      return;
    }
    const arrow = ARROWS[e.key];
    if (!arrow || e.altKey || e.metaKey) return;
    e.preventDefault();
    const step = e.ctrlKey ? 0.002 : 0.01;
    onChange(
      item.id,
      dragBox(
        item.box,
        e.shiftKey ? 'se' : 'move',
        arrow[0] * step,
        arrow[1] * step,
        ratioOf(item),
      ),
    );
  }

  const boxClass = props.boxClass ?? 'border-2 border-primary';
  return (
    <div
      ref={stage}
      className={`relative mx-auto w-fit max-w-full select-none ${isCrop ? 'overflow-hidden' : ''} ${onDraw ? 'cursor-crosshair' : ''} ${props.className ?? ''}`}
      onPointerDown={(e) => start(e, null, 'move')}
      onPointerMove={move}
      onPointerUp={(e) => end(e, true)}
      onPointerCancel={(e) => end(e, false)}
      data-stage
    >
      {props.children}
      {drawn && <div className={`absolute ${boxClass}`} style={place(drawn)} />}
      {boxes.map((item) => (
        <MovableBox
          key={item.id}
          item={item}
          isOn={item.id === selected}
          isCrop={isCrop === true}
          boxClass={boxClass}
          onSelect={() => onSelect(item.id)}
          onStart={(e, handle) => start(e, item, handle)}
          onKey={(e) => onKey(e, item)}
        />
      ))}
    </div>
  );
}

export const StageHint = ({ children }: { children?: ReactNode }) => (
  <p className="text-body-sm text-on-surface-secondary">
    {children} Drag a box to move it and its dots to change the size. On a keyboard, use the arrow
    keys, with Shift for the size.
  </p>
);
