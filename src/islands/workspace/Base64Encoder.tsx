import { useState } from 'react';
import base64Encoder from '../../registry/tools/base64-encoder';
import { engine } from '../../engines/base64-encode';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function Base64Encoder({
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
    limits: base64Encoder.limits,
    inputLabel: 'Input text or file',
    outputLabel: 'Encoded Base64',
    language: 'plain',
    outputLanguage: 'plain',
    allowWhitespaceOnly: true,
    binaryUpload: true,
    sampleInput: sample,
    processLabel: 'Encode Base64',
    processIcon: 'swap_horiz',
    validLabel: 'Encoded Base64',
    invalidLabel: 'Invalid input',
    downloadName: 'encoded.b64.txt',
    downloadUploadedSuffix: '.base64.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '*/*',
    inputPlaceholder: 'Paste UTF-8 text to encode, or upload/drop any text or binary file',
    outputPlaceholder: 'Encoded Base64 output will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'alphabet',
        label: 'Alphabet',
        default: 'standard',
        choices: [
          { value: 'standard', label: 'Standard (+ /)' },
          { value: 'url-safe', label: 'URL-safe (- _)' },
        ],
      },
      { type: 'checkbox', id: 'padding', label: 'Include "=" padding', default: true },
      {
        type: 'checkbox',
        id: 'lineWrap',
        label: 'Wrap at 76 characters',
        hint: 'Adds line breaks, as email attachments (MIME) need.',
        default: false,
      },
    ],
    autoPreferenceKey: 'cdt:ws:' + slug,
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/base64-encode/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
