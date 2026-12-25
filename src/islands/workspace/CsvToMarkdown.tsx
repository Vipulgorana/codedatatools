import { useState } from 'react';
import csvToMarkdown from '../../registry/tools/csv-to-markdown';
import { engine } from '../../engines/csv-to-markdown';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function CsvToMarkdown({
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
    limits: csvToMarkdown.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'CSV',
    language: 'plain',
    invalidLabel: 'Invalid CSV',
    accept: '.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain',
    inputPlaceholder: 'Paste CSV or cells from a spreadsheet, or drop a .csv file',
    outputLabel: 'Markdown',
    outputLanguage: 'plain',
    processLabel: 'Convert to Markdown',
    processIcon: 'table_chart',
    validLabel: 'Table ready',
    downloadName: 'table.md',
    downloadUploadedSuffix: '.md',
    downloadMime: 'text/markdown;charset=utf-8',
    outputPlaceholder: 'The Markdown table will appear here.',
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
        id: 'align',
        label: 'Alignment',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Numbers right' },
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Center' },
          { value: 'right', label: 'Right' },
        ],
      },
      {
        type: 'checkbox',
        id: 'hasHeader',
        label: 'Header row',
        hint: 'Off: the table gets an empty header, because Markdown needs one.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'pretty',
        label: 'Line up the columns',
        hint: 'Adds spaces, so the text is a readable table too.',
        default: true,
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/csv-to-markdown/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
