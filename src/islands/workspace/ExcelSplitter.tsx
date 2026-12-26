import { useState } from 'react';
import excelSplitter from '../../registry/tools/excel-splitter';
import { engine } from '../../engines/xlsx-split';
import type { ZipData } from '../../engines/csv-split';
import { ZipList } from './ZipList';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function ExcelSplitter({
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
    limits: excelSplitter.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'Excel or cells',
    outputLabel: 'ZIP of Excel files',
    language: 'plain',
    processLabel: 'Split workbook',
    processIcon: 'splitscreen',
    validLabel: 'Files ready',
    invalidLabel: 'Not split',
    downloadName: 'parts.zip',
    downloadMime: 'application/zip',
    inputPlaceholder: 'Drop an .xlsx file, or paste cells copied from a spreadsheet',
    outputPlaceholder: 'The list of files will appear here.',
    accept: '.xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    binaryUpload: true,
    renderBinaryInput: () => (
      <p className="text-body-sm text-on-surface-secondary">Choose how to split under Split.</p>
    ),
    binaryDownloadName: 'parts',
    binaryDownloadUploadedSuffix: '-parts',
    binaryFileType: () => ({ extension: 'zip', mime: 'application/zip' }),
    renderBinaryOutput: (data) => <ZipList data={data as ZipData} />,
    options: [
      {
        type: 'select',
        id: 'mode',
        label: 'Split',
        default: 'rows',
        choices: [
          { value: 'sheets', label: 'One file per sheet' },
          { value: 'rows', label: 'Every set number of rows' },
        ],
      },
      {
        type: 'text',
        id: 'sheet',
        label: 'Sheet',
        hint: 'Only for splitting by rows. Empty takes the first one.',
        default: '',
        placeholder: 'First sheet',
        short: true,
      },
      {
        type: 'text',
        id: 'rows',
        label: 'Rows per file',
        hint: 'Only for splitting by rows.',
        default: '1000',
        placeholder: '1000',
        short: true,
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/xlsx-split/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
