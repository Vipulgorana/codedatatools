import { useEffect, useState } from 'react';
import { GifProblem, shrinkGif, type ShrinkOptions } from '../../engines/gif-shrink';
import type { ShrinkRequest } from '../../engines/gif-shrink/worker';
import { describeChange } from '../../engines/image-output';
import { saveBlob } from '../../workspace/deliver';
import { openSample } from './sampleFiles';
import { FileStudio } from './FileStudio';
import { BlobPreview } from './ImagePreview';
import type { OptionField } from './OptionsBar';
import { Announcer, Message, ToolbarButton } from './parts';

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

const START = { level: 'medium', scale: '1', every: '1' };
const select = (
  id: keyof typeof START,
  label: string,
  choices: readonly [string, string][],
): OptionField => ({
  type: 'select',
  id,
  label,
  default: START[id],
  choices: choices.map(([value, title]) => ({ value, label: title })),
});
const OPTIONS: readonly OptionField[] = [
  select('level', 'Compression', [
    ['light', 'Light'],
    ['medium', 'Medium'],
    ['strong', 'Strong'],
  ]),
  select('scale', 'Size', [
    ['1', 'Keep'],
    ['0.75', '75%'],
    ['0.5', '50%'],
    ['0.25', '25%'],
  ]),
  select('every', 'Frames', [
    ['1', 'Keep all'],
    ['2', 'Every 2nd'],
    ['3', 'Every 3rd'],
  ]),
];

export function GifCompressor({ name }: { name: string; sample: string; slug: string }) {
  const [file, setFile] = useState<File>();
  const [settings, setSettings] = useState(START);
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
  return (
    <FileStudio
      onSample={() =>
        void openSample(
          'gif',
          (files) => setFile(files[0]),
          (error) => setResult({ error }),
        )
      }
      name={name}
      status={busy ? 'running' : made ? 'success' : error ? 'invalid' : 'empty'}
      isEmpty={!file}
      actionsLabel="GIF actions"
      hint={{ icon: 'gif_box', title: 'Drop a GIF here', text: 'You can also paste one.' }}
      choose={{
        label: 'Choose GIF',
        again: 'Choose another GIF',
        accept: 'image/gif,.gif',
        onFiles: (files) => setFile(files[0]),
      }}
      onClear={() => {
        setFile(undefined);
        setResult({});
        setBusy(false);
      }}
      progress={busy ? 'Compressing…' : ''}
      headline={
        made ? (
          <span data-change className="first-letter:uppercase">
            {change}
          </span>
        ) : (
          'Nothing to download'
        )
      }
      detail={
        made
          ? `${made.width} × ${made.height} px, ${made.frames} of ${made.from} frames`
          : file?.name
      }
      main={
        <ToolbarButton
          variant="secondary"
          icon="download"
          disabled={!blob}
          reason={busy ? 'the GIF is being made' : 'no result yet'}
          onClick={() =>
            blob && saveBlob(blob, `${file?.name.replace(/\.gif$/i, '') || 'animation'}-small.gif`)
          }
        >
          Download GIF
        </ToolbarButton>
      }
      messages={
        <>
          {error && <Message tone="error" role="alert" title={error} />}
          <Announcer message={change} />
        </>
      }
      settings={{
        options: OPTIONS,
        values: settings,
        onChange: (key, value) => setSettings({ ...settings, [key]: String(value) }),
        onReset: () => setSettings(START),
      }}
    >
      {blob && (
        <div className="flex flex-1 items-center justify-center p-md">
          <BlobPreview file={blob} alt="The compressed GIF" />
        </div>
      )}
    </FileStudio>
  );
}
