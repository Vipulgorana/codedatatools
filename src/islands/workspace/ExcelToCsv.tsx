import { useState } from 'react';
import excelToCsv from '../../registry/tools/excel-to-csv';
import { engine } from '../../engines/xlsx-to-csv';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function ExcelToCsv({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: excelToCsv.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'Excel file or cells',
    outputLabel: 'CSV',
    language: 'plain',
    binaryUpload: true,
    renderBinaryInput: () => (
      <p className="text-body-sm text-on-surface-secondary">
        Choose another sheet by its name under Sheet.
      </p>
    ),
    processLabel: 'Convert to CSV',
    processIcon: 'csv',
    validLabel: 'Converted to CSV',
    invalidLabel: 'Not converted',
    downloadName: 'table.csv',
    downloadUploadedSuffix: '.csv',
    downloadMime: 'text/csv;charset=utf-8',
    accept: '.xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    inputPlaceholder: 'Drop an .xlsx file, or paste cells copied from a spreadsheet',
    outputPlaceholder: 'The CSV will appear here.',
    options: [
      {
        type: 'text',
        id: 'sheet',
        label: 'Sheet',
        hint: 'Name or number of the sheet. Empty takes the first one.',
        default: '',
        placeholder: 'First sheet',
      },
      {
        type: 'select',
        id: 'delimiter',
        label: 'Delimiter',
        default: ',',
        choices: [
          { value: ',', label: 'Comma (,)' },
          { value: ';', label: 'Semicolon (;)' },
          { value: 'tab', label: 'Tab (TSV)' },
          { value: '|', label: 'Pipe (|)' },
        ],
      },
      {
        type: 'checkbox',
        id: 'skipEmptyRows',
        label: 'Skip empty rows',
        default: false,
      },
      {
        type: 'checkbox',
        id: 'bom',
        label: 'Mark as UTF-8',
        hint: 'Adds an invisible mark, so that Excel reads accented letters when it opens the CSV.',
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
        new Worker(new URL('../../engines/xlsx-to-csv/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
