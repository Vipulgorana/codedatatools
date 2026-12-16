import { useState } from 'react';
import csvTool from '../../registry/tools/json-to-csv';
import { engine } from '../../engines/json-to-csv';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonToCsv({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: csvTool.limits,
    inputLabel: 'Input JSON',
    outputLabel: 'CSV output',
    language: 'json',
    outputLanguage: 'plain',
    sampleInput: sample,
    processLabel: 'Convert to CSV',
    processIcon: 'table_chart',
    validLabel: 'Converted CSV',
    invalidLabel: 'Invalid JSON or shape',
    downloadName: 'output.csv',
    downloadUploadedSuffix: '.csv',
    downloadMime: 'text/csv;charset=utf-8',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: 'Paste a JSON array of objects (or a single object), or drop a .json file',
    outputPlaceholder: 'RFC 4180 CSV output will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'delimiter',
        label: 'Delimiter',
        default: ',',
        inlineOnDesktop: true,
        choices: [
          { value: ',', label: 'Comma (,)' },
          { value: ';', label: 'Semicolon (;)' },
          { value: 'tab', label: 'Tab (TSV)' },
        ],
      },
      {
        type: 'select',
        id: 'nestedObjects',
        label: 'Nested objects',
        default: 'flatten',
        choices: [
          { value: 'flatten', label: 'Flatten with dot paths' },
          { value: 'json', label: 'Keep compact JSON string' },
        ],
      },
      { type: 'checkbox', id: 'includeHeader', label: 'Include header row', default: true },
      {
        type: 'checkbox',
        id: 'protectFormulas',
        label: "Prefix formula cells (=, +, -, @) with '",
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
        new Worker(new URL('../../engines/json-to-csv/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
