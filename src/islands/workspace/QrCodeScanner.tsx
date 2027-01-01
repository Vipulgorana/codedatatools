import { useState } from 'react';
import jsQR from 'jsqr';
import { engine, type QrReadData } from '../../engines/qr-read';
import { copyToClipboard } from '../../workspace/deliver';
import { openSample } from './sampleFiles';
import { FileStudio } from './FileStudio';
import { ImageProblem, readImage } from './imageCanvas';
import { BlobPreview, loadRasterImage } from './ImagePreview';
import { Announcer, Message, ToolbarButton } from './parts';

/** Longer sides than this are scaled down, which also helps to find a code in a large photo. */
const SIZES = [1600, 1000, 600];
const MAX_BYTES = 20_000_000;

async function decode(picture: Blob): Promise<string | null> {
  const image = await loadRasterImage(picture);
  for (const size of SIZES) {
    const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const found = jsQR(data, canvas.width, canvas.height);
    if (found) return found.data;
  }
  return null;
}

export function QrCodeScanner({ name }: { name: string; sample: string; slug: string }) {
  const [data, setData] = useState<QrReadData>();
  const [picture, setPicture] = useState<Blob>();
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  async function open(files: File[]) {
    const file = files[0];
    if (!file) return;
    setPicture(undefined);
    setData(undefined);
    setError('');
    setNote('');
    try {
      // Only files whose bytes are a picture are given to the browser to draw.
      const { file: safe } = await readImage(file, MAX_BYTES);
      const text = await decode(safe);
      setPicture(safe);
      if (text === null) return setError('No QR code was found. Try a sharper or closer picture.');
      const result = engine(text, undefined, { progress: () => undefined });
      if (!result.ok) return setError(result.diagnostics[0]?.message ?? 'The code is empty.');
      setData(result.data as QrReadData);
      setNote('QR code read');
    } catch (problem) {
      setError(
        problem instanceof ImageProblem
          ? problem.message
          : 'This file could not be read as a picture.',
      );
    }
  }

  function copy() {
    copyToClipboard(data?.rows.at(-1)?.value ?? '').then(
      () => setNote('Copied the text'),
      () => setNote('Clipboard unavailable in this browser context.'),
    );
  }

  return (
    <FileStudio
      onSample={() => void openSample('qr', (files) => void open(files), setError)}
      name={name}
      status={error ? 'invalid' : data ? 'success' : 'empty'}
      isEmpty={!picture}
      isLow
      actionsLabel="Picture actions"
      hint={{
        icon: 'image',
        title: 'Drop a picture with a QR code here',
        text: 'You can also paste a screenshot from the clipboard.',
      }}
      choose={{
        label: 'Choose picture',
        again: 'Choose another picture',
        onFiles: (files) => void open(files),
      }}
      onClear={() => {
        setPicture(undefined);
        setData(undefined);
        setError('');
        setNote('');
      }}
      headline={data ? note || 'QR code read' : 'No QR code'}
      main={
        <ToolbarButton
          variant="secondary"
          icon="content_copy"
          disabled={!data}
          reason="no code was read"
          onClick={copy}
        >
          Copy text
        </ToolbarButton>
      }
      messages={
        <>
          {error && <Message tone="error" role="alert" title={error} />}
          <Announcer message={note} />
        </>
      }
    >
      <div className="grid flex-1 gap-md p-md lg:grid-cols-2">
        {picture && (
          <div className="flex h-64 items-center justify-center rounded-lg bg-surface-muted p-sm lg:h-80">
            <BlobPreview file={picture} alt="The chosen picture" />
          </div>
        )}
        {data && (
          <dl className="divide-y divide-border">
            {data.rows.map((row) => (
              <div key={row.id} data-result-row={row.id} className="flex flex-col gap-xs py-sm">
                <dt className="text-label-md text-on-surface-secondary">{row.label}</dt>
                <dd className="text-body-md break-all whitespace-pre-wrap text-on-surface select-all">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </FileStudio>
  );
}
