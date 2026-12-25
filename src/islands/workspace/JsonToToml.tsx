import { useState } from 'react';
import jsonToToml from '../../registry/tools/json-to-toml';
import { engine } from '../../engines/json-to-toml';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonToToml({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: jsonToToml.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,

    inputLabel: 'JSON',
    outputLabel: 'TOML',
    language: 'json',
    outputLanguage: 'plain',
    processLabel: 'Convert to TOML',
    processIcon: 'data_object',
    validLabel: 'TOML ready',
    invalidLabel: 'Cannot convert this',
    downloadName: 'converted.toml',
    downloadUploadedSuffix: '.toml',
    downloadMime: 'application/toml;charset=utf-8',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: 'Paste JSON, or drop a .json file',
    outputPlaceholder: 'The TOML will appear here.',
    options: [
      {
        type: 'checkbox',
        id: 'dates',
        label: 'Write dates',
        hint: 'A text such as "2025-11-03" becomes a TOML date, without quotes.',
        default: false,
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-to-toml/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
