import { useEffect, useState } from 'react';
import { GifProblem, shrinkGif, type ShrinkOptions } from '../../engines/gif-shrink';
import type { ShrinkRequest } from '../../engines/gif-shrink/worker';
import { describeChange } from '../../engines/image-output';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { ChooseButton, DropArea } from './ImageInput';
import { saveBlob } from './imageCanvas';
import { BlobPreview } from './ImagePreview';
import { BarSelect } from './OptionsBar';
import { Announcer, Message, WorkspaceFooter } from './parts';

const MAX_BYTES = 30_000_000;
type Made = ReturnType<typeof shrinkGif>;
const PROBLEMS: Record<string, string> = {
  GIFSHRINK_NOT_GIF: 'This is not a GIF that can be read.',
  GIFSHRINK_TOO_LARGE: 'This GIF has too many pixels over all its frames.',
  FAILED: 'The GIF could not be compressed.',
};

function shrink(bytes: Uint8Array, options: ShrinkOptions): Promise<Made> {
  if (typeof Worker === 'undefined') {
    try {
      return Promise.resolve(shrinkGif(bytes, options));
    } catch (error) {
      return Promise.reject(new Error(error instanceof GifProblem ? error.code : 'FAILED'));
    }
  }
  const worker = new Worker(new URL('../../engines/gif-shrink/worker.ts', import.meta.url), {
    type: 'module',
  });
  return new Promise<Made>((resolve, reject) => {
    worker.onerror = () => reject(new Error('FAILED'));
    worker.onmessage = (e: MessageEvent<{ made?: Made; error?: string }>) =>
      e.data.made ? resolve(e.data.made) : reject(new Error(e.data.error));
    worker.postMessage({ bytes, options } satisfies ShrinkRequest);
  }).finally(() => worker.terminate());
}

const LEVELS = {
  light: { colors: 256, tolerance: 4 },
  medium: { colors: 128, tolerance: 12 },
  strong: { colors: 48, tolerance: 24 },
} as const;

export function GifCompressor({ name }: { name: string; sample: string; slug: string }) {
  const [file, setFile] = useState<File>();
  const [settings, setSettings] = useState({ level: 'medium', scale: '1', every: '1' });
  const [result, setResult] = useState<{ made?: Made; blob?: Blob; error?: string }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!file) return;
    let current = true;
    void (async () => {
      setBusy(true);
      setResult({});
      try {
        if (file.size > MAX_BYTES) throw new Error('GIFSHRINK_TOO_LARGE');
        const made = await shrink(new Uint8Array(await file.arrayBuffer()), {
          ...LEVELS[settings.level as keyof typeof LEVELS],
          scale: Number(settings.scale),
          every: Number(settings.every),
        });
        if (current) setResult({ made, blob: new Blob([made.bytes], { type: 'image/gif' }) });
      } catch (error) {
        const code = error instanceof Error ? error.message : 'FAILED';
        if (current) setResult({ error: PROBLEMS[code] ?? PROBLEMS['FAILED'] ?? '' });
      } finally {
        if (current) setBusy(false);
      }
    })();
    return () => {
      current = false;
    };
  }, [file, settings]);

  const { made, blob, error } = result;
  const change = file && blob ? describeChange(file.size, blob.size) : '';
  const select = (key: keyof typeof settings, label: string, choices: [string, string][]) => (
    <BarSelect
      label={label}
      value={settings[key]}
      onChange={(value) => setSettings({ ...settings, [key]: value })}
    >
      {choices.map(([value, title]) => (
        <option key={value} value={value}>
          {title}
        </option>
      ))}
    </BarSelect>
  );

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={busy ? 'running' : made ? 'success' : error ? 'invalid' : 'empty'}
    >
      <DropArea compact onFiles={(files) => setFile(files[0])}>
        <div className="flex flex-col gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <div className="flex flex-wrap items-center gap-md">
            <ChooseButton
              label="Choose GIF"
              multiple={false}
              accept="image/gif,.gif"
              onFiles={(files) => setFile(files[0])}
            />
            {select('level', 'Compression', [
              ['light', 'Light'],
              ['medium', 'Medium'],
              ['strong', 'Strong'],
            ])}
            {select('scale', 'Size', [
              ['1', 'Keep'],
              ['0.75', '75%'],
              ['0.5', '50%'],
              ['0.25', '25%'],
            ])}
            {select('every', 'Frames', [
              ['1', 'Keep all'],
              ['2', 'Every 2nd'],
              ['3', 'Every 3rd'],
            ])}
          </div>
          <p className="text-body-sm text-on-surface-secondary">Or drop or paste a GIF here.</p>
        </div>
      </DropArea>
      {busy && <p className="text-body-sm text-on-surface">Compressing…</p>}
      {error && <Message tone="error" role="alert" title={error} />}
      {made && blob && (
        <div className="flex flex-col items-start gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <p className="text-body-md text-on-surface" data-change>
            {change}
          </p>
          <p className="text-body-sm text-on-surface-secondary">
            {made.width} × {made.height} px, {made.frames} of {made.from} frames
          </p>
          <BlobPreview file={blob} alt="The compressed GIF" />
          <button
            type="button"
            className={buttonClass('primary', 'md')}
            onClick={() =>
              saveBlob(blob, `${file?.name.replace(/\.gif$/i, '') || 'animation'}-small.gif`)
            }
          >
            <Icon name="download" size={18} />
            Download GIF
          </button>
        </div>
      )}
      <Announcer message={change} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
