import { useState } from 'react';
import xmlTool from '../../registry/tools/json-to-xml';
import { engine } from '../../engines/json-to-xml';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonToXml({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: xmlTool.limits,
    inputLabel: 'Input JSON',
    outputLabel: 'XML output',
    language: 'json',
    outputLanguage: 'plain',
    sampleInput: sample,
    processLabel: 'Convert to XML',
    processIcon: 'code',
    validLabel: 'Converted XML',
    invalidLabel: 'Conversion error',
    downloadName: 'output.xml',
    downloadUploadedSuffix: '.xml',
    downloadMime: 'application/xml;charset=utf-8',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: 'Paste JSON to convert to XML 1.0, or drop a .json file',
    outputPlaceholder: 'XML output will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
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
        type: 'text',
        id: 'rootName',
        label: 'Root element',
        default: 'root',
        placeholder: 'root',
        short: true,
      },
      {
        type: 'text',
        id: 'itemName',
        label: 'List items',
        hint: 'Name of the element for each item of a list.',
        default: 'item',
        placeholder: 'item',
        short: true,
      },
      {
        type: 'checkbox',
        id: 'includeDeclaration',
        label: 'XML declaration',
        hint: 'Starts the file with <?xml version="1.0"?>.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'useAttributePrefix',
        label: '@ keys as attributes',
        hint: 'A key such as @id becomes an attribute instead of an element.',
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
        new Worker(new URL('../../engines/json-to-xml/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
