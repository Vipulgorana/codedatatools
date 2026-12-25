import { useEffect, useRef, useState } from 'react';
import { encodeGif, type Frame } from '../../engines/gif-encode';
import type { GifRequest } from '../../engines/gif-encode/worker';
import { planFrames } from '../../engines/video-gif';
import { formatFileSize } from '../../engines/image-output';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { ChooseButton, DropArea } from './ImageInput';
import { makeCanvas, saveBlob } from './imageCanvas';
import { OpenFilesIn } from './OpenFilesIn';
import { BlobPreview } from './ImagePreview';
import { Announcer, Message, WorkspaceFooter } from './parts';

const MAX_BYTES = 500_000_000;
const FIELD =
  'min-h-control-md w-28 rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface';

function encode(request: GifRequest): Promise<Uint8Array<ArrayBuffer>> {
  if (typeof Worker === 'undefined')
    return Promise.resolve(encodeGif(request.frames, request.options));
  const worker = new Worker(new URL('../../engines/gif-encode/worker.ts', import.meta.url), {
    type: 'module',
  });
  return new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
    worker.onerror = () => reject(new Error('worker'));
    worker.onmessage = (e: MessageEvent<{ bytes?: Uint8Array<ArrayBuffer> }>) =>
      e.data.bytes ? resolve(e.data.bytes) : reject(new Error('encode'));
    worker.postMessage(
      request,
      request.frames.map((f) => f.data.buffer as ArrayBuffer),
    );
  }).finally(() => worker.terminate());
}

/** Moves the video and waits until the picture of that moment is there. */
function seek(video: HTMLVideoElement, time: number) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('seek')), 8000);
    video.addEventListener(
      'seeked',
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
    video.currentTime = time;
  });
}

export function VideoToGif({ name }: { name: string; sample: string; slug: string }) {
  const [source, setSource] = useState<{ url: string; name: string }>();
  const [duration, setDuration] = useState(0);
  const [fields, setFields] = useState({ start: '0', end: '3', fps: '10', width: '480' });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [made, setMade] = useState<{ file: Blob; name: string }>();
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => () => void (source && URL.revokeObjectURL(source.url)), [source]);

  function open(files: File[]) {
    const file = files[0];
    if (!file) return;
    setMade(undefined);
    setDuration(0);
    if (file.size > MAX_BYTES) return setError('The video is larger than 500 MB.');
    setError('');
    setSource({ url: URL.createObjectURL(file), name: file.name });
  }

  async function make() {
    const player = video.current;
    if (!player || !source) return;
    const plan = planFrames({
      start: Number(fields.start),
      end: Number(fields.end),
      fps: Number(fields.fps),
      width: Number(fields.width),
      videoWidth: player.videoWidth,
      videoHeight: player.videoHeight,
      duration,
    });
    if (plan === 'range') return setError('The end must come after the start, inside the video.');
    if (plan === 'large')
      return setError('Choose a shorter part, a smaller width or fewer frames.');
    setError('');
    setMade(undefined);
    try {
      player.pause();
      const { context } = makeCanvas(plan.width, plan.height);
      const frames: Frame[] = [];
      for (const [i, time] of plan.times.entries()) {
        setBusy(`Taking frame ${i + 1} of ${plan.times.length}…`);
        await seek(player, time);
        context.drawImage(player, 0, 0, plan.width, plan.height);
        frames.push({ data: context.getImageData(0, 0, plan.width, plan.height).data });
      }
      setBusy('Writing the GIF…');
      const bytes = await encode({
        frames,
        options: { width: plan.width, height: plan.height, delay: plan.delay, repeat: 0 },
      });
      const file = new Blob([bytes], { type: 'image/gif' });
      setMade({
        file,
        name: `${source.name.replace(/\.\w+$/, '') || 'video'}.gif`,
      });
    } catch {
      setError('The GIF could not be made. Try a shorter part or a smaller width.');
    } finally {
      setBusy('');
    }
  }

  const number = (key: keyof typeof fields, label: string) => (
    <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
      {label}
      <input
        type="number"
        min={0}
        step="any"
        value={fields[key]}
        className={FIELD}
        onChange={(e) => setFields({ ...fields, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={busy ? 'running' : made ? 'success' : error ? 'invalid' : 'empty'}
    >
      <DropArea compact onFiles={open}>
        <div className="flex flex-col items-start gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <ChooseButton
            label="Choose video"
            multiple={false}
            accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v"
            onFiles={open}
          />
          <p className="text-body-sm text-on-surface-secondary">
            Or drop a video here. MP4, WebM and MOV work where your browser can play them.
          </p>
        </div>
      </DropArea>
      {source && (
        <>
          <video
            ref={video}
            key={source.url}
            src={source.url}
            controls
            muted
            playsInline
            preload="auto"
            aria-label={`Video: ${source.name}`}
            className="max-h-80 w-full rounded-md border border-border bg-surface-secondary"
            onLoadedMetadata={(e) => {
              const length = e.currentTarget.duration;
              setDuration(length);
              setFields((f) => ({ ...f, start: '0', end: String(Math.min(3, length).toFixed(1)) }));
            }}
            onError={() => {
              setSource(undefined);
              setError('Your browser cannot play this video. Try an MP4 or WebM file.');
            }}
          />
          <div className="flex flex-wrap items-end gap-md">
            {number('start', 'Start (seconds)')}
            {number('end', 'End (seconds)')}
            {number('fps', 'Frames per second')}
            {number('width', 'Width (px)')}
            <button
              type="button"
              className={buttonClass('primary', 'md')}
              disabled={!duration || !!busy}
              onClick={() => void make()}
            >
              <Icon name="gif_box" size={18} />
              Make GIF
            </button>
          </div>
        </>
      )}
      {busy && <p className="text-body-sm text-on-surface">{busy}</p>}
      {error && <Message tone="error" role="alert" title={error} />}
      {made && (
        <div className="flex flex-col items-start gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <BlobPreview file={made.file} alt="The GIF made from your video" />
          <p className="text-body-sm text-on-surface">{formatFileSize(made.file.size)}</p>
          <button
            type="button"
            className={buttonClass('primary', 'md')}
            onClick={() => saveBlob(made.file, made.name)}
          >
            <Icon name="download" size={18} />
            Download GIF
          </button>
          <OpenFilesIn toolName={name} files={[{ blob: made.file, name: made.name }]} />
        </div>
      )}
      <Announcer message={made ? `GIF ready, ${formatFileSize(made.file.size)}` : ''} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
