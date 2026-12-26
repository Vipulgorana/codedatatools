/** Mute, trim, resize and compress: one workspace, four pages. */
import { useEffect, useRef, useState } from 'react';
import { showTime } from '../../engines/audio-cut';
import { formatFileSize } from '../../engines/image-output';
import { pickType, planVideo, type VideoMode, WIDTHS } from '../../engines/video-edit';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { ChooseButton, DropArea } from './ImageInput';
import { saveBlob } from './imageCanvas';
import { Announcer, Message, WorkspaceFooter } from './parts';
import { recordVideo } from './recordVideo';

const MAX_BYTES = 500_000_000;
const FIELD =
  'min-h-control-md w-32 rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface';
const ACTIONS: Record<VideoMode, { button: string; suffix: string }> = {
  mute: { button: 'Remove sound', suffix: 'muted' },
  trim: { button: 'Trim video', suffix: 'trimmed' },
  resize: { button: 'Resize video', suffix: 'resized' },
  compress: { button: 'Compress video', suffix: 'compressed' },
};

interface Source {
  url: string;
  name: string;
  size: number;
  width: number;
  height: number;
  duration: number;
}

function VideoEditor({ name, mode }: { name: string; mode: VideoMode }) {
  const [source, setSource] = useState<Source>();
  const [fields, setFields] = useState({ start: '0:00', end: '0:10', width: '854', target: '' });
  const [made, setMade] = useState<{ file: Blob; name: string; url: string }>();
  const [error, setError] = useState('');
  const [share, setShare] = useState<number | null>(null);
  const run = useRef<AbortController | null>(null);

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
        url,
        name: file.name,
        size: file.size,
        width: video.videoWidth,
        height: video.videoHeight,
        duration: video.duration,
      });
      setFields((f) => ({
        ...f,
        end: showTime(video.duration),
        target: String(Math.max(1, Math.round(file.size / 2e6))),
      }));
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

  const set = (key: keyof typeof fields, value: string) => {
    setMade(undefined);
    setFields({ ...fields, [key]: value });
  };
  const input = (key: 'start' | 'end' | 'target', label: string) => (
    <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
      {label}
      <input
        type="text"
        inputMode={key === 'target' ? 'decimal' : 'text'}
        className={FIELD}
        value={fields[key]}
        disabled={busy}
        onChange={(e) => set(key, e.target.value)}
      />
    </label>
  );

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={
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
    >
      <DropArea compact onFiles={open}>
        <div className="flex flex-col items-start gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <ChooseButton
            label="Choose video"
            multiple={false}
            accept="video/*,.mp4,.mov,.webm,.mkv"
            onFiles={open}
          />
          <p className="text-body-sm text-on-surface-secondary">
            Or drop a file here. The new video is made while the old one plays, so a 2 minute video
            takes 2 minutes. Keep this tab open.
          </p>
        </div>
      </DropArea>
      {error && <Message tone="error" role="alert" title={error} />}
      {source && (
        <>
          <p className="text-body-sm break-all text-on-surface">
            {source.name}, {source.width} × {source.height} px, {showTime(source.duration)},{' '}
            {formatFileSize(source.size)}
          </p>
          {/* eslint-disable-next-line jsx-a11y-x/media-has-caption -- the visitor's own video */}
          <video
            src={made?.url ?? source.url}
            controls
            playsInline
            aria-label={made ? made.name : source.name}
            className="max-h-80 w-full rounded-base border border-border bg-black"
          />
          <div className="flex flex-wrap items-end gap-md">
            {mode === 'trim' && (
              <>
                {input('start', 'Start')}
                {input('end', 'End')}
              </>
            )}
            {mode === 'compress' && input('target', 'Wanted size (MB)')}
            {mode === 'resize' && (
              <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
                Width
                <select
                  className={FIELD}
                  value={fields.width}
                  disabled={busy}
                  onChange={(e) => set('width', e.target.value)}
                >
                  {WIDTHS.map((w) => (
                    <option key={w} value={w}>
                      {w} px
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              className={buttonClass('primary', 'md')}
              disabled={busy || !!problem}
              onClick={() => void make()}
              data-action="process"
            >
              {ACTIONS[mode].button}
            </button>
            {busy && (
              <button
                type="button"
                className={buttonClass('secondary', 'md')}
                onClick={() => run.current?.abort()}
              >
                Cancel
              </button>
            )}
          </div>
          {problem && <Message tone="error" role="alert" title={problem} />}
          {busy && (
            <label className="flex flex-col gap-xs text-body-sm text-on-surface">
              Making the video, {Math.round(share * 100)}%
              <progress value={share} max={1} className="w-full" />
            </label>
          )}
          {made && (
            <div className="flex flex-wrap items-center gap-sm">
              <button
                type="button"
                className={buttonClass('primary', 'md')}
                onClick={() => saveBlob(made.file, made.name)}
              >
                <Icon name="download" size={18} />
                Download video
              </button>
              <p className="text-body-sm break-all text-on-surface">
                {made.name}, {formatFileSize(made.file.size)}
              </p>
            </div>
          )}
        </>
      )}
      <Announcer message={made ? 'The new video is ready.' : busy ? 'Making the video' : ''} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}

type Props = { name: string; sample: string; slug: string };
export const VideoMuter = ({ name }: Props) => <VideoEditor name={name} mode="mute" />;
export const VideoTrimmer = ({ name }: Props) => <VideoEditor name={name} mode="trim" />;
export const VideoResizer = ({ name }: Props) => <VideoEditor name={name} mode="resize" />;
export const VideoCompressor = ({ name }: Props) => <VideoEditor name={name} mode="compress" />;
