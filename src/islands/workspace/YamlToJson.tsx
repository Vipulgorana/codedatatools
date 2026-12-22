import { useState } from 'react';
import yamlToJsonTool from '../../registry/tools/yaml-to-json';
import { engine } from '../../engines/yaml-to-json';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function YamlToJson({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: yamlToJsonTool.limits,
    inputLabel: 'Input YAML',
    outputLabel: 'Output JSON',
    language: 'yaml',
    outputLanguage: 'json',
    sampleInput: sample,
    processLabel: 'Convert to JSON',
    processIcon: 'data_object',
    validLabel: 'Converted JSON',
    invalidLabel: 'YAML syntax error',
    downloadName: 'converted.json',
    downloadUploadedSuffix: '.converted.json',
    downloadMime: 'application/json;charset=utf-8',
    accept: '.yaml,.yml,text/yaml,text/plain',
    inputPlaceholder: 'Paste YAML 1.2 Core Schema text to convert locally…',
    outputPlaceholder: 'Converted JSON will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'indent',
        label: 'JSON Indent',
        default: '2',
        inlineOnDesktop: true,
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
          { value: 'minify', label: 'Compact (minified)' },
        ],
      },
      {
        type: 'select',
        id: 'multiDocument',
        label: 'Multi-document stream',
        default: 'array',
        choices: [
          { value: 'array', label: 'Array of documents' },
          { value: 'first', label: 'First document only' },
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
        new Worker(new URL('../../engines/yaml-to-json/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
