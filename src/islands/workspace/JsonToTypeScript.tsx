import { useState } from 'react';
import tsTool from '../../registry/tools/json-to-typescript';
import { engine } from '../../engines/json-to-typescript';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonToTypeScript({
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
    limits: tsTool.limits,
    inputLabel: 'Input JSON',
    outputLabel: 'TypeScript types',
    language: 'json',
    outputLanguage: 'plain',
    sampleInput: sample,
    processLabel: 'Generate TypeScript',
    processIcon: 'code',
    validLabel: 'Generated TypeScript',
    invalidLabel: 'Invalid JSON',
    downloadName: 'types.ts',
    downloadUploadedSuffix: '.types.ts',
    downloadMime: 'text/typescript;charset=utf-8',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: 'Paste sample JSON payload, or drop a .json file',
    outputPlaceholder: 'Generated TypeScript interfaces or type aliases will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'text',
        id: 'rootName',
        label: 'Root type',
        default: 'Root',
        placeholder: 'Root',
        short: true,
      },
      {
        type: 'select',
        id: 'declarationKind',
        label: 'Output syntax',
        default: 'interface',
        choices: [
          { value: 'interface', label: 'interface' },
          { value: 'type', label: 'type alias' },
        ],
      },
      { type: 'checkbox', id: 'useReadonly', label: 'Add readonly modifiers', default: false },
      {
        type: 'checkbox',
        id: 'literalUnions',
        label: 'Unions for repeated words',
        hint: 'Writes "open" | "closed" instead of string when a few words repeat in a list.',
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
        new Worker(new URL('../../engines/json-to-typescript/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
