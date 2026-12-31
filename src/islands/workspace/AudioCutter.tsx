import { useEffect, useRef, useState } from 'react';
import { encodeWav, readTime, showTime } from '../../engines/audio-cut';
import { formatFileSize } from '../../engines/image-output';
import { saveBlob } from '../../workspace/deliver';
import { openSample } from './sampleFiles';
import { FileStudio } from './FileStudio';
import type { OptionField } from './OptionsBar';
import { Announcer, Message, ToolbarButton } from './parts';

const MAX_BYTES = 60_000_000;
const WIDTH = 800;
const HEIGHT = 96;
/** An empty start or end follows the file once there is one. */
const WHOLE = { start: '', end: '' };
const OPTIONS: readonly OptionField[] = [
  { type: 'text', id: 'start', label: 'Start', default: '', placeholder: '0:00.0', short: true },
  { type: 'text', id: 'end', label: 'End', default: '', placeholder: '0:10.0', short: true },
  { type: 'checkbox', id: 'fade', label: 'Fade in and out', default: false },
];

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
  const [times, setTimes] = useState(WHOLE);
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
      // What was typed before the first file stays; the next file starts anew.
      setTimes((typed) => ({
        start: (!audio && typed.start) || showTime(0),
        end: (!audio && typed.end) || showTime(buffer.duration),
      }));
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

  const x = (seconds: number) => (seconds / (audio?.buffer.duration || 1)) * WIDTH;

  return (
    <FileStudio
      onSample={() => void openSample('sound', (files) => void open(files), setError)}
      name={name}
      status={busy ? 'running' : range ? 'success' : error || audio ? 'invalid' : 'empty'}
      isLow
      isEmpty={!busy && !audio}
      actionsLabel="Audio actions"
      hint={{
        icon: 'volume_up',
        title: 'Drop an audio file here',
        text: 'MP3, WAV, M4A, OGG and FLAC work where your browser can read them.',
      }}
      choose={{
        label: 'Choose audio',
        again: 'Choose another audio file',
        accept: 'audio/*,.mp3,.wav,.m4a,.ogg,.flac',
        onFiles: (files) => void open(files),
      }}
      onClear={() => {
        stop();
        setAudio(undefined);
        setNote('');
        setError('');
        setTimes(WHOLE);
      }}
      isBusy={busy}
      progress={busy ? 'Reading the audio…' : ''}
      headline={audio?.name}
      detail={
        audio &&
        (note ||
          `${showTime(audio.buffer.duration)}${range ? `, ${showTime(range.to - range.from)} chosen` : ''}`)
      }
      main={
        <ToolbarButton
          variant="secondary"
          icon="download"
          disabled={!range}
          reason={busy ? 'the audio is being read' : 'no part chosen'}
          onClick={() => {
            const bytes = make();
            if (!audio || !bytes) return;
            saveBlob(
              new Blob([bytes], { type: 'audio/wav' }),
              `${audio.name.replace(/\.\w+$/, '') || 'audio'}-cut.wav`,
            );
            setNote(`Downloaded a WAV file of ${formatFileSize(bytes.length)}.`);
          }}
        >
          Download WAV
        </ToolbarButton>
      }
      messages={
        <>
          {error && <Message tone="error" role="alert" title={error} />}
          {audio && !range && (
            <Message
              tone="error"
              role="alert"
              title="Give a start and a later end inside the file."
            />
          )}
          <Announcer message={note} />
        </>
      }
      settings={{
        options: OPTIONS,
        values: { ...times, fade },
        onChange: (key, value) => {
          setNote('');
          if (key === 'fade') return setFade(value === true);
          stop();
          setTimes({ ...times, [key]: String(value) });
        },
        onReset: () => setTimes(WHOLE),
        isOnPage: true,
      }}
    >
      {audio && (
        <div className="flex flex-1 flex-col items-start justify-center gap-md p-md">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            className="h-32 w-full rounded-base border border-border bg-editor"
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
          <ToolbarButton
            variant="secondary"
            icon={playing ? 'close' : 'volume_up'}
            disabled={!range}
            reason="no part chosen"
            onClick={play}
          >
            {playing ? 'Stop' : 'Play part'}
          </ToolbarButton>
        </div>
      )}
    </FileStudio>
  );
}
