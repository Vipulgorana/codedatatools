import { useState } from 'react';
import xmlToCsv from '../../registry/tools/xml-to-csv';
import { engine } from '../../engines/xml-to-csv';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function XmlToCsv({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: xmlToCsv.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'XML',
    outputLabel: 'CSV',
    language: 'xml',
    processLabel: 'Convert to CSV',
    processIcon: 'csv',
    validLabel: 'Converted to CSV',
    invalidLabel: 'Not converted',
    downloadName: 'table.csv',
    downloadMime: 'text/csv;charset=utf-8',
    inputPlaceholder: 'Paste XML, or drop an .xml file',
    outputPlaceholder: 'The CSV will appear here.',
    accept: '.xml,application/xml,text/xml',
    outputLanguage: 'plain',
    options: [
      {
        type: 'select',
        id: 'delimiter',
        label: 'Delimiter',
        default: ',',
        choices: [
          { value: ',', label: 'Comma (,)' },
          { value: ';', label: 'Semicolon (;)' },
          { value: 'tab', label: 'Tab (TSV)' },
        ],
      },
      {
        type: 'checkbox',
        id: 'protectFormulas',
        label: 'Protect spreadsheets',
        hint: 'Stops a cell that starts with = from running as a formula.',
        default: false,
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/xml-to-csv/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
