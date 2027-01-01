/** Mute, trim, resize and compress: one workspace, four pages. */
import { useEffect, useRef, useState } from 'react';
import { showTime } from '../../engines/audio-cut';
import { formatFileSize } from '../../engines/image-output';
import { pickType, planVideo, type VideoMode, WIDTHS } from '../../engines/video-edit';
import { buttonClass } from '../../components/ui/variants';
import { saveBlob } from '../../workspace/deliver';
import { OpenFilesIn } from './OpenFilesIn';
import { openSample } from './sampleFiles';
import { FileStudio } from './FileStudio';
import { useProvidedFiles } from './hooks';
import { Icon } from './Icon';
import type { OptionField } from './OptionsBar';
import { Announcer, Message } from './parts';
import { recordVideo } from './recordVideo';

const MAX_BYTES = 500_000_000;
const ACTIONS: Record<VideoMode, { button: string; suffix: string }> = {
  mute: { button: 'Remove sound', suffix: 'muted' },
  trim: { button: 'Trim video', suffix: 'trimmed' },
  resize: { button: 'Resize video', suffix: 'resized' },
  compress: { button: 'Compress video', suffix: 'compressed' },
};

/** An empty start, end or size follows the video once there is one. */
const START = { start: '', end: '', width: '854', target: '' };
const time = (id: 'start' | 'end', label: string, placeholder: string): OptionField => ({
  type: 'text',
  id,
  label,
  default: '',
  placeholder,
  short: true,
});
const OPTIONS: Record<VideoMode, readonly OptionField[]> = {
  mute: [],
  trim: [time('start', 'Start', '0:00'), time('end', 'End', '0:10')],
  resize: [
    {
      type: 'select',
      id: 'width',
      label: 'Width',
      default: START.width,
      choices: WIDTHS.map((value) => ({ value, label: `${value} px` })),
    },
  ],
  compress: [
    {
      type: 'number',
      id: 'target',
      label: 'Make it smaller than',
      hint: 'Where will you send it? Pick one, or type your limit.',
      default: 0,
      min: 0,
      max: 500,
      step: 0.01,
      blank: 'e.g. 10',
      unit: 'MB',
      isMain: true,
    },
  ],
};

/** Half the size, in whole megabytes unless the video is small. */
const halfSize = (bytes: number) => {
  const half = bytes / 2e6;
  return String(half >= 2 ? Math.round(half) : Math.max(0.01, Math.round(half * 100) / 100));
};

/** Discord takes 20 MB without payment; a mail grows on the way, so Gmail's 25 MB holds about 18. */
const places = (bytes: number | undefined) => [
  { value: 20, title: 'Discord', note: 'up to 20 MB' },
  { value: 18, title: 'Email', note: 'up to 18 MB' },
  ...(bytes
    ? [{ value: Number(halfSize(bytes)), title: 'Half the size', note: `${halfSize(bytes)} MB` }]
    : []),
];

interface Source {
  file: File;
  url: string;
  name: string;
  size: number;
  width: number;
  height: number;
  duration: number;
}

function VideoEditor({ name, mode }: { name: string; mode: VideoMode }) {
  const [source, setSource] = useState<Source>();
  const [fields, setFields] = useState(START);
  const [made, setMade] = useState<{ file: Blob; name: string; url: string }>();
  const [error, setError] = useState('');
  const [share, setShare] = useState<number | null>(null);
  const run = useRef<AbortController | null>(null);
  useProvidedFiles(() => (source ? [source.file] : []));

  useEffect(() => () => void (source && URL.revokeObjectURL(source.url)), [source]);
  useEffect(() => () => void (made && URL.revokeObjectURL(made.url)), [made]);
  useEffect(() => () => run.current?.abort(), []);

  function open(files: File[]) {
    const file = files[0];
    if (!file) return;
    run.current?.abort();
    setSource(undefined);
    setMade(undefined);
    if (file.size > MAX_BYTES) return setError('The file is larger than 500 MB.');
    setError('');
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const fail = () => {
      URL.revokeObjectURL(url);
      setError('Your browser cannot read this video file.');
    };
    video.onerror = fail;
    const ready = () => {
      if (!Number.isFinite(video.duration) || !video.videoWidth) return fail();
      setSource({
        file,
        url,
        name: file.name,
        size: file.size,
        width: video.videoWidth,
        height: video.videoHeight,
        duration: video.duration,
      });
      // What was typed before the first video stays; the next video starts anew.
      setFields((f) => {
        const typed = source ? START : f;
        return {
          width: f.width,
          start: typed.start || '0:00',
          end: typed.end || showTime(video.duration),
          target: typed.target || halfSize(file.size),
        };
      });
    };
    video.onloadedmetadata = () => {
      // A recording without its length in the header shows it after a jump to the end.
      if (video.duration === Infinity) {
        video.ontimeupdate = () => {
          video.ontimeupdate = null;
          ready();
        };
        video.currentTime = 1e9;
      } else ready();
    };
    video.src = url;
  }

  const plan = source && planVideo(mode, source, fields);
  const problem = plan && 'code' in plan ? plan.message : '';
  const busy = share !== null;

  async function make() {
    if (!source || !plan || 'code' in plan) return;
    const type =
      typeof MediaRecorder === 'undefined'
        ? null
        : pickType((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return setError('This browser cannot record video. Try a current browser.');
    const stop = new AbortController();
    run.current = stop;
    setError('');
    setMade(undefined);
    setShare(0);
    try {
      const file = await recordVideo(source.url, plan, type.mime, stop.signal, (s) =>
        setShare(Math.max(0, Math.min(1, s))),
      );
      const base = source.name.replace(/\.\w+$/, '') || 'video';
      setMade({
        file,
        name: `${base}-${ACTIONS[mode].suffix}.${type.extension}`,
        url: URL.createObjectURL(file),
      });
    } catch {
      if (!stop.signal.aborted) setError('The video could not be made in this browser.');
    } finally {
      setShare(null);
    }
  }

  const saved = made && source ? Math.round((1 - made.file.size / source.size) * 100) : 0;
  return (
    <FileStudio
      onSample={() => void openSample('video', open, setError)}
      name={name}
      status={
        busy
          ? 'running'
          : made
            ? 'success'
            : error || problem
              ? 'invalid'
              : source
                ? 'ready'
                : 'empty'
      }
      isEmpty={!source}
      actionsLabel="Video actions"
      hint={{
        icon: 'play_arrow',
        title: 'Drop a video here',
        text: 'The new video is made while the old one plays, so a 2 minute video takes 2 minutes. Keep this tab open.',
      }}
      choose={{
        label: 'Choose video',
        again: 'Choose another video',
        accept: 'video/*,.mp4,.mov,.webm,.mkv',
        onFiles: open,
      }}
      // The new video once there is one, before that the opened one.
      openIn={
        source && (
          <OpenFilesIn
            isWide
            toolName={name}
            files={[
              made
                ? { blob: made.file, name: made.name }
                : { blob: source.file, name: source.name },
            ]}
            disabled={busy}
            reason="the video is still being made"
          />
        )
      }
      onClear={() => {
        run.current?.abort();
        setSource(undefined);
        setMade(undefined);
        setError('');
        setFields(START);
      }}
      progress={busy ? `Making the video, ${Math.round(share * 100)}%` : ''}
      isQuiet
      headline={!made ? source?.name : saved >= 5 ? `${saved}% smaller` : 'Ready'}
      detail={
        busy ? (
          <progress
            value={share}
            max={1}
            className="w-full accent-primary"
            aria-label="Making the video"
          />
        ) : made ? (
          `${made.name}, ${formatFileSize(made.file.size)}`
        ) : (
          source &&
          `${source.width} × ${source.height} px, ${showTime(source.duration)}, ${formatFileSize(source.size)}`
        )
      }
      main={
        busy ? (
          <button
            key="cancel"
            type="button"
            data-quiet
            className={buttonClass('secondary', 'sm')}
            onClick={() => run.current?.abort()}
          >
            Cancel
          </button>
        ) : made ? (
          <button
            key="download"
            type="button"
            className={buttonClass('secondary', 'sm')}
            onClick={() => saveBlob(made.file, made.name)}
          >
            <Icon name="download" size={16} />
            Download video
          </button>
        ) : (
          <button
            key="make"
            type="button"
            className={buttonClass('secondary', 'sm')}
            disabled={!!problem}
            onClick={() => void make()}
            data-action="process"
          >
            {ACTIONS[mode].button}
          </button>
        )
      }
      messages={
        <>
          {error && <Message tone="error" role="alert" title={error} />}
          {problem && <Message tone="error" role="alert" title={problem} />}
          <Announcer message={made ? 'The new video is ready.' : busy ? 'Making the video' : ''} />
        </>
      }
      settings={{
        options:
          mode === 'compress'
            ? OPTIONS[mode].map((o) =>
                o.type === 'number' ? { ...o, tiles: places(source?.size) } : o,
              )
            : OPTIONS[mode],
        values: { ...fields, target: Number(fields.target) },
        onChange: (key, value) => {
          run.current?.abort(); // it would not have the new choice
          setMade(undefined);
          setFields({ ...fields, [key]: value ? String(value) : '' });
        },
        onReset: () => setFields(START),
        isOnPage: true,
      }}
    >
      {source && (
        <div className="flex flex-1 items-center justify-center p-md">
          {/* eslint-disable-next-line jsx-a11y-x/media-has-caption -- the visitor's own video */}
          <video
            src={made?.url ?? source.url}
            controls
            playsInline
            aria-label={made ? made.name : source.name}
            className="max-h-[min(56dvh,30rem)] lg:max-h-[clamp(11rem,calc(100dvh-19rem),38rem)] mx-auto w-full rounded-lg bg-black lg:w-auto lg:max-w-full"
          />
        </div>
      )}
    </FileStudio>
  );
}

type Props = { name: string; sample: string; slug: string };
export const VideoMuter = ({ name }: Props) => <VideoEditor name={name} mode="mute" />;
export const VideoTrimmer = ({ name }: Props) => <VideoEditor name={name} mode="trim" />;
export const VideoResizer = ({ name }: Props) => <VideoEditor name={name} mode="resize" />;
export const VideoCompressor = ({ name }: Props) => <VideoEditor name={name} mode="compress" />;
