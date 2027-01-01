import { useEffect, useRef, useState } from 'react';
import { encodeGif, type Frame } from '../../engines/gif-encode';
import type { GifRequest } from '../../engines/gif-encode/worker';
import { planFrames } from '../../engines/video-gif';
import { formatFileSize } from '../../engines/image-output';
import { buttonClass } from '../../components/ui/variants';
import { saveBlob } from '../../workspace/deliver';
import { openSample } from './sampleFiles';
import { FileStudio } from './FileStudio';
import { Icon } from './Icon';
import { makeCanvas } from './imageCanvas';
import { OpenFilesIn } from './OpenFilesIn';
import { BlobPreview } from './ImagePreview';
import type { OptionField } from './OptionsBar';
import { Announcer, Message } from './parts';

const MAX_BYTES = 500_000_000;
/** An empty start or end follows the video once there is one. */
const START = { start: '', end: '', fps: '10', width: '480' };
const number = (id: keyof typeof START, label: string, placeholder?: string): OptionField => ({
  type: 'text',
  id,
  label,
  default: START[id],
  short: true,
  isDecimal: true,
  ...(placeholder ? { placeholder } : {}),
});
const OPTIONS: readonly OptionField[] = [
  number('start', 'Start (seconds)', '0'),
  number('end', 'End (seconds)', '3'),
  number('fps', 'Frames per second'),
  number('width', 'Width (px)'),
];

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
  const [fields, setFields] = useState(START);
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
    if (source) setFields((f) => ({ ...f, start: '', end: '' }));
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

  return (
    <FileStudio
      onSample={() => void openSample('video', open, setError)}
      name={name}
      status={busy ? 'running' : made ? 'success' : error ? 'invalid' : source ? 'ready' : 'empty'}
      isEmpty={!source}
      actionsLabel="Video actions"
      hint={{
        icon: 'play_arrow',
        title: 'Drop a video here',
        text: 'MP4, WebM and MOV work where your browser can play them.',
      }}
      choose={{
        label: 'Choose video',
        again: 'Choose another video',
        accept: 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v',
        onFiles: open,
      }}
      onClear={() => {
        setSource(undefined);
        setMade(undefined);
        setError('');
        setFields(START);
      }}
      isBusy={!!busy}
      progress={busy}
      isQuiet
      headline={made ? 'GIF ready' : source?.name}
      detail={
        made
          ? `${made.name}, ${formatFileSize(made.file.size)}`
          : duration > 0 && `${duration.toFixed(1)} seconds`
      }
      main={
        made ? (
          <button
            key="download"
            type="button"
            className={buttonClass('secondary', 'sm')}
            onClick={() => saveBlob(made.file, made.name)}
          >
            <Icon name="download" size={16} />
            Download GIF
          </button>
        ) : (
          <button
            key="make"
            type="button"
            className={buttonClass('secondary', 'sm')}
            aria-disabled={!duration || busy ? 'true' : undefined}
            onClick={() => {
              if (duration && !busy) void make();
            }}
          >
            <Icon name="gif_box" size={16} />
            Make GIF
          </button>
        )
      }
      openIn={
        made && <OpenFilesIn toolName={name} files={[{ blob: made.file, name: made.name }]} />
      }
      messages={
        <>
          {error && <Message tone="error" role="alert" title={error} />}
          <Announcer
            message={
              made ? `GIF ready, ${formatFileSize(made.file.size)}` : busy ? 'Making the GIF' : ''
            }
          />
        </>
      }
      settings={{
        options: OPTIONS,
        values: fields,
        onChange: (key, value) => {
          if (busy) return;
          setMade(undefined);
          setFields({ ...fields, [key]: String(value) });
        },
        onReset: () => setFields(START),
        isOnPage: true,
      }}
    >
      {source && (
        <div className="flex flex-1 flex-col gap-md p-md">
          {made && (
            <div className="flex justify-center">
              <BlobPreview file={made.file} alt="The GIF made from your video" />
            </div>
          )}
          <video
            ref={video}
            key={source.url}
            src={source.url}
            controls
            muted
            playsInline
            preload="auto"
            aria-label={`Video: ${source.name}`}
            className={`mx-auto w-full rounded-lg bg-black lg:w-auto lg:max-w-full ${made ? 'max-h-60 lg:max-h-40' : 'max-h-[min(56dvh,30rem)] lg:max-h-[clamp(11rem,calc(100dvh-19rem),38rem)]'}`}
            onLoadedMetadata={(e) => {
              const length = e.currentTarget.duration;
              setDuration(length);
              setFields((f) => ({
                ...f,
                start: f.start || '0',
                end: f.end || String(Math.min(3, length).toFixed(1)),
              }));
            }}
            onError={() => {
              setSource(undefined);
              setError('Your browser cannot play this video. Try an MP4 or WebM file.');
            }}
          />
        </div>
      )}
    </FileStudio>
  );
}
