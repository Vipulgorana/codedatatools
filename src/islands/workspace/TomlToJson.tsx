import { useState } from 'react';
import tomlToJson from '../../registry/tools/toml-to-json';
import { engine } from '../../engines/toml-to-json';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function TomlToJson({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: tomlToJson.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,

    inputLabel: 'TOML',
    outputLabel: 'JSON',
    language: 'plain',
    outputLanguage: 'json',
    processLabel: 'Convert to JSON',
    processIcon: 'data_object',
    validLabel: 'Valid TOML',
    invalidLabel: 'Invalid TOML',
    downloadName: 'converted.json',
    downloadUploadedSuffix: '.json',
    downloadMime: 'application/json;charset=utf-8',
    accept: '.toml,.lock,text/plain',
    inputPlaceholder: 'Paste TOML, or drop a .toml file',
    outputPlaceholder: 'The JSON will appear here.',
    options: [
      {
        type: 'select',
        id: 'indent',
        label: 'Indent',
        default: '2',
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
          { value: 'tab', label: 'Tab' },
          { value: 'none', label: 'One line' },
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
        new Worker(new URL('../../engines/toml-to-json/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
