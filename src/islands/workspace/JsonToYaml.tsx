import { useState } from 'react';
import yamlTool from '../../registry/tools/json-to-yaml';
import { engine } from '../../engines/json-to-yaml';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonToYaml({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: yamlTool.limits,
    inputLabel: 'Input JSON',
    outputLabel: 'YAML output',
    language: 'json',
    outputLanguage: 'plain',
    sampleInput: sample,
    processLabel: 'Convert to YAML',
    processIcon: 'swap_horiz',
    validLabel: 'Converted YAML',
    invalidLabel: 'Invalid JSON',
    downloadName: 'output.yaml',
    downloadUploadedSuffix: '.yaml',
    downloadMime: 'text/yaml;charset=utf-8',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: 'Paste JSON to convert to YAML 1.2, or drop a .json file',
    outputPlaceholder: 'YAML output will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'indent',
        label: 'Indentation',
        default: '2',
        inlineOnDesktop: true,
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
        ],
      },
      { type: 'checkbox', id: 'quoteAllStrings', label: 'Quote all strings', default: false },
    ],
    autoPreferenceKey: 'cdt:ws:' + slug,
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-to-yaml/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
