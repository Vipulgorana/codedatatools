import { useState } from 'react';
import dedupe from '../../registry/tools/remove-duplicate-lines';
import { engine } from '../../engines/lines-dedupe';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function RemoveDuplicateLines({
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
    limits: dedupe.limits,
    inputLabel: 'Your lines',
    outputLabel: 'Result',
    language: 'plain',
    outputLanguage: 'plain',
    sampleInput: sample,
    processLabel: 'Clean up lines',
    processIcon: 'filter_list',
    validLabel: 'Lines cleaned up',
    invalidLabel: 'No lines',
    downloadName: 'lines.txt',
    downloadUploadedSuffix: '.clean.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.csv,.log,.md,text/plain',
    inputPlaceholder: 'Paste a list with one entry per line, or drop a file',
    outputPlaceholder: 'The list without duplicates will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'keep',
        label: 'Keep',
        default: 'first',
        choices: [
          { value: 'first', label: 'First of each line' },
          { value: 'last', label: 'Last of each line' },
          { value: 'once', label: 'Lines that occur once' },
          { value: 'repeated', label: 'Lines that repeat' },
          { value: 'all', label: 'All lines' },
        ],
      },
      {
        type: 'select',
        id: 'sort',
        label: 'Sort',
        default: 'none',
        choices: [
          { value: 'none', label: 'Original order' },
          { value: 'asc', label: 'A to Z' },
          { value: 'desc', label: 'Z to A' },
        ],
      },
      {
        type: 'checkbox',
        id: 'ignoreCase',
        label: 'Ignore case',
        hint: 'Apple and apple count as the same line.',
        default: false,
      },
      {
        type: 'checkbox',
        id: 'trim',
        label: 'Trim spaces',
        hint: 'Removes spaces at the start and end of each line.',
        default: false,
      },
      { type: 'checkbox', id: 'removeEmpty', label: 'Remove empty lines', default: false },
    ],
    autoPreferenceKey: 'cdt:ws:' + slug,
  };

  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/lines-dedupe/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
