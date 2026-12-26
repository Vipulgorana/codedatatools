import { useState } from 'react';
import mockDataGenerator from '../../registry/tools/mock-data-generator';
import { engine } from '../../engines/mock-data';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function MockDataGenerator({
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
    limits: mockDataGenerator.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'JSON sample',
    outputLabel: 'Mock data',
    language: 'json',
    processLabel: 'Make records',
    processIcon: 'shuffle',
    validLabel: 'Records ready',
    invalidLabel: 'Invalid JSON',
    downloadName: 'mock-data.json',
    downloadMime: 'application/json;charset=utf-8',
    inputPlaceholder: 'Paste one example record, or drop a .json file',
    outputPlaceholder: 'The made-up records will appear here.',
    accept: '.json,application/json,text/plain',
    outputLanguage: 'json',
    options: [
      {
        type: 'text',
        id: 'count',
        label: 'Records',
        hint: 'From 1 to 5,000.',
        default: '10',
        placeholder: '10',
        short: true,
      },
      {
        type: 'text',
        id: 'seed',
        label: 'Seed',
        hint: 'The same seed gives the same records.',
        default: '1',
        placeholder: '1',
        short: true,
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/mock-data/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
