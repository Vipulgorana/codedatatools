import { useState } from 'react';
import xmlFormatter from '../../registry/tools/xml-formatter';
import { engine } from '../../engines/xml-format';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function XmlFormatter({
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
    limits: xmlFormatter.limits,
    inputLabel: 'Input XML',
    outputLabel: 'Formatted output',
    language: 'xml',
    sampleInput: sample,
    processLabel: 'Format XML',
    processIcon: 'code',
    validLabel: 'Valid XML',
    invalidLabel: 'Invalid XML',
    downloadName: 'formatted.xml',
    downloadUploadedSuffix: '.formatted.xml',
    downloadMime: 'application/xml;charset=utf-8',
    accept: '.xml,application/xml,text/xml,text/plain',
    inputPlaceholder: 'Paste compact or unformatted XML, or drop an .xml file',
    outputPlaceholder: 'Formatted XML will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'indent',
        label: 'Indentation',
        default: '2',
        inlineOnDesktop: true,
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
          { value: 'tab', label: 'Tab' },
        ],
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
        new Worker(new URL('../../engines/xml-format/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
