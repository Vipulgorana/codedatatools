import { useState } from 'react';
import xmlToExcel from '../../registry/tools/xml-to-excel';
import { engine } from '../../engines/xml-to-xlsx';
import type { CsvToXlsxData } from '../../engines/csv-to-xlsx';
import { XLSX_MIME } from '../../engines/xlsx-shared';
import { SheetPreview } from './SheetPreview';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function XmlToExcel({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: xmlToExcel.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'XML',
    outputLabel: 'Excel file',
    language: 'xml',
    processLabel: 'Convert to Excel',
    processIcon: 'table_chart',
    validLabel: 'Excel file ready',
    invalidLabel: 'Not converted',
    downloadName: 'table.xlsx',
    downloadMime: XLSX_MIME,
    inputPlaceholder: 'Paste XML, or drop an .xml file',
    outputPlaceholder: 'A preview of the sheet will appear here.',
    accept: '.xml,application/xml,text/xml',
    binaryDownloadName: 'table',
    binaryDownloadUploadedSuffix: '',
    binaryFileType: () => ({ extension: 'xlsx', mime: XLSX_MIME }),
    renderBinaryOutput: (data) => <SheetPreview data={data as CsvToXlsxData} />,
    options: [
      {
        type: 'text',
        id: 'sheetName',
        label: 'Sheet name',
        hint: 'Empty uses the name of the repeating element.',
        default: '',
        placeholder: 'Sheet1',
        short: true,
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
        new Worker(new URL('../../engines/xml-to-xlsx/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
