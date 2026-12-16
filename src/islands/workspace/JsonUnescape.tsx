import { useState } from 'react';
import unescapeTool from '../../registry/tools/json-unescape';
import { engine } from '../../engines/json-unescape';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonUnescape({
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
    limits: unescapeTool.limits,
    inputLabel: 'Escaped JSON string',
    outputLabel: 'Decoded plain text',
    language: 'plain',
    sampleInput: sample,
    processLabel: 'Unescape JSON',
    processIcon: 'text_fields',
    validLabel: 'Valid JSON string',
    invalidLabel: 'Invalid escape syntax',
    downloadName: 'unescaped.txt',
    downloadUploadedSuffix: '.unescaped.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.json,text/plain,application/json',
    inputPlaceholder: 'Paste a JSON string literal (quoted or unquoted), or drop a file',
    outputPlaceholder: 'Decoded plain text will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'inputMode',
        label: 'Input handling',
        default: 'auto',
        inlineOnDesktop: true,
        choices: [
          { value: 'auto', label: 'Auto (quoted or body)' },
          { value: 'quoted', label: 'Quoted ("…")' },
          { value: 'body', label: 'Unquoted body' },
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
        new Worker(new URL('../../engines/json-unescape/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
