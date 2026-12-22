import { useState } from 'react';
import hashGenerator from '../../registry/tools/hash-generator';
import { engine } from '../../engines/hash-generate';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function HashGenerator({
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
    limits: hashGenerator.limits,
    inputLabel: 'Input text or file',
    outputLabel: 'Hash',
    language: 'plain',
    outputLanguage: 'plain',
    allowWhitespaceOnly: true,
    binaryUpload: true,
    sampleInput: sample,
    processLabel: 'Generate Hash',
    processIcon: 'fingerprint',
    validLabel: 'Generated hash',
    invalidLabel: 'Invalid input',
    downloadName: 'hash.txt',
    downloadUploadedSuffix: '.hash.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '*/*',
    inputPlaceholder: 'Paste text to hash, or upload/drop any file',
    outputPlaceholder: 'The hash will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'algorithm',
        label: 'Algorithm',
        default: 'sha256',
        inlineOnDesktop: true,
        choices: [
          { value: 'sha256', label: 'SHA-256' },
          { value: 'sha384', label: 'SHA-384' },
          { value: 'sha512', label: 'SHA-512' },
          { value: 'sha1', label: 'SHA-1 (weak)' },
          { value: 'md5', label: 'MD5 (weak)' },
        ],
      },
      {
        type: 'select',
        id: 'format',
        label: 'Output format',
        default: 'hex',
        choices: [
          { value: 'hex', label: 'Hex, lowercase' },
          { value: 'hex-upper', label: 'Hex, uppercase' },
          { value: 'base64', label: 'Base64' },
        ],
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
        new Worker(new URL('../../engines/hash-generate/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
