/**
 * The only place where user image bytes are drawn (ADR-051, SECURITY.md §3). ESLint bans <img> in
 * every other island. An <img> runs no scripts and loads no other files, also for SVG.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { encodeBase64Bytes } from '../../engines/base64-shared';
import {
  describeImage,
  MAX_PREVIEW_PIXELS,
  previewVerdict,
  type ImageInfo,
} from '../../engines/image-shared';
import { ToolbarButton } from './parts';
import { Select } from './OptionsBar';

const REASONS = {
  'too-large': `No preview: the image has more than ${(MAX_PREVIEW_PIXELS / 1e6).toLocaleString('en-US')} million pixels.`,
  'unknown-size':
    'No preview: the image size could not be read. The data may be damaged or cut off.',
};

export function ImagePreview({ bytes, info }: { bytes: Uint8Array; info: ImageInfo }) {
  const ref = useRef<HTMLImageElement>(null);
  const [failedBytes, setFailedBytes] = useState<Uint8Array | null>(null);
  const verdict = previewVerdict(info);
  const failed = failedBytes === bytes;

  useEffect(() => {
    const image = ref.current;
    if (!image) return;
    if (info.format === 'svg') {
      // A data: address, unlike blob:, does not belong to our origin if it is opened in a new tab.
      image.src = `data:${info.mime};base64,${encodeBase64Bytes(bytes).output ?? ''}`;
      return;
    }
    const url = URL.createObjectURL(
      new Blob([bytes as Uint8Array<ArrayBuffer>], { type: info.mime }),
    );
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [bytes, info, failed]);

  return (
    <>
      <p className="font-mono text-mono-sm text-on-surface" data-image-info>
        {describeImage(info)}
      </p>
      {verdict !== 'ok' ? (
        <p className="text-body-sm text-on-surface-secondary">{REASONS[verdict]}</p>
      ) : failed ? (
        <p className="text-body-sm text-on-surface-secondary" data-image-failed>
          Your browser cannot show this image. The data may be damaged or cut off.
          {info.format === 'svg' &&
            ' An SVG file also needs xmlns="http://www.w3.org/2000/svg" on its <svg> element.'}
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center rounded-sm border border-border-input bg-image-checker p-sm">
          <img
            ref={ref}
            alt={`Preview: ${describeImage(info)}`}
            className="max-h-full max-w-full object-contain"
            onError={() => setFailedBytes(bytes)}
            data-image-preview
          />
        </div>
      )}
    </>
  );
}

const svgAddress = (markup: string) =>
  `data:image/svg+xml;base64,${encodeBase64Bytes(new TextEncoder().encode(markup)).output ?? ''}`;

/** Loads an SVG the same way an <img> does, for drawing on a canvas (ADR-058). */
export async function loadSvgImage(markup: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = svgAddress(markup);
  await image.decode();
  return image;
}

/** Loads a raster image for drawing on a canvas (ADR-062). Check its size with `previewVerdict` first. */
export async function loadRasterImage(file: Blob): Promise<HTMLImageElement> {
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Shows an image file that a tool has read or made. `alt` says which one. */
export function BlobPreview({ file, alt }: { file: Blob; alt: string }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <img ref={ref} alt={alt} className="max-h-full max-w-full object-contain" data-image-preview />
  );
}

const ZOOM_STEPS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32];
/** Longest side drawn while zooming, so that a large drawing cannot use up the memory. */
const MAX_DRAWN_SIDE = 8_000;

const BACKDROPS = {
  checker: { label: 'Checkerboard', className: 'bg-image-checker' },
  white: { label: 'White', className: 'bg-white' },
  black: { label: 'Black', className: 'bg-black' },
} as const;
type Backdrop = keyof typeof BACKDROPS;

/** An SVG drawn at any zoom. `markup` needs its own width, height and viewBox (ADR-057). */
export function SvgCanvas({
  markup,
  width,
  height,
  alt = 'Your SVG',
  initialBackdrop = 'checker',
  extra,
}: {
  markup: string;
  width: number;
  height: number;
  alt?: string;
  initialBackdrop?: Backdrop;
  /** More buttons beside the zoom. */
  extra?: ReactNode;
}) {
  const image = useRef<HTMLImageElement>(null);
  /** null fits the drawing into the panel. */
  const [chosenZoom, setZoom] = useState<number | null>(null);
  const [backdrop, setBackdrop] = useState<Backdrop>(initialBackdrop);
  const [failedMarkup, setFailedMarkup] = useState<string | null>(null);
  const failed = failedMarkup === markup;
  const src = useMemo(() => svgAddress(markup), [markup]);
  const largest = Math.max(width, height);
  // The zoom stays when the code changes, and the next drawing can be much larger.
  const zoom = chosenZoom === null ? null : Math.min(chosenZoom, MAX_DRAWN_SIDE / largest);
  const steps = ZOOM_STEPS.filter((z) => z * largest <= MAX_DRAWN_SIDE);

  /** The zoom on screen, also while the drawing is fitted. */
  const shown = () => {
    const el = image.current;
    return zoom ?? (el ? Math.min(el.clientWidth / width, el.clientHeight / height) : 1);
  };
  // Without a further step nothing changes: a fitted drawing can be larger or smaller than them all.
  const larger = () => setZoom(steps.find((z) => z > shown() * 1.01) ?? zoom);
  const smaller = () => setZoom(steps.findLast((z) => z < shown() * 0.99) ?? zoom);

  return (
    <>
      <div className="flex flex-wrap items-center gap-xs" role="group" aria-label="View">
        <ToolbarButton icon="zoom_out" variant="secondary" onClick={smaller}>
          Smaller
        </ToolbarButton>
        <ToolbarButton icon="zoom_in" variant="secondary" onClick={larger}>
          Larger
        </ToolbarButton>
        {extra}
        <ToolbarButton
          icon="fit_screen"
          variant="secondary"
          pressed={zoom === null}
          onClick={() => setZoom(null)}
        >
          Fit
        </ToolbarButton>
        <span className="text-center font-mono text-mono-sm tabular-nums" role="status">
          {zoom === null ? '' : `${Math.round(zoom * 100)}%`}
        </span>
        <label className="inline-flex min-h-control max-w-full flex-wrap items-center gap-xs text-label-md">
          <span>Background</span>
          <Select value={backdrop} onChange={(e) => setBackdrop(e.target.value as Backdrop)}>
            {Object.entries(BACKDROPS).map(([id, { label }]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        </label>
      </div>
      {failed ? (
        <p className="text-body-sm text-on-surface-secondary" data-image-failed>
          Your browser cannot draw this SVG.
        </p>
      ) : (
        <div
          role="region"
          aria-label="Drawing"
          // Scrolls when zoomed in, so it must be reachable by keyboard.
          // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
          tabIndex={0}
          className={`flex min-h-48 flex-1 overflow-auto rounded-sm border border-border-input p-sm ${BACKDROPS[backdrop].className}`}
          data-backdrop={backdrop}
        >
          <img
            ref={image}
            src={src}
            alt={alt}
            {...(zoom !== null && {
              width: Math.max(1, Math.round(width * zoom)),
              height: Math.max(1, Math.round(height * zoom)),
            })}
            className={zoom === null ? 'size-full object-contain' : 'm-auto max-w-none shrink-0'}
            onError={() => setFailedMarkup(markup)}
            data-image-preview
          />
        </div>
      )}
    </>
  );
}

/**
 * The original and the result on top of each other, with a divider to drag (ADR-116). Left of it is
 * the original, right of it the result. Both must have the same proportions.
 */
export function BeforeAfter(props: {
  before: Blob;
  after: Blob;
  beforeAlt: string;
  afterAlt: string;
  width: number;
  height: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const before = useRef<HTMLImageElement>(null);
  const after = useRef<HTMLImageElement>(null);
  const [cut, setCut] = useState(50);

  useEffect(() => {
    const url = URL.createObjectURL(props.before);
    if (before.current) before.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [props.before]);
  useEffect(() => {
    const url = URL.createObjectURL(props.after);
    if (after.current) after.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [props.after]);
  // CSSOM: allowed by the Content Security Policy, unlike a style attribute in the markup.
  useEffect(() => {
    box.current?.style.setProperty('--cdt-cut', `${cut}%`);
    box.current?.style.setProperty('--cdt-ratio', String(props.width / props.height));
  }, [cut, props.width, props.height]);

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { left, width } = e.currentTarget.getBoundingClientRect();
    setCut(Math.round(Math.min(100, Math.max(0, ((e.clientX - left) / width) * 100))));
  };

  return (
    <>
      <div className="h-full min-h-0 w-full flex-1 [container-type:size]">
        <div className="flex size-full items-center justify-center">
          <div
            ref={box}
            className="relative aspect-[var(--cdt-ratio)] w-[min(100cqw,100cqh*var(--cdt-ratio))] cursor-ew-resize touch-pan-y select-none"
            onPointerDown={drag}
            onPointerMove={drag}
            data-before-after
          >
            <img
              ref={before}
              alt={props.beforeAlt}
              draggable={false}
              className="absolute inset-0 size-full"
            />
            <div className="absolute inset-0 bg-image-checker [clip-path:inset(0_0_0_var(--cdt-cut))]">
              <img ref={after} alt={props.afterAlt} draggable={false} className="size-full" />
            </div>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[var(--cdt-cut)] w-0.5 -translate-x-1/2 bg-primary"
            />
          </div>
        </div>
      </div>
      <label className="flex w-full items-center gap-sm rounded-base bg-surface px-sm text-label-md text-on-surface">
        <span>Before</span>
        <input
          type="range"
          min={0}
          max={100}
          value={cut}
          aria-label="Divider between before and after"
          onChange={(e) => setCut(Number(e.target.value))}
          className="min-h-control min-w-0 flex-1 accent-primary"
        />
        <span>After</span>
      </label>
    </>
  );
}
