import { useState } from 'react';
import base64ToImage from '../../registry/tools/base64-to-image';
import { engine } from '../../engines/base64-image';
import type { Base64ImagePayload } from '../../engines/base64-image';
import { ImagePreview } from './ImagePreview';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function Base64ToImage({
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
    limits: base64ToImage.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'Input Base64 or data URI',
    outputLabel: 'Image',
    language: 'plain',
    renderBinaryOutput: (data) => {
      const { bytes, image } = data as Base64ImagePayload;
      return <ImagePreview bytes={bytes} info={image} />;
    },
    binaryFileType: (data) => (data as Base64ImagePayload).image,
    processLabel: 'Convert to image',
    processIcon: 'swap_horiz',
    validLabel: 'Image decoded',
    invalidLabel: 'No image',
    downloadName: 'image.txt',
    downloadMime: 'text/plain;charset=utf-8',
    binaryDownloadName: 'image',
    accept: '.txt,.b64,.base64,.css,.html,text/plain',
    inputPlaceholder: 'Paste Base64, a data URI, an <img> tag or a CSS url(…) rule',
    outputPlaceholder: 'The image will appear here.',
    options: [],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/base64-image/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
