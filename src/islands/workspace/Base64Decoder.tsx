import { useState } from 'react';
import base64Decoder from '../../registry/tools/base64-decoder';
import { engine } from '../../engines/base64-decode';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function Base64Decoder({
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
    limits: base64Decoder.limits,
    inputLabel: 'Input Base64',
    outputLabel: 'Decoded output',
    language: 'plain',
    outputLanguage: 'plain',
    sampleInput: sample,
    processLabel: 'Decode Base64',
    processIcon: 'swap_horiz',
    validLabel: 'Decoded Base64',
    invalidLabel: 'Invalid Base64',
    downloadName: 'decoded.txt',
    downloadUploadedSuffix: '.decoded.txt',
    downloadMime: 'text/plain;charset=utf-8',
    binaryDownloadName: 'decoded.bin',
    binaryDownloadUploadedSuffix: '.decoded.bin',
    accept: '.txt,.b64,.base64,text/plain',
    inputPlaceholder: 'Paste standard Base64 or Base64URL text, or drop a .b64/.txt file',
    outputPlaceholder: 'Decoded UTF-8 text (or downloadable binary size summary) will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'checkbox',
        id: 'autoDetectUrlSafe',
        label: 'Detect URL-safe',
        hint: 'Also accepts - and _ and text without = at the end.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'ignoreWhitespace',
        label: 'Ignore whitespace',
        hint: 'Skips spaces and line breaks.',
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
        new Worker(new URL('../../engines/base64-decode/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
