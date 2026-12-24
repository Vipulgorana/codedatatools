import { useState } from 'react';
import csvToJsonTool from '../../registry/tools/csv-to-json';
import { engine } from '../../engines/csv-to-json';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function CsvToJson({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: csvToJsonTool.limits,
    inputLabel: 'Input CSV',
    outputLabel: 'JSON output',
    language: 'plain',
    outputLanguage: 'json',
    sampleInput: sample,
    processLabel: 'Convert to JSON',
    processIcon: 'data_object',
    validLabel: 'Converted JSON',
    invalidLabel: 'Invalid CSV',
    downloadName: 'output.json',
    downloadUploadedSuffix: '.json',
    downloadMime: 'application/json;charset=utf-8',
    accept: '.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain',
    inputPlaceholder: 'Paste CSV with a header row, or drop a .csv or .tsv file',
    outputPlaceholder: 'JSON output will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'delimiter',
        label: 'Delimiter',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Auto-detect' },
          { value: ',', label: 'Comma (,)' },
          { value: ';', label: 'Semicolon (;)' },
          { value: 'tab', label: 'Tab (TSV)' },
          { value: '|', label: 'Pipe (|)' },
        ],
      },
      {
        type: 'select',
        id: 'shape',
        label: 'Rows as',
        hint: 'Arrays hold only the values.',
        default: 'objects',
        choices: [
          { value: 'objects', label: 'Objects' },
          { value: 'arrays', label: 'Arrays' },
        ],
      },
      {
        type: 'select',
        id: 'indent',
        label: 'Indentation',
        default: '2',
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
          { value: 'compact', label: 'Compact' },
        ],
      },
      {
        type: 'checkbox',
        id: 'hasHeader',
        label: 'Header row',
        hint: 'The first row holds the column names.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'detectTypes',
        label: 'Detect types',
        hint: '42 becomes a number. 02139 stays text.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'emptyAsNull',
        label: 'Empty as null',
        hint: 'Instead of an empty string.',
        default: false,
      },
      {
        type: 'checkbox',
        id: 'nested',
        label: 'Nest dotted names',
        hint: 'user.city becomes city inside user.',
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
        new Worker(new URL('../../engines/csv-to-json/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
