import { useState } from 'react';
import curlConverter from '../../registry/tools/curl-converter';
import { engine } from '../../engines/curl-convert';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function CurlConverter({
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
    limits: curlConverter.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'curl command',
    outputLabel: 'Code',
    language: 'plain',
    wrapInput: true,
    processLabel: 'Convert',
    processIcon: 'code_blocks',
    validLabel: 'Converted',
    invalidLabel: 'Not converted',
    downloadName: 'request.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.sh,text/plain',
    inputPlaceholder: 'Paste a curl command',
    outputPlaceholder: 'The code will appear here.',
    options: [
      {
        type: 'select',
        id: 'target',
        label: 'Convert to',
        default: 'fetch',
        choices: [
          { value: 'fetch', label: 'JavaScript (fetch)' },
          { value: 'python', label: 'Python (requests)' },
          { value: 'php', label: 'PHP (cURL)' },
          { value: 'go', label: 'Go (net/http)' },
          { value: 'csharp', label: 'C# (HttpClient)' },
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
        new Worker(new URL('../../engines/curl-convert/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
