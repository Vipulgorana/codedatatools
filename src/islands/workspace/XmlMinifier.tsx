import { useState } from 'react';
import xmlMinifier from '../../registry/tools/xml-minifier';
import { engine } from '../../engines/xml-minify';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function XmlMinifier({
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
    limits: xmlMinifier.limits,
    inputLabel: 'Input XML',
    outputLabel: 'Minified output',
    language: 'xml',
    sampleInput: sample,
    showSavings: true,
    processLabel: 'Minify XML',
    processIcon: 'compress',
    validLabel: 'Valid XML',
    invalidLabel: 'Invalid XML',
    downloadName: 'minified.xml',
    downloadUploadedSuffix: '.minified.xml',
    downloadMime: 'application/xml;charset=utf-8',
    accept: '.xml,application/xml,text/xml,text/plain',
    inputPlaceholder: 'Paste XML, or drop an .xml file',
    outputPlaceholder: 'Minified XML will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'checkbox',
        id: 'removeComments',
        label: 'Remove comments',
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
        new Worker(new URL('../../engines/xml-minify/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
