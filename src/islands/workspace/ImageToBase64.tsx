import { useState } from 'react';
import imageToBase64 from '../../registry/tools/image-to-base64';
import { engine } from '../../engines/image-encode';
import { detectImage } from '../../engines/image-shared';
import { ImagePreview } from './ImagePreview';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function ImageToBase64({
  name,
  sample,
  slug,
}: {
  name: string;
  sample: string;
  slug: string;
}) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: imageToBase64.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'Input image or SVG code',
    outputLabel: 'Base64 output',
    language: 'plain',
    binaryUpload: true,
    renderBinaryInput: (bytes) => {
      const info = detectImage(bytes);
      return info ? (
        <ImagePreview bytes={bytes} info={info} />
      ) : (
        <p className="text-body-sm text-on-surface-secondary">
          This file is not an image that this tool recognizes.
        </p>
      );
    },
    processLabel: 'Convert to Base64',
    processIcon: 'swap_horiz',
    validLabel: 'Converted to Base64',
    invalidLabel: 'Not an image',
    downloadName: 'image.base64.txt',
    downloadUploadedSuffix: '.base64.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: 'image/png,image/jpeg,image/gif,image/webp,image/avif,image/bmp,image/svg+xml,.ico',
    inputPlaceholder: 'Upload or drop an image, or paste SVG code',
    outputPlaceholder: 'The data URI, Base64, HTML or CSS will appear here.',
    options: [
      {
        type: 'select',
        id: 'format',
        label: 'Output as',
        default: 'data-uri',
        inlineOnDesktop: true,
        choices: [
          { value: 'data-uri', label: 'Data URI' },
          { value: 'base64', label: 'Base64 only' },
          { value: 'html', label: 'HTML <img> tag' },
          { value: 'css', label: 'CSS background' },
        ],
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/image-encode/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
