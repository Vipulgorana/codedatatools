import { useState } from 'react';
import JsonTree from './JsonTree';
import formatter from '../../registry/tools/json-formatter';
import { engine } from '../../engines/json-format';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonFormatter({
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
    limits: formatter.limits,
    inputLabel: 'Input JSON',
    outputLabel: 'Formatted JSON',
    language: 'json',
    sampleInput: sample,
    processLabel: 'Format JSON',
    processIcon: 'data_object',
    validLabel: 'Valid JSON',
    invalidLabel: 'Invalid JSON',
    downloadName: 'formatted.json',
    downloadUploadedSuffix: '.formatted.json',
    downloadMime: 'application/json',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: 'Paste minified or unformatted JSON, or drop a .json file',
    outputPlaceholder: 'Formatted JSON will appear here.',
    offersPlayer: true,
    outputTree: (text) => <JsonTree text={text} />,
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'indent',
        label: 'Indentation',
        segmented: true,
        default: '2',
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
          { value: 'tab', label: 'Tab' },
        ],
      },
      {
        type: 'checkbox',
        id: 'sortKeys',
        label: 'Sort keys',
        hint: 'Puts the keys of every object in alphabetical order. Lists keep their order.',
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
        new Worker(new URL('../../engines/json-format/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
