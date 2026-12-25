import { useState } from 'react';
import jsQR from 'jsqr';
import { engine, type QrReadData } from '../../engines/qr-read';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { ChooseButton, DropArea } from './ImageInput';
import { ImageProblem, readImage } from './imageCanvas';
import { loadRasterImage } from './ImagePreview';
import { Announcer, Message, WorkspaceFooter } from './parts';

/** Longer sides than this are scaled down, which also helps to find a code in a large photo. */
const SIZES = [1600, 1000, 600];
const MAX_BYTES = 20_000_000;

async function decode(file: File): Promise<string | null> {
  // Only files whose bytes are a picture are given to the browser to draw.
  const image = await loadRasterImage((await readImage(file, MAX_BYTES)).file);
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
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  async function open(files: File[]) {
    const file = files[0];
    if (!file) return;
    setData(undefined);
    setError('');
    setNote('');
    try {
      const text = await decode(file);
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

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={error ? 'invalid' : data ? 'success' : 'empty'}
    >
      <DropArea compact onFiles={(files) => void open(files)}>
        <div className="flex flex-col items-start gap-sm rounded-md border border-border bg-surface-secondary p-md">
          <ChooseButton label="Choose picture" multiple={false} onFiles={(f) => void open(f)} />
          <p className="text-body-sm text-on-surface-secondary">
            Or drop or paste a photo or screenshot that shows a QR code.
          </p>
        </div>
      </DropArea>
      {error && <Message tone="error" role="alert" title={error} />}
      {data && (
        <dl className="divide-y divide-border rounded-md border border-border bg-editor">
          {data.rows.map((row) => (
            <div key={row.id} data-result-row={row.id} className="flex flex-col gap-xs px-md py-sm">
              <dt className="text-label-md text-on-surface-secondary">{row.label}</dt>
              <dd className="text-body-sm break-all whitespace-pre-wrap text-on-editor select-all">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {data && (
        <div>
          <button
            type="button"
            className={buttonClass('secondary', 'md')}
            onClick={() => {
              const text = data.rows.at(-1)?.value ?? '';
              navigator.clipboard.writeText(text).then(
                () => setNote('Copied the text'),
                () => setNote('Clipboard unavailable in this browser context.'),
              );
            }}
          >
            <Icon name="content_copy" size={18} />
            Copy text
          </button>
        </div>
      )}
      <p className="text-label-sm text-primary">{note}</p>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
