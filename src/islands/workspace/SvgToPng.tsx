import { useEffect, useId, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { canvasBlob } from '../../lib/canvas-blob';
import { buttonClass } from '../../components/ui/variants';
import {
  engine,
  MAX_PNG_SIDE,
  pngSize,
  pngSizeProblem,
  type PngTarget,
  type SvgInfo,
} from '../../engines/svg-to-png';
import svgToPng from '../../registry/tools/svg-to-png';
import { formatBytes } from '../../workspace/format';
import { loadSvgImage } from './ImagePreview';
import { ToolbarButton } from './parts';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';
import { Select } from './OptionsBar';

const SCALES = [1, 2, 3, 4];
const BACKGROUNDS = { transparent: 'Transparent', white: 'White', color: 'Other color' } as const;

/** Kept outside the result, so that several files can be made with the same settings. */
interface Settings {
  target: PngTarget;
  background: keyof typeof BACKGROUNDS;
  color: string;
}

type Made = { key: string; blob: Blob } | { key: string; problem: string };

const field = 'min-h-control rounded-base border border-border-input bg-surface px-sm text-body-sm';

async function drawPng(
  canvas: HTMLCanvasElement,
  markup: string,
  width: number,
  height: number,
  fill: string | null,
): Promise<Blob> {
  const image = await loadSvgImage(markup);
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('no canvas');
  if (fill) {
    context.fillStyle = fill;
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(image, 0, 0, width, height);
  const blob = await canvasBlob(canvas);
  if (!blob) throw new Error('no PNG');
  return blob;
}

function PngResult(props: {
  info: SvgInfo;
  name: string;
  settings: Settings;
  setSettings: Dispatch<SetStateAction<Settings>>;
}) {
  const { info, name, settings, setSettings } = props;
  const { target, background, color } = settings;
  const id = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [made, setMade] = useState<Made | null>(null);
  const [note, setNote] = useState('');

  const { width, height } = pngSize(info, target);
  const problem = pngSizeProblem({ width, height });
  const fill = background === 'transparent' ? null : background === 'white' ? '#ffffff' : color;
  const markup = info.drawable ?? '';
  const key = `${width} ${height} ${fill ?? ''} ${markup}`;
  const current = made?.key === key ? made : null;
  const blob = current && 'blob' in current ? current.blob : null;

  useEffect(() => {
    if (problem) return;
    let active = true;
    // Waits for a pause in typing, because a large image takes a moment.
    const timer = window.setTimeout(() => {
      const sheet = document.createElement('canvas');
      drawPng(sheet, markup, width, height, fill)
        .then((result) => {
          const shown = canvas.current;
          if (!active || !shown) return;
          shown.width = width;
          shown.height = height;
          shown.getContext('2d')?.drawImage(sheet, 0, 0);
          setMade({ key, blob: result });
        })
        .catch((error: unknown) => {
          if (!active) return;
          setMade({
            key,
            problem:
              error instanceof DOMException && error.name === 'SecurityError'
                ? 'This browser does not allow an image to be made from an SVG with HTML in it (<foreignObject>). Try Chrome, Edge or Firefox.'
                : 'Your browser could not draw this SVG at this size. Try a smaller size.',
          });
        })
        .finally(() => {
          // Safari keeps the memory of a canvas until its size is zero.
          sheet.width = sheet.height = 0;
        });
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [key, markup, width, height, fill, problem]);

  const change = (next: Partial<Settings>) => {
    setNote('');
    setSettings((s) => ({ ...s, ...next }));
  };
  const save = () => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}-${width}x${height}.png`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote(`Downloaded ${link.download}.`);
  };
  const copy = async () => {
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setNote('Copied the PNG to the clipboard.');
    } catch {
      setNote('Copying was blocked by the browser. Use Download PNG.');
    }
  };

  const failed = current && 'problem' in current ? current.problem : null;
  const unavailable = problem || failed ? 'no image at this size' : 'the image is being made';
  const side = (label: string, value: number, make: (n: number) => PngTarget) => (
    <label className="inline-flex items-center gap-xs text-label-md">
      <span>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_PNG_SIDE}
        className={`${field} w-24 font-mono`}
        value={Number.isNaN(value) ? '' : value}
        aria-invalid={problem ? true : undefined}
        aria-describedby={`${id}-size`}
        onChange={(e) => change({ target: make(e.target.valueAsNumber) })}
      />
    </label>
  );

  return (
    <div className="flex min-h-full flex-col gap-md lg:h-full">
      <div className="flex flex-wrap items-center gap-x-md gap-y-sm">
        {side('Width', width, (n) => ({ width: n }))}
        {side('Height', height, (n) => ({ height: n }))}
        <div role="group" aria-label="Scale" className="flex gap-xs">
          {SCALES.map((scale) => (
            <button
              key={scale}
              type="button"
              aria-pressed={'scale' in target && target.scale === scale}
              onClick={() => change({ target: { scale } })}
              className={`${buttonClass('secondary', 'sm')} min-w-control`}
            >
              {scale}×
            </button>
          ))}
        </div>
        <label className="inline-flex max-w-full flex-wrap items-center gap-xs text-label-md">
          <span>Background</span>
          <Select
            value={background}
            onChange={(e) => change({ background: e.target.value as Settings['background'] })}
          >
            {Object.entries(BACKGROUNDS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </label>
        {background === 'color' && (
          <label className="inline-flex items-center gap-xs text-label-md">
            <span>Color</span>
            <input
              type="color"
              className="h-control w-12 rounded-base border border-border-input bg-surface p-xs"
              value={color}
              onChange={(e) => change({ color: e.target.value })}
            />
          </label>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-sm">
        <ToolbarButton
          icon="download"
          variant="secondary"
          onClick={save}
          disabled={!blob}
          reason={unavailable}
        >
          Download PNG
        </ToolbarButton>
        <ToolbarButton
          icon="content_copy"
          onClick={() => void copy()}
          disabled={!blob}
          reason={unavailable}
        >
          Copy PNG
        </ToolbarButton>
        <span id={`${id}-size`} className="font-mono text-mono-sm" data-png-info>
          {problem ??
            failed ??
            (blob
              ? `${width.toLocaleString('en-US')} × ${height.toLocaleString('en-US')} px, ${formatBytes(blob.size)}`
              : 'Drawing…')}
        </span>
        <span role="status" className="text-body-sm text-on-surface-secondary">
          {note}
        </span>
      </div>
      <div className="flex min-h-48 flex-1 items-center justify-center rounded-sm border border-border-input bg-image-checker p-sm">
        <canvas
          ref={canvas}
          role="img"
          aria-label="PNG preview"
          className={`max-h-full max-w-full object-contain ${blob ? '' : 'invisible'}`}
          data-png-preview
        />
      </div>
    </div>
  );
}

export function SvgToPng({ name, sample }: { name: string; sample: string }) {
  const [session, setSession] = useState(0);
  const [settings, setSettings] = useState<Settings>({
    target: { scale: 1 },
    background: 'transparent',
    color: '#0f766e',
  });
  const config: WorkspaceConfig = {
    toolName: name,
    limits: svgToPng.limits,
    inputLabel: 'SVG code',
    outputLabel: 'PNG image',
    language: 'xml',
    outputView: {
      label: 'PNG',
      textLabel: 'SVG',
      regionLabel: 'PNG image and settings',
      ownExport: true,
      render: (data, uploadedName) => (
        <PngResult
          info={data as SvgInfo}
          name={uploadedName?.replace(/\.[^.]+$/, '') || 'image'}
          settings={settings}
          setSettings={setSettings}
        />
      ),
    },
    sampleInput: sample,
    processLabel: 'Convert to PNG',
    processIcon: 'photo_size_select_large',
    validLabel: 'SVG read',
    invalidLabel: 'Not converted',
    downloadName: 'image.svg',
    downloadMime: 'image/svg+xml;charset=utf-8',
    accept: '.svg,.xml,.txt,image/svg+xml',
    inputPlaceholder: 'Paste SVG code, or drop an .svg file',
    outputPlaceholder: 'The PNG and its size settings will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/svg-to-png/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
