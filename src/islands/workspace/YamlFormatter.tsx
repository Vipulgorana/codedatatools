import { useState } from 'react';
import yamlFormatter from '../../registry/tools/yaml-formatter';
import { engine } from '../../engines/yaml-format';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function YamlFormatter({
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
    limits: yamlFormatter.limits,
    inputLabel: 'Input YAML',
    outputLabel: 'Formatted YAML',
    language: 'yaml',
    outputLanguage: 'yaml',
    sampleInput: sample,
    processLabel: 'Format YAML',
    processIcon: 'tune',
    validLabel: 'Formatted YAML',
    invalidLabel: 'YAML syntax error',
    downloadName: 'formatted.yaml',
    downloadUploadedSuffix: '.formatted.yaml',
    downloadMime: 'text/yaml;charset=utf-8',
    accept: '.yaml,.yml,text/yaml,text/plain',
    inputPlaceholder: 'Paste YAML 1.2 documents to format locally, or drop a .yaml file…',
    outputPlaceholder: 'Formatted YAML will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'indent',
        label: 'Indent',
        default: '2',
        inlineOnDesktop: true,
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
        ],
      },
      {
        type: 'checkbox',
        id: 'preserveComments',
        label: 'Preserve # comments',
        default: true,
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
        new Worker(new URL('../../engines/yaml-format/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
