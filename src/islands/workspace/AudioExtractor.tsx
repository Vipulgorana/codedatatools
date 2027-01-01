import { useEffect, useState } from 'react';
import { encodeWav, showTime } from '../../engines/audio-cut';
import { formatFileSize } from '../../engines/image-output';
import { saveBlob } from '../../workspace/deliver';
import { openSample } from './sampleFiles';
import { FileStudio } from './FileStudio';
import { OpenFilesIn } from './OpenFilesIn';
import { Announcer, Message, ToolbarButton } from './parts';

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
    <FileStudio
      onSample={() => void openSample('video', (files) => void open(files), setError)}
      name={name}
      status={busy ? 'running' : made ? 'success' : error ? 'invalid' : 'empty'}
      isLow
      isEmpty={!busy && !made}
      actionsLabel="Video actions"
      hint={{
        icon: 'play_arrow',
        title: 'Drop a video here',
        text: 'MP4, MOV and WebM work where your browser can read them.',
      }}
      choose={{
        label: 'Choose video',
        again: 'Choose another video',
        accept: 'video/*,.mp4,.mov,.webm,.mkv',
        onFiles: (files) => void open(files),
      }}
      openIn={
        made && (
          <OpenFilesIn
            toolName={name}
            files={[{ blob: made.file, name: made.name }]}
            disabled={busy}
          />
        )
      }
      onClear={() => {
        setMade(undefined);
        setError('');
      }}
      isBusy={busy}
      progress={busy ? 'Reading the sound…' : ''}
      headline={made?.name}
      detail={made && `${showTime(made.length)}, ${formatFileSize(made.file.size)}`}
      main={
        <ToolbarButton
          variant="secondary"
          icon="download"
          disabled={!made}
          reason="the sound is being read"
          onClick={() => made && saveBlob(made.file, made.name)}
        >
          Download WAV
        </ToolbarButton>
      }
      messages={
        <>
          {error && <Message tone="error" role="alert" title={error} />}
          <Announcer message={made ? 'The sound is ready.' : ''} />
        </>
      }
    >
      {made && (
        <div className="flex flex-1 items-center p-md">
          {/* eslint-disable-next-line jsx-a11y-x/media-has-caption -- the visitor's own sound */}
          <audio controls src={made.url} className="w-full" aria-label={made.name} />
        </div>
      )}
    </FileStudio>
  );
}
