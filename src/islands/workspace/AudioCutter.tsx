import { useEffect, useRef, useState } from 'react';
import { encodeWav, readTime, showTime } from '../../engines/audio-cut';
import { formatFileSize } from '../../engines/image-output';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { ChooseButton, DropArea } from './ImageInput';
import { saveBlob } from './imageCanvas';
import { Announcer, Message, WorkspaceFooter } from './parts';

const MAX_BYTES = 60_000_000;
const WIDTH = 800;
const HEIGHT = 96;
const FIELD =
  'min-h-control-md w-28 rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface';

/** The loudest point of each column, as one outline. */
function wavePath(samples: Float32Array) {
  const step = Math.max(1, Math.floor(samples.length / WIDTH));
  let path = '';
  for (let x = 0; x < WIDTH; x++) {
    let peak = 0;
    for (let i = x * step; i < (x + 1) * step && i < samples.length; i += 8)
      peak = Math.max(peak, Math.abs(samples[i] as number));
    const half = Math.max(0.5, (peak * HEIGHT) / 2);
    path += `M${x} ${HEIGHT / 2 - half}v${half * 2}`;
  }
  return path;
}

export function AudioCutter({ name }: { name: string; sample: string; slug: string }) {
  const [audio, setAudio] = useState<{ buffer: AudioBuffer; name: string; wave: string }>();
  const [times, setTimes] = useState({ start: '0:00.0', end: '0:00.0' });
  const [fade, setFade] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState('');
  const player = useRef<{ context: AudioContext; node: AudioBufferSourceNode } | null>(null);

  const stop = () => {
    const now = player.current;
    player.current = null;
    if (now) {
      now.node.onended = null;
      now.node.stop();
      void now.context.close();
    }
    setPlaying(false);
  };
  useEffect(() => () => void player.current?.context.close(), []);

  async function open(files: File[]) {
    const file = files[0];
    if (!file) return;
    stop();
    setAudio(undefined);
    setNote('');
    if (file.size > MAX_BYTES) return setError('The file is larger than 60 MB.');
    setError('');
    setBusy(true);
    try {
      // Decoding needs no sound device.
      const buffer = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(
        await file.arrayBuffer(),
      );
      setAudio({ buffer, name: file.name, wave: wavePath(buffer.getChannelData(0)) });
      setTimes({ start: showTime(0), end: showTime(buffer.duration) });
    } catch {
      setError('Your browser cannot read this audio file.');
    } finally {
      setBusy(false);
    }
  }

  const start = readTime(times.start);
  const end = readTime(times.end);
  const range =
    audio && start !== null && end !== null && end > start && start < audio.buffer.duration
      ? { from: start, to: Math.min(end, audio.buffer.duration) }
      : null;

  function make() {
    if (!audio || !range) return null;
    const { buffer } = audio;
    const rate = buffer.sampleRate;
    const channels = Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, i) =>
      buffer.getChannelData(i),
    );
    return encodeWav(
      channels,
      rate,
      Math.round(range.from * rate),
      Math.round(range.to * rate),
      fade ? rate : 0,
    );
  }

  function play() {
    if (playing) return stop();
    if (!audio || !range) return;
    const context = new AudioContext();
    const node = context.createBufferSource();
    node.buffer = audio.buffer;
    node.connect(context.destination);
    node.onended = stop;
    node.start(0, range.from, range.to - range.from);
    player.current = { context, node };
    setPlaying(true);
  }

  const time = (key: keyof typeof times, label: string) => (
    <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
      {label}
      <input
        type="text"
        value={times[key]}
        className={FIELD}
        onChange={(e) => {
          stop();
          setNote('');
          setTimes({ ...times, [key]: e.target.value });
        }}
      />
    </label>
  );
  const x = (seconds: number) => (seconds / (audio?.buffer.duration || 1)) * WIDTH;

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={busy ? 'running' : range ? 'success' : error || audio ? 'invalid' : 'empty'}
    >
      <DropArea compact onFiles={(files) => void open(files)}>
        <div className="flex flex-col items-start gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <ChooseButton
            label="Choose audio"
            multiple={false}
            accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac"
            onFiles={(files) => void open(files)}
          />
          <p className="text-body-sm text-on-surface-secondary">
            Or drop a file here. MP3, WAV, M4A, OGG and FLAC work where your browser can read them.
          </p>
        </div>
      </DropArea>
      {busy && <p className="text-body-sm text-on-surface">Reading the audio…</p>}
      {error && <Message tone="error" role="alert" title={error} />}
      {audio && (
        <>
          <p className="text-body-sm break-all text-on-surface">
            {audio.name}, {showTime(audio.buffer.duration)}
          </p>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            className="h-24 w-full rounded-base border border-border bg-editor"
          >
            {range && (
              <rect
                x={x(range.from)}
                width={x(range.to - range.from)}
                height={HEIGHT}
                className="fill-primary/20"
              />
            )}
            <path d={audio.wave} className="stroke-primary" strokeWidth="1" />
          </svg>
          <div className="flex flex-wrap items-end gap-md">
            {time('start', 'Start')}
            {time('end', 'End')}
            <label className="flex min-h-control-md items-center gap-xs text-body-sm text-on-surface">
              <input type="checkbox" checked={fade} onChange={(e) => setFade(e.target.checked)} />
              Fade in and out
            </label>
          </div>
          {!range && (
            <Message
              tone="error"
              role="alert"
              title="Give a start and a later end inside the file."
            />
          )}
          <div className="flex flex-wrap gap-sm">
            <button
              type="button"
              className={buttonClass('secondary', 'md')}
              disabled={!range}
              onClick={play}
            >
              <Icon name={playing ? 'close' : 'volume_up'} size={18} />
              {playing ? 'Stop' : 'Play part'}
            </button>
            <button
              type="button"
              className={buttonClass('primary', 'md')}
              disabled={!range}
              onClick={() => {
                const bytes = make();
                if (!bytes) return;
                saveBlob(
                  new Blob([bytes], { type: 'audio/wav' }),
                  `${audio.name.replace(/\.\w+$/, '') || 'audio'}-cut.wav`,
                );
                setNote(`Downloaded a WAV file of ${formatFileSize(bytes.length)}.`);
              }}
            >
              <Icon name="download" size={18} />
              Download WAV
            </button>
          </div>
        </>
      )}
      <p className="text-label-sm text-primary">{note}</p>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
