import { useState } from 'react';
import excelToXml from '../../registry/tools/excel-to-xml';
import { engine } from '../../engines/xlsx-to-xml';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function ExcelToXml({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: excelToXml.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'Excel or cells',
    outputLabel: 'XML',
    language: 'xml',
    processLabel: 'Convert to XML',
    processIcon: 'code',
    validLabel: 'Converted to XML',
    invalidLabel: 'Not converted',
    downloadName: 'table.xml',
    downloadMime: 'application/xml;charset=utf-8',
    inputPlaceholder: 'Drop an .xlsx file, or paste cells copied from a spreadsheet',
    outputPlaceholder: 'The XML will appear here.',
    accept: '.xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    binaryUpload: true,
    renderBinaryInput: () => (
      <p className="text-body-sm text-on-surface-secondary">
        Choose another sheet by its name under Sheet.
      </p>
    ),
    downloadUploadedSuffix: '.xml',
    options: [
      {
        type: 'text',
        id: 'sheet',
        label: 'Sheet',
        hint: 'Name or number of the sheet. Empty takes the first one.',
        default: '',
        placeholder: 'First sheet',
        short: true,
      },
      {
        type: 'text',
        id: 'rootName',
        label: 'Outer element',
        hint: 'The element around all rows.',
        default: 'rows',
        placeholder: 'rows',
        short: true,
      },
      {
        type: 'text',
        id: 'rowName',
        label: 'Row element',
        hint: 'The element for one row.',
        default: 'row',
        placeholder: 'row',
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
        new Worker(new URL('../../engines/xlsx-to-xml/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
