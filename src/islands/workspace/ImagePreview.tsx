/**
 * The only place where user image bytes are drawn (ADR-051, SECURITY.md §3). ESLint bans <img> in
 * every other island. An <img> runs no scripts and loads no other files, also for SVG.
 */
import { useEffect, useRef, useState } from 'react';
import { encodeBase64Bytes } from '../../engines/base64-shared';
import {
  describeImage,
  MAX_PREVIEW_PIXELS,
  previewVerdict,
  type ImageInfo,
} from '../../engines/image-shared';

const REASONS = {
  'too-large': `No preview: the image has more than ${(MAX_PREVIEW_PIXELS / 1e6).toLocaleString('en-US')} million pixels.`,
  'unknown-size':
    'No preview: the image size could not be read. The data may be damaged or cut off.',
};

export function ImagePreview({ bytes, info }: { bytes: Uint8Array; info: ImageInfo }) {
  const ref = useRef<HTMLImageElement>(null);
  const [failedBytes, setFailedBytes] = useState<Uint8Array | null>(null);
  const verdict = previewVerdict(info);
  const failed = failedBytes === bytes;

  useEffect(() => {
    const image = ref.current;
    if (!image) return;
    if (info.format === 'svg') {
      // A data: address, unlike blob:, does not belong to our origin if it is opened in a new tab.
      image.src = `data:${info.mime};base64,${encodeBase64Bytes(bytes).output ?? ''}`;
      return;
    }
    const url = URL.createObjectURL(
      new Blob([bytes as Uint8Array<ArrayBuffer>], { type: info.mime }),
    );
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [bytes, info, failed]);

  return (
    <>
      <p className="font-mono text-mono-sm text-on-surface" data-image-info>
        {describeImage(info)}
      </p>
      {verdict !== 'ok' ? (
        <p className="text-body-sm text-on-surface-secondary">{REASONS[verdict]}</p>
      ) : failed ? (
        <p className="text-body-sm text-on-surface-secondary" data-image-failed>
          Your browser cannot show this image. The data may be damaged or cut off.
          {info.format === 'svg' &&
            ' An SVG file also needs xmlns="http://www.w3.org/2000/svg" on its <svg> element.'}
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center rounded-sm border border-border-input bg-image-checker p-sm">
          <img
            ref={ref}
            alt={`Preview: ${describeImage(info)}`}
            className="max-h-full max-w-full object-contain"
            onError={() => setFailedBytes(bytes)}
            data-image-preview
          />
        </div>
      )}
    </>
  );
}
