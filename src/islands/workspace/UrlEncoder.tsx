import { useState } from 'react';
import urlEncoder from '../../registry/tools/url-encoder';
import { engine } from '../../engines/url-encode';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function UrlEncoder({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: urlEncoder.limits,
    inputLabel: 'Input text or URL',
    outputLabel: 'Percent-encoded output',
    language: 'plain',
    outputLanguage: 'plain',
    allowWhitespaceOnly: true,
    sampleInput: sample,
    processLabel: 'Encode URL',
    processIcon: 'swap_horiz',
    validLabel: 'Encoded URL',
    invalidLabel: 'Invalid input',
    downloadName: 'url-encoded.txt',
    downloadUploadedSuffix: '.encoded.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.url,text/plain',
    inputPlaceholder: 'Paste text or a URL to percent-encode per RFC 3986, or drop a .txt file',
    outputPlaceholder: 'Percent-encoded output will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'mode',
        label: 'Mode',
        default: 'component',
        inlineOnDesktop: true,
        choices: [
          { value: 'component', label: 'Component (encodeURIComponent)' },
          { value: 'full', label: 'Full URL (encodeURI)' },
        ],
      },
      {
        type: 'checkbox',
        id: 'plusForSpace',
        label: 'Encode spaces as "+" (form query parameter style)',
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
        new Worker(new URL('../../engines/url-encode/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
