import { useState } from 'react';
import yamlValidator from '../../registry/tools/yaml-validator';
import { engine } from '../../engines/yaml-validate';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function YamlValidator({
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
    limits: yamlValidator.limits,
    inputLabel: 'Input YAML',
    outputLabel: 'Validation summary',
    language: 'yaml',
    outputLanguage: 'plain',
    outputMode: 'report',
    sampleInput: sample,
    processLabel: 'Validate YAML',
    processIcon: 'check_circle',
    validLabel: 'Valid YAML',
    invalidLabel: 'Invalid YAML',
    downloadName: 'yaml-validation.txt',
    downloadUploadedSuffix: '.validation.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.yaml,.yml,.txt,application/yaml,text/yaml,text/plain',
    inputPlaceholder: 'Paste YAML, or drop a .yaml or .yml file',
    outputPlaceholder: 'Validation results will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [],
    autoPreferenceKey: 'cdt:ws:' + slug,
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/yaml-validate/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
