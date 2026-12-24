import { useState } from 'react';
import generator from '../../registry/tools/json-schema-generator';
import { engine } from '../../engines/json-schema-generate';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonSchemaGenerator({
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
    limits: generator.limits,
    inputLabel: 'Sample JSON',
    outputLabel: 'JSON Schema',
    language: 'json',
    outputLanguage: 'json',
    sampleInput: sample,
    processLabel: 'Generate Schema',
    processIcon: 'schema',
    validLabel: 'Schema generated',
    invalidLabel: 'Invalid JSON',
    downloadName: 'schema.json',
    downloadUploadedSuffix: '.schema.json',
    downloadMime: 'application/schema+json;charset=utf-8',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: 'Paste a typical JSON document, or drop a .json file',
    outputPlaceholder: 'The schema will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'draft',
        label: 'Version',
        default: '2020-12',
        choices: [
          { value: '2020-12', label: '2020-12' },
          { value: 'draft-07', label: 'Draft 7' },
        ],
      },
      {
        type: 'checkbox',
        id: 'required',
        label: 'Mark names as required',
        hint: 'A name is required when every sample has it.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'formats',
        label: 'Detect formats',
        hint: 'Adds formats such as date-time, email and uuid.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'closed',
        label: 'Refuse unknown names',
        hint: 'Names missing from the sample become errors.',
        default: false,
      },
      {
        type: 'checkbox',
        id: 'samples',
        label: 'List holds samples',
        hint: 'Each item in the top-level list is one sample document.',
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
        new Worker(new URL('../../engines/json-schema-generate/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
