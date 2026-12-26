import { useEffect, useState } from 'react';
import { encodeWav, showTime } from '../../engines/audio-cut';
import { formatFileSize } from '../../engines/image-output';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { ChooseButton, DropArea } from './ImageInput';
import { saveBlob } from './imageCanvas';
import { Announcer, Message, WorkspaceFooter } from './parts';

const MAX_BYTES = 300_000_000;

export function AudioExtractor({ name }: { name: string; sample: string; slug: string }) {
  const [made, setMade] = useState<{ file: Blob; name: string; url: string; length: number }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => () => void (made && URL.revokeObjectURL(made.url)), [made]);

  async function open(files: File[]) {
    const file = files[0];
    if (!file) return;
    setMade(undefined);
    if (file.size > MAX_BYTES) return setError('The file is larger than 300 MB.');
    setError('');
    setBusy(true);
    try {
      // Decoding needs no sound device and takes only the sound out of a video file.
      const buffer = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(
        await file.arrayBuffer(),
      );
      const channels = Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, i) =>
        buffer.getChannelData(i),
      );
      const wav = new Blob([encodeWav(channels, buffer.sampleRate, 0, buffer.length)], {
        type: 'audio/wav',
      });
      setMade({
        file: wav,
        name: `${file.name.replace(/\.\w+$/, '') || 'audio'}.wav`,
        url: URL.createObjectURL(wav),
        length: buffer.duration,
      });
    } catch {
      setError(
        `No sound could be read from ${file.name}. The video may have none, or your browser cannot read it.`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={busy ? 'running' : made ? 'success' : error ? 'invalid' : 'empty'}
    >
      <DropArea compact onFiles={(files) => void open(files)}>
        <div className="flex flex-col items-start gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <ChooseButton
            label="Choose video"
            multiple={false}
            accept="video/*,.mp4,.mov,.webm,.mkv"
            onFiles={(files) => void open(files)}
          />
          <p className="text-body-sm text-on-surface-secondary">
            Or drop a file here. MP4, MOV and WebM work where your browser can read them.
          </p>
        </div>
      </DropArea>
      {busy && <p className="text-body-sm text-on-surface">Reading the sound…</p>}
      {error && <Message tone="error" role="alert" title={error} />}
      {made && (
        <div className="flex flex-col items-start gap-sm">
          <p className="text-body-sm break-all text-on-surface">
            {made.name}, {showTime(made.length)}, {formatFileSize(made.file.size)}
          </p>
          {/* eslint-disable-next-line jsx-a11y-x/media-has-caption -- the visitor's own sound */}
          <audio controls src={made.url} className="w-full" aria-label={made.name} />
          <button
            type="button"
            className={buttonClass('primary', 'md')}
            onClick={() => saveBlob(made.file, made.name)}
          >
            <Icon name="download" size={18} />
            Download WAV
          </button>
        </div>
      )}
      <Announcer message={made ? 'The sound is ready.' : ''} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
