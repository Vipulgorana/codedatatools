import { useState } from 'react';
import jsonToExcel from '../../registry/tools/json-to-excel';
import { engine } from '../../engines/json-to-xlsx';
import type { CsvToXlsxData } from '../../engines/csv-to-xlsx';
import { XLSX_MIME } from '../../engines/xlsx-shared';
import { SheetPreview } from './SheetPreview';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonToExcel({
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
    limits: jsonToExcel.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'JSON',
    outputLabel: 'Excel file',
    language: 'json',
    processLabel: 'Convert to Excel',
    processIcon: 'table_chart',
    validLabel: 'Excel file ready',
    invalidLabel: 'Cannot convert this',
    downloadName: 'table.xlsx',
    downloadMime: XLSX_MIME,
    binaryDownloadName: 'table',
    binaryDownloadUploadedSuffix: '',
    binaryFileType: () => ({ extension: 'xlsx', mime: XLSX_MIME }),
    renderBinaryOutput: (data) => <SheetPreview data={data as CsvToXlsxData} />,
    accept: '.json,.jsonl,.ndjson,application/json,text/plain',
    inputPlaceholder: 'Paste a JSON list, or drop a .json file',
    outputPlaceholder: 'A preview of the sheet will appear here.',
    options: [
      {
        type: 'select',
        id: 'nestedObjects',
        label: 'Nested objects',
        default: 'flatten',
        choices: [
          { value: 'flatten', label: 'Own columns' },
          { value: 'json', label: 'JSON in one cell' },
        ],
      },
      { type: 'text', id: 'sheetName', label: 'Sheet name', default: '', placeholder: 'Sheet1' },
      {
        type: 'checkbox',
        id: 'dates',
        label: 'Dates',
        hint: 'A text such as 2025-11-03 becomes a date that Excel can sort.',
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
        new Worker(new URL('../../engines/json-to-xlsx/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
