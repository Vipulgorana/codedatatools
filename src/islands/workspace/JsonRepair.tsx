import { useState } from 'react';
import repairTool from '../../registry/tools/json-repair';
import { engine } from '../../engines/json-repair';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonRepair({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: repairTool.limits,
    inputLabel: 'Malformed JSON input',
    outputLabel: 'Repaired JSON (Revalidated)',
    language: 'json',
    sampleInput: sample,
    processLabel: 'Repair JSON',
    processIcon: 'tune',
    validLabel: 'Repaired & revalidated',
    invalidLabel: 'Cannot repair safely',
    downloadName: 'repaired.json',
    downloadUploadedSuffix: '.repaired.json',
    downloadMime: 'application/json',
    accept: '.json,application/json,text/plain',
    inputPlaceholder:
      'Paste malformed JSON (e.g. trailing commas, comments, single quotes, Python True/None)…',
    outputPlaceholder: 'Conservatively repaired and RFC 8259 revalidated JSON will appear here.',
    acceptOutputLabel: 'Apply repaired JSON to input',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'format',
        label: 'Output format',
        default: '2',
        inlineOnDesktop: true,
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
          { value: 'compact', label: 'Compact (minified)' },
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
        new Worker(new URL('../../engines/json-repair/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
