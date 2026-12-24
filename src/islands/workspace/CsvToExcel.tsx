import { useState } from 'react';
import csvToExcel from '../../registry/tools/csv-to-excel';
import { engine } from '../../engines/csv-to-xlsx';
import type { CsvToXlsxData } from '../../engines/csv-to-xlsx';
import { XLSX_MIME } from '../../engines/xlsx-shared';
import { SheetPreview } from './SheetPreview';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function CsvToExcel({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: csvToExcel.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'CSV',
    outputLabel: 'Excel file',
    language: 'plain',
    processLabel: 'Convert to Excel',
    processIcon: 'table_chart',
    validLabel: 'Excel file ready',
    invalidLabel: 'Invalid CSV',
    downloadName: 'table.xlsx',
    downloadMime: XLSX_MIME,
    binaryDownloadName: 'table',
    binaryDownloadUploadedSuffix: '',
    binaryFileType: () => ({ extension: 'xlsx', mime: XLSX_MIME }),
    renderBinaryOutput: (data) => <SheetPreview data={data as CsvToXlsxData} />,
    accept: '.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain',
    inputPlaceholder: 'Paste CSV, or drop a .csv or .tsv file',
    outputPlaceholder: 'A preview of the sheet will appear here.',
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
        type: 'text',
        id: 'sheetName',
        label: 'Sheet name',
        default: '',
        placeholder: 'Sheet1',
      },
      {
        type: 'checkbox',
        id: 'hasHeader',
        label: 'Header row',
        hint: 'Makes the first row bold, keeps it in view and adds filter buttons.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'detectTypes',
        label: 'Numbers and dates',
        hint: '12.50 becomes a number and 2025-03-01 a date. 02139 stays text.',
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
        new Worker(new URL('../../engines/csv-to-xlsx/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
