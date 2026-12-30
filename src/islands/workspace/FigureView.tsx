/**
 * Shows a drawing that an engine made (ADR-095): the tree becomes React elements, so text from the
 * visitor stays text. The same drawing is saved as SVG, or as PNG through a canvas.
 */
import {
  createElement,
  memo,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { canvasBlob } from '../../lib/canvas-blob';
import type { SvgNode } from '../../engines/svg-draw';
import { MAX_PNG_PIXELS, MAX_PNG_SIDE } from '../../engines/svg-to-png';
import { Icon } from './Icon';
import { loadSvgImage } from './ImagePreview';
import { Select } from './OptionsBar';
import { Disclosure, ToolbarButton } from './parts';

/** What the drawing stands on, so that the space around it belongs to it. Undefined: transparent. */
export const groundOf = ({ tree }: Pick<Figure, 'tree'>): string | undefined => {
  const first = tree.children.find((c) => typeof c !== 'string' && c.tag === 'rect');
  return typeof first === 'object' && first.attrs.width === tree.attrs.width
    ? String(first.attrs.fill)
    : undefined;
};

export interface Figure {
  svg: string;
  tree: SvgNode;
  /** Invisible areas over the drawing; their <title> is what the pointer shows. */
  hits: SvgNode[];
  name: string;
}

const PLAIN = /^(?:aria|data)-/;
const camel = (name: string) =>
  PLAIN.test(name) ? name : name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function toElement(node: SvgNode | string, key: number): ReactNode {
  if (typeof node === 'string') return node;
  const attrs = Object.entries(node.attrs).map(([k, v]) => [camel(k), v]);
  return createElement(
    node.tag,
    { key, ...Object.fromEntries(attrs) },
    ...node.children.map(toElement),
  );
}

const Marks = memo(function Marks({ tree }: { tree: SvgNode }) {
  return tree.children
    .filter((c) => typeof c !== 'string' && c.tag !== 'title')
    .map((c, i) => toElement(c, i));
});

const hitText = (hit: SvgNode | undefined): string => {
  const title = hit?.children.find((c) => typeof c !== 'string' && c.tag === 'title');
  return typeof title === 'object' ? title.children.join('') : '';
};

const HitAreas = memo(function HitAreas({
  hits,
  pressable,
}: {
  hits: SvgNode[];
  pressable: boolean;
}) {
  return hits.map((hit, i) => {
    const { tag, attrs } = hit;
    const button = pressable && attrs['data-path'] !== undefined;
    return toElement(
      {
        tag,
        attrs: {
          ...attrs,
          'data-hit': i,
          ...(button && {
            role: 'button',
            tabIndex: 0,
            className: 'cursor-pointer',
            'aria-expanded': attrs['data-open'],
            'aria-label': hitText(hit),
          }),
        },
        children: [],
      },
      i,
    );
  });
});

/** The drawing itself, with the values under the pointer or finger. */
export function FigureCanvas({
  figure,
  label,
  zoom,
  fluid,
  fills,
  onPress,
}: {
  figure: Figure;
  label: string;
  zoom?: number;
  /** Readable in any width, so it needs no scrolling on phones. */
  fluid?: boolean;
  /** On a wide screen as large as the box around it allows. */
  fills?: boolean;
  /** For areas with `data-path`: they become buttons. */
  onPress?: (path: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<{
    index: number;
    x: number;
    y: number;
    left: boolean;
    up: boolean;
  } | null>(null);
  const { tree, hits } = figure;
  const width = Number(tree.attrs.width);
  const height = Number(tree.attrs.height);
  const text = over ? hitText(hits[over.index]) : '';
  const guide = over ? hits[over.index]?.attrs : undefined;

  function follow(e: PointerEvent) {
    const target = e.target instanceof Element ? e.target.closest('[data-hit]') : null;
    const frame = box.current?.getBoundingClientRect();
    if (!target || !frame) return setOver(null);
    const x = e.clientX - frame.left;
    setOver({
      index: Number(target.getAttribute('data-hit')),
      x,
      y: e.clientY - frame.top,
      up: e.clientY - frame.top > frame.height / 2,
      left: x > frame.width / 2,
    });
  }

  function press(target: EventTarget): boolean {
    const path = target instanceof Element ? target.getAttribute('data-path') : null;
    if (path === null) return false;
    onPress?.(path);
    return true;
  }

  return (
    <div
      ref={box}
      className={`relative ${zoom ? 'w-max' : fluid ? '' : 'max-lg:min-w-[34rem]'} ${fills ? 'lg:h-full' : ''}`}
      onPointerLeave={() => setOver(null)}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role={onPress ? 'group' : 'img'}
        aria-label={label}
        fontFamily="Arial, Helvetica, sans-serif"
        // On a wide screen the drawing is no taller than what shows without scrolling.
        className={
          zoom
            ? 'block max-w-none'
            : fills
              ? 'block h-auto w-full lg:h-full'
              : 'block h-auto w-full lg:max-h-[max(240px,calc(100dvh-400px))]'
        }
        {...(zoom && { width: width * zoom, height: height * zoom })}
        onPointerMove={follow}
        onPointerDown={follow}
        {...(onPress && {
          onClick: (e: MouseEvent) => press(e.target),
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            if (press(e.target)) e.preventDefault();
          },
        })}
        data-figure
      >
        <Marks tree={tree} />
        {guide?.['data-x'] !== undefined && (
          <line
            x1={guide['data-x']}
            x2={guide['data-x']}
            y1={guide.y}
            y2={Number(guide.y) + Number(guide.height)}
            stroke="#8c8c8c"
            strokeDasharray="3 3"
          />
        )}
        <HitAreas hits={hits} pressable={onPress !== undefined} />
      </svg>
      {over && text && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 max-w-64 rounded-base border border-border-strong bg-surface px-sm py-xs text-body-sm wrap-anywhere whitespace-pre-line text-on-surface shadow-overlay"
          // Set by script on the element (CSSOM), which the CSP allows.
          style={{
            ...(over.up ? { bottom: `calc(100% - ${over.y - 10}px)` } : { top: over.y + 14 }),
            ...(over.left ? { right: `calc(100% - ${over.x - 10}px)` } : { left: over.x + 14 }),
          }}
          data-figure-tip
        >
          {text}
        </div>
      )}
    </div>
  );
}

const fileName = (name: string) =>
  name
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'picture';

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Download and copy buttons for a drawing. */
export function FigureActions({
  figure,
  ready,
  menu,
  extra,
}: {
  figure: Figure;
  ready: boolean;
  /** One "Save picture" button that opens the choices, instead of all of them in a row. */
  menu?: boolean;
  /** More entries for the menu. */
  extra?: ReactNode;
}) {
  const id = useId();
  const [scale, setScale] = useState(2);
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(''), 6000);
    return () => window.clearTimeout(timer);
  }, [note]);
  const width = Number(figure.tree.attrs.width);
  const height = Number(figure.tree.attrs.height);
  const largest = Math.min(
    MAX_PNG_SIDE / Math.max(width, height),
    Math.sqrt(MAX_PNG_PIXELS / (width * height)),
  );
  const scales = useMemo(() => {
    const fits = [1, 2, 3, 4].filter((s) => s <= largest);
    return fits.length > 0 ? fits : [largest];
  }, [largest]);
  const used = scales.includes(scale) ? scale : (scales.at(-1) ?? 1);
  const pixels = (s: number) =>
    `${Math.floor(width * s).toLocaleString('en-US')} × ${Math.floor(height * s).toLocaleString('en-US')} px`;
  const name = fileName(figure.name);

  async function makePng(): Promise<Blob> {
    const canvas = document.createElement('canvas');
    try {
      const image = await loadSvgImage(figure.svg);
      canvas.width = Math.floor(width * used);
      canvas.height = Math.floor(height * used);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('no canvas');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await canvasBlob(canvas);
      if (!blob) throw new Error('no PNG');
      return blob;
    } finally {
      canvas.width = canvas.height = 0; // Safari keeps the memory until then
    }
  }
  const savePng = async () => {
    try {
      saveBlob(await makePng(), `${name}.png`);
      setNote(`Downloaded ${name}.png.`);
    } catch {
      setNote('Your browser could not make the PNG. Try a smaller size, or SVG.');
    }
  };
  const copyPng = async () => {
    try {
      // Safari wants the promise, not the finished picture, or it forgets that a button was pressed.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': makePng() })]);
      setNote('Copied the picture.');
    } catch {
      setNote('Copying was blocked by the browser. Use Download PNG.');
    }
  };
  const saveSvg = () => {
    saveBlob(new Blob([figure.svg], { type: 'image/svg+xml' }), `${name}.svg`);
    setNote(`Downloaded ${name}.svg.`);
  };
  const reason = 'the picture is out of date';
  const download = (type: string, save: () => void, variant: 'primary' | 'secondary') => (
    <ToolbarButton
      icon="download"
      variant={variant}
      onClick={save}
      disabled={!ready}
      reason={reason}
    >
      Download {type}
    </ToolbarButton>
  );
  const png = () => void savePng();
  const more = (
    <>
      <ToolbarButton
        icon="content_copy"
        onClick={() => void copyPng()}
        disabled={!ready}
        reason={reason}
      >
        Copy PNG
      </ToolbarButton>
      <span className="flex max-w-full items-center justify-between gap-xs px-sm">
        <label htmlFor={id} className="text-label-md">
          PNG size
        </label>
        <Select id={id} value={used} onChange={(e) => setScale(Number(e.target.value))}>
          {scales.map((s) => (
            <option key={s} value={s}>
              {pixels(s)}
            </option>
          ))}
        </Select>
      </span>
    </>
  );
  const status = (
    <span
      role="status"
      className={menu ? 'text-body-sm text-on-surface-secondary' : note ? 'cdt-figure-note' : ''}
    >
      {note}
    </span>
  );
  return menu ? (
    <Disclosure
      variant="secondary"
      panelClassName="right-0 w-64 p-sm"
      label={
        <>
          <Icon name="download" size={16} />
          Save picture
        </>
      }
    >
      <div className="flex flex-col items-stretch gap-xs">
        {download('PNG', png, 'secondary')}
        {download('SVG', saveSvg, 'secondary')}
        {more}
        {status}
      </div>
    </Disclosure>
  ) : (
    <>
      {download('PNG', png, 'primary')}
      {download('SVG', saveSvg, 'secondary')}
      <Disclosure
        variant="secondary"
        panelClassName="right-0 flex w-72 flex-col items-stretch gap-xs p-sm"
        label={
          <>
            <Icon name="keyboard_arrow_down" size={16} />
            More
          </>
        }
      >
        {more}
        {extra}
      </Disclosure>
      {status}
    </>
  );
}
