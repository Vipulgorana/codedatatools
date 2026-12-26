import { useState } from 'react';
import csvSplitter from '../../registry/tools/csv-splitter';
import { engine } from '../../engines/csv-split';
import type { ZipData } from '../../engines/csv-split';
import { ZipList } from './ZipList';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function CsvSplitter({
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
    limits: csvSplitter.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'CSV',
    outputLabel: 'ZIP of CSV files',
    language: 'plain',
    processLabel: 'Split CSV',
    processIcon: 'splitscreen',
    validLabel: 'Files ready',
    invalidLabel: 'Not split',
    downloadName: 'parts.zip',
    downloadMime: 'application/zip',
    inputPlaceholder: 'Paste CSV, or drop a .csv file',
    outputPlaceholder: 'The list of files will appear here.',
    accept: '.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain',
    binaryDownloadName: 'parts',
    binaryDownloadUploadedSuffix: '-parts',
    binaryFileType: () => ({ extension: 'zip', mime: 'application/zip' }),
    renderBinaryOutput: (data) => <ZipList data={data as ZipData} />,
    options: [
      {
        type: 'text',
        id: 'rows',
        label: 'Rows per file',
        hint: 'Without the header row.',
        default: '1000',
        placeholder: '1000',
        short: true,
      },
      {
        type: 'checkbox',
        id: 'hasHeader',
        label: 'Header row',
        hint: 'Puts the first row at the top of every file.',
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
        new Worker(new URL('../../engines/csv-split/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
