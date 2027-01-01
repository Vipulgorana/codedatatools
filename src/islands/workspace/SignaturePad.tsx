/** Makes a signature as a see-through picture: drawn here, or taken from a photo of paper. */
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { inkBox, liftInk } from '../../engines/pdf-place';
import { toPixels } from '../../workspace/boxes';
import { encodeCanvas, IMAGE_ACCEPT, readImage } from './imageCanvas';
import { loadRasterImage } from './ImagePreview';
import { BarSelect } from './OptionsBar';
import { ToolbarButton } from './parts';

export interface Signature {
  png: Uint8Array;
  /** The same as `png`, to be shown. */
  picture: HTMLCanvasElement;
  width: number;
  height: number;
}

export function SignaturePicture({ picture }: { picture: HTMLCanvasElement }) {
  const box = useRef<HTMLCanvasElement>(null);
  useEffect(() => void box.current?.getContext('2d')?.drawImage(picture, 0, 0), [picture]);
  return (
    <canvas
      ref={box}
      width={picture.width}
      height={picture.height}
      aria-hidden="true"
      className="pointer-events-none block size-full"
    />
  );
}
const WIDTH = 1200;
const HEIGHT = 420;
export const PENS = { '#0f172a': 'Black', '#1d3fb8': 'Blue', '#b91c1c': 'Red' } as const;
const THICKNESS = { Thin: 0.6, Normal: 1, Thick: 1.7 } as const;
const MAX_PHOTO_BYTES = 30_000_000;

interface Point {
  x: number;
  y: number;
  /** Width of the line, thinner where the hand was fast. */
  width: number;
}

/** Cuts away the empty part around the ink. Null when there is no ink. */
async function finish(canvas: HTMLCanvasElement): Promise<Signature | null> {
  const { width, height } = canvas;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const found = inkBox(context.getImageData(0, 0, width, height).data, width, height);
  if (!found) return null;
  const box = toPixels(found, width, height);
  const cut = document.createElement('canvas');
  cut.width = box.width + 8;
  cut.height = box.height + 8;
  cut.getContext('2d')?.drawImage(canvas, 4 - box.x, 4 - box.y);
  const blob = await encodeCanvas(cut, 'png', 1);
  const { width: w, height: h } = cut;
  return { png: new Uint8Array(await blob.arrayBuffer()), picture: cut, width: w, height: h };
}

async function fromPhoto(file: File): Promise<Signature | null> {
  const { file: blob } = await readImage(file, MAX_PHOTO_BYTES);
  const image = await loadRasterImage(blob);
  const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  liftInk(pixels.data);
  context.putImageData(pixels, 0, 0);
  return finish(canvas);
}

export function SignaturePad(props: {
  onDone: (signature: Signature) => void;
  onCancel: () => void;
  onProblem: (error: unknown) => void;
  /** For the Signature Maker: every line counts at once, so there is no button to use it. */
  live?: { actions: ReactNode; onChange: (signature: Signature | null) => void };
}) {
  const [strokes, setStrokes] = useState<readonly (readonly Point[])[]>([]);
  const [pen, setPen] = useState<keyof typeof PENS>('#0f172a');
  const [problem, setProblem] = useState('');
  const [thickness, setThickness] = useState<keyof typeof THICKNESS>('Normal');
  const pad = useRef<HTMLCanvasElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const line = useRef<{ pointer: number; points: Point[]; time: number } | null>(null);

  // On a phone the field opens below the buttons, partly outside the screen.
  // Braces: Chrome returns a promise here, which React would take for a clean-up function.
  useEffect(() => {
    group.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  function paint(all: readonly (readonly Point[])[]) {
    const context = pad.current?.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.strokeStyle = context.fillStyle = pen;
    context.lineCap = context.lineJoin = 'round';
    for (const points of all) {
      const [first] = points;
      if (!first) continue;
      if (points.length === 1) {
        context.beginPath();
        context.arc(first.x, first.y, first.width / 1.6, 0, Math.PI * 2);
        context.fill();
      }
      let from: { x: number; y: number } = first;
      points.forEach((point, i) => {
        const next = points[i + 1];
        const to = next ? { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 } : point;
        context.beginPath();
        context.lineWidth = point.width;
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(point.x, point.y, to.x, to.y);
        context.stroke();
        from = to;
      });
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `paint` only reads the pen
  useEffect(() => paint(strokes), [strokes, pen]);

  function add(e: React.PointerEvent, now: { points: Point[]; time: number }) {
    const frame = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - frame.left) / frame.width) * WIDTH;
    const y = ((e.clientY - frame.top) / frame.height) * HEIGHT;
    const last = now.points.at(-1);
    const way = last ? Math.hypot(x - last.x, y - last.y) : 0;
    if (last && way < 2) return;
    const speed = way / Math.max(1, e.timeStamp - now.time);
    const scale = THICKNESS[thickness];
    const wanted = Math.max(4, 10 - speed * 1.4) * scale;
    now.points.push({ x, y, width: last ? last.width * 0.7 + wanted * 0.3 : 8 * scale });
    now.time = e.timeStamp;
    paint([...strokes, now.points]);
  }
  const end = (e: React.PointerEvent) => {
    const now = line.current;
    if (now?.pointer !== e.pointerId) return;
    line.current = null;
    setStrokes([...strokes, now.points]);
  };
  const use = (make: Promise<Signature | null>) =>
    make.then(
      (signature) => {
        if (signature) props.onDone(signature);
        else setProblem('There is no signature in this picture. Try one with more contrast.');
      },
      (error: unknown) => props.onProblem(error),
    );
  // A new line, a line taken back or another ink makes the picture again.
  const report = useEffectEvent(() => {
    const canvas = pad.current;
    if (!props.live || !canvas) return;
    const { onChange } = props.live;
    void finish(canvas).then(onChange, props.onProblem);
  });
  useEffect(() => report(), [strokes, pen]);

  const ink = (
    <BarSelect label="Ink" value={pen} onChange={(value) => setPen(value as keyof typeof PENS)}>
      {Object.entries(PENS).map(([color, label]) => (
        <option key={color} value={color}>
          {label}
        </option>
      ))}
    </BarSelect>
  );
  const undo = (
    <ToolbarButton
      icon="undo"
      disabled={strokes.length === 0}
      reason="the field is empty"
      onClick={() => setStrokes(strokes.slice(0, -1))}
    >
      Undo line
    </ToolbarButton>
  );
  const photo = (
    <ToolbarButton icon="upload" onClick={() => field.current?.click()}>
      Use a photo
    </ToolbarButton>
  );
  return (
    <div
      ref={group}
      role="group"
      aria-label="New signature"
      className={`flex w-full flex-col gap-sm ${props.live ? 'max-w-[52rem]' : 'max-w-[42rem]'}`}
      data-signature-pad
    >
      {props.live && (
        <div className="flex flex-wrap items-center gap-sm">
          {props.live.actions}
          {photo}
          {undo}
          <ToolbarButton variant="danger" icon="delete" onClick={props.onCancel}>
            Clear
          </ToolbarButton>
          <span className="flex-1" />
          {ink}
          <BarSelect
            label="Thickness"
            value={thickness}
            onChange={(value) => setThickness(value as keyof typeof THICKNESS)}
          >
            {Object.keys(THICKNESS).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </BarSelect>
        </div>
      )}
      <p className="text-body-sm text-on-surface">
        Sign here with your finger, a pen or the mouse. A photo of your signature on white paper
        works too.
      </p>
      {/* Drawing needs a hand. The photo is the way without one. */}
      <canvas
        ref={pad}
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-label="Field for the signature"
        className="w-full cursor-crosshair touch-none rounded-base border border-border-strong bg-white"
        onPointerDown={(e) => {
          if (e.button !== 0 || line.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setProblem('');
          line.current = { pointer: e.pointerId, points: [], time: e.timeStamp };
          add(e, line.current);
        }}
        onPointerMove={(e) => {
          if (line.current?.pointer === e.pointerId) add(e, line.current);
        }}
        onPointerUp={end}
        onPointerCancel={end}
      />
      {problem && (
        <p role="alert" className="text-body-sm text-error-fg">
          {problem}
        </p>
      )}
      {!props.live && (
        <div className="flex flex-wrap items-center gap-sm">
          <ToolbarButton
            variant="secondary"
            icon="check_circle"
            disabled={strokes.length === 0}
            reason="the field is empty"
            onClick={() => pad.current && void use(finish(pad.current))}
          >
            Use signature
          </ToolbarButton>
          {undo}
          {photo}
          {ink}
          <ToolbarButton icon="close" onClick={props.onCancel}>
            Cancel
          </ToolbarButton>
        </div>
      )}
      <input
        ref={field}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label="Photo of a signature"
        onChange={(e) => {
          const [file] = e.target.files ?? [];
          if (file) void use(fromPhoto(file));
          e.target.value = '';
        }}
      />
    </div>
  );
}
