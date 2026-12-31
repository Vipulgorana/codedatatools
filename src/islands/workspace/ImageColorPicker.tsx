import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { buttonClass } from '../../components/ui/variants';
import { averageColor, colorRows, hexOf, mainColors, type Rgba } from '../../engines/image-colors';
import imageColorPicker from '../../registry/tools/image-color-picker';
import { copyToClipboard } from '../../workspace/deliver';
import { Icon } from './Icon';
import { ChooseButton, DropArea, DropHint, NoUpload } from './ImageInput';
import { drawImage, freeCanvas, ImageProblem, readImage, sampleImage } from './imageCanvas';
import { loadRasterImage } from './ImagePreview';
import { Select } from './OptionsBar';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';

const MAIN_COLORS = 6;
const MAX_PICKED = 24;
/** Pixels in each direction that the magnifier shows. */
const LENS = 11;
/** Averages of more than one pixel even out the noise that JPEG adds. */
const AREAS = [1, 3, 5, 11];

interface Picture {
  name: string;
  sheet: HTMLCanvasElement;
  main: Rgba[];
}
interface Point {
  x: number;
  y: number;
}

const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));

function readArea(picture: Picture, { x, y }: Point, area: number): Rgba {
  const context = picture.sheet.getContext('2d');
  if (!context) return [0, 0, 0, 0];
  const { width, height } = picture.sheet;
  const reach = (area - 1) / 2;
  const [left, top] = [clamp(x - reach, width - 1), clamp(y - reach, height - 1)];
  const [right, bottom] = [clamp(x + reach, width - 1), clamp(y + reach, height - 1)];
  return averageColor(context.getImageData(left, top, right - left + 1, bottom - top + 1).data);
}

async function open(file: File): Promise<Picture> {
  const read = await readImage(file, imageColorPicker.limits.hardBytes);
  const image = await loadRasterImage(read.file);
  const sheet = drawImage(image, { width: image.naturalWidth, height: image.naturalHeight });
  const scale = Math.min(1, 160 / Math.max(sheet.width, sheet.height));
  const small = drawImage(sheet, {
    width: Math.max(1, Math.round(sheet.width * scale)),
    height: Math.max(1, Math.round(sheet.height * scale)),
  });
  const pixels = small.getContext('2d')?.getImageData(0, 0, small.width, small.height).data;
  const main = pixels ? mainColors(pixels, small.width, MAIN_COLORS).map((m) => m.color) : [];
  freeCanvas(small);
  return { name: file.name || 'pasted image', sheet, main };
}

/** A square of one color. The canvas needs no inline style, which the CSP forbids in markup. */
function Swatch({ color, className }: { color: Rgba; className: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const value = hexOf(color);
  useLayoutEffect(() => {
    if (ref.current) ref.current.style.backgroundColor = value; // CSSOM: allowed by CSP
  }, [value]);
  return (
    <span
      className={`inline-flex overflow-hidden border border-border-input bg-image-checker ${className}`}
    >
      <span ref={ref} className="size-full" />
    </span>
  );
}

export function ImageColorPicker({ name }: { name: string }) {
  const [picture, setPicture] = useState<Picture | null>(null);
  const [problem, setProblem] = useState('');
  const [point, setPoint] = useState<Point>({ x: 0, y: 0 });
  const [area, setArea] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const [said, setSaid] = useState('');
  const choose = useRef<HTMLButtonElement>(null);

  // Frees the memory of the last picture; Safari would keep it.
  useEffect(() => () => (picture ? freeCanvas(picture.sheet) : undefined), [picture]);

  async function add([file]: File[]) {
    if (!file) return;
    setProblem('');
    setSaid('');
    try {
      const next = await open(file);
      setPicture(next);
      setPoint({ x: next.sheet.width >> 1, y: next.sheet.height >> 1 });
      setSaid(`${next.name} is open.`);
    } catch (error) {
      setProblem(
        error instanceof ImageProblem
          ? error.message
          : 'Your browser could not read this image. The file may be damaged.',
      );
    }
  }
  const copy = async (text: string, note: string) => {
    try {
      await copyToClipboard(text);
      setSaid(`Copied ${note}`);
    } catch {
      setSaid('Copying was blocked by the browser.');
    }
  };
  const pick = (color: Rgba) => {
    const hex = hexOf(color);
    setPicked((list) => [hex, ...list.filter((h) => h !== hex)].slice(0, MAX_PICKED));
    setSaid(`Picked ${hex}`);
  };
  const color = picture ? readArea(picture, point, area) : null;

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={problem ? 'invalid' : picture ? 'success' : 'empty'}
    >
      <div className="cdt-card" data-empty={!picture || undefined}>
        <div
          role="group"
          aria-label="Image actions"
          className="flex flex-wrap items-center gap-sm bg-surface-secondary p-sm"
        >
          <ChooseButton
            label={picture ? 'Choose another image' : 'Choose image'}
            isAgain={picture !== null}
            multiple={false}
            onFiles={(files) => void add(files)}
            buttonRef={choose}
          />
          <ToolbarButton
            variant="neutral"
            icon="image"
            onClick={() => void sampleImage().then((file) => add([file]))}
          >
            {picture ? 'Sample' : 'Try a sample'}
          </ToolbarButton>
          <ToolbarButton
            variant="danger"
            iconOnPhone
            icon="delete"
            disabled={!picture && !problem}
            reason="no image is open"
            onClick={() => {
              setPicture(null);
              setProblem('');
              setPicked([]);
              setSaid('');
              choose.current?.focus();
            }}
          >
            Clear
          </ToolbarButton>
        </div>
        {problem && <Message tone="error" role="alert" title={problem} />}
        <Announcer message={said} />
        <div className="flex flex-col lg:flex-row">
          <DropArea onFiles={(files) => void add(files)}>
            {picture ? (
              <Stage
                picture={picture}
                point={point}
                setPoint={setPoint}
                onPick={(at) => pick(readArea(picture, at, area))}
              />
            ) : (
              <DropHint several={false} />
            )}
          </DropArea>
          {picture && color && (
            <div className="flex flex-col gap-md border-t border-border p-md lg:w-80 lg:border-t-0 lg:border-l">
              <div className="flex gap-md">
                <Lens picture={picture} point={point} />
                <div className="flex min-w-0 flex-1 flex-col gap-xs">
                  <Swatch color={color} className="h-12 w-full rounded-base" />
                  <div className="flex flex-wrap items-center gap-xs text-label-md">
                    <label htmlFor="picker-area">Area</label>
                    <Select
                      id="picker-area"
                      value={area}
                      onChange={(e) => setArea(Number(e.target.value))}
                    >
                      {AREAS.map((n) => (
                        <option key={n} value={n}>
                          {n === 1 ? '1 pixel' : `${n} × ${n} average`}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className={buttonClass('primary', 'md')}
                onClick={() => pick(color)}
              >
                <Icon name="colorize" size={18} />
                Pick this color
              </button>
              <dl className="flex flex-col divide-y divide-border" data-color-rows>
                {colorRows(color).map((row) => (
                  <div key={row.id} className="flex items-center gap-sm py-xs">
                    <dt className="w-14 shrink-0 text-label-md text-on-surface-secondary">
                      {row.label}
                    </dt>
                    <dd className="flex min-w-0 flex-1 items-center justify-between gap-xs">
                      <span className="font-mono text-mono-sm wrap-anywhere">{row.value}</span>
                      <button
                        type="button"
                        className={buttonClass('ghost', 'sm')}
                        aria-label={`Copy ${row.label}`}
                        onClick={() => void copy(row.value, row.value)}
                      >
                        <Icon name="content_copy" size={16} />
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
              <Colors title="Main colors" list={picture.main.map(hexOf)} copy={copy} />
              {picked.length > 0 && (
                <>
                  <Colors title="Picked colors" list={picked} copy={copy} />
                  <div className="flex flex-wrap gap-xs">
                    <ToolbarButton
                      variant="secondary"
                      icon="content_copy"
                      onClick={() => void copy(picked.join('\n'), `${picked.length} colors`)}
                    >
                      Copy picked colors
                    </ToolbarButton>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
        {!picture && <NoUpload />}
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

const toRgba = (hex: string): Rgba =>
  [1, 3, 5, 7].map((at) => Number.parseInt(hex.slice(at, at + 2) || 'ff', 16)) as Rgba;

function Colors(props: {
  title: string;
  list: readonly string[];
  copy: (text: string, note: string) => Promise<void>;
}) {
  return (
    <div className="flex flex-col gap-xs">
      <p className="text-label-md text-on-surface">{props.title}</p>
      <ul className="flex flex-wrap gap-xs" aria-label={props.title}>
        {props.list.map((hex) => (
          <li key={hex}>
            <button
              type="button"
              className={buttonClass('secondary', 'sm')}
              aria-label={`Copy ${hex}`}
              onClick={() => void props.copy(hex, hex)}
            >
              <Swatch color={toRgba(hex)} className="size-5 rounded-sm" />
              <span className="font-mono text-mono-sm">{hex}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The picture with a movable mark. Mouse and finger choose a place; arrow keys move by pixels. */
function Stage(props: {
  picture: Picture;
  point: Point;
  setPoint: (point: Point) => void;
  onPick: (point: Point) => void;
}) {
  const { picture, point, setPoint, onPick } = props;
  const { width, height } = picture.sheet;
  const canvas = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!canvas.current) return;
    canvas.current.width = width;
    canvas.current.height = height;
    canvas.current.getContext('2d')?.drawImage(picture.sheet, 0, 0);
  }, [picture, width, height]);
  useLayoutEffect(() => {
    if (!mark.current) return;
    mark.current.style.left = `${((point.x + 0.5) / width) * 100}%`;
    mark.current.style.top = `${((point.y + 0.5) / height) * 100}%`;
  }, [point, width, height]);

  const at = (e: { clientX: number; clientY: number }): Point => {
    const box = canvas.current?.getBoundingClientRect();
    if (!box) return point;
    return {
      x: clamp(Math.floor(((e.clientX - box.left) / box.width) * width), width - 1),
      y: clamp(Math.floor(((e.clientY - box.top) / box.height) * height), height - 1),
    };
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 20 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[e.key];
    if (move)
      setPoint({ x: clamp(point.x + move[0], width - 1), y: clamp(point.y + move[1], height - 1) });
    else if (e.key === 'Enter' || e.key === ' ') onPick(point);
    else return;
    e.preventDefault();
  };
  return (
    <div className="flex flex-1 flex-col gap-sm p-md">
      <div className="flex flex-1 items-center justify-center">
        {/* A picture with a movable point has no native element; the keys are described below it. */}
        {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
        <div
          role="application"
          aria-label={`${picture.name}, choose a color`}
          aria-describedby="picker-keys"
          // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerMove={(e: PointerEvent) => {
            if (e.pointerType === 'mouse') setPoint(at(e));
          }}
          onClick={(e) => {
            setPoint(at(e));
            onPick(at(e));
          }}
          className="relative cursor-crosshair bg-image-checker"
          data-picker-stage
        >
          <canvas ref={canvas} className="block max-h-[60dvh] max-w-full" />
          <span
            ref={mark}
            aria-hidden="true"
            className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white outline-2 outline-black"
          />
        </div>
      </div>
      <p id="picker-keys" className="text-body-sm text-on-surface-secondary">
        Click or tap to pick. On a keyboard, the arrow keys move the mark by one pixel, or by 20
        with Shift, and Enter picks.
      </p>
    </div>
  );
}

function Lens({ picture, point }: { picture: Picture; point: Point }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const size = 8;
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, LENS * size, LENS * size);
    const reach = (LENS - 1) / 2;
    context.drawImage(
      picture.sheet,
      point.x - reach,
      point.y - reach,
      LENS,
      LENS,
      0,
      0,
      LENS * size,
      LENS * size,
    );
    context.strokeStyle = '#000000';
    context.strokeRect(reach * size - 0.5, reach * size - 0.5, size + 1, size + 1);
    context.strokeStyle = '#ffffff';
    context.strokeRect(reach * size - 1.5, reach * size - 1.5, size + 3, size + 3);
  }, [picture, point]);
  return (
    <canvas
      ref={canvas}
      width={LENS * 8}
      height={LENS * 8}
      role="img"
      aria-label="Magnified area around the mark"
      className="size-22 shrink-0 rounded-base border border-border-input bg-image-checker"
    />
  );
}
