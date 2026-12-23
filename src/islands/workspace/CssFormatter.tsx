import { useState } from 'react';
import cssFormatter from '../../registry/tools/css-formatter';
import { engine } from '../../engines/css-format';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function CssFormatter({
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
    limits: cssFormatter.limits,
    inputLabel: 'Input CSS',
    outputLabel: 'Formatted CSS',
    language: 'css',
    outputLanguage: 'css',
    sampleInput: sample,
    processLabel: 'Format CSS',
    processIcon: 'palette',
    validLabel: 'Formatted CSS',
    invalidLabel: 'Formatting error',
    downloadName: 'formatted.css',
    downloadUploadedSuffix: '.formatted.css',
    downloadMime: 'text/css;charset=utf-8',
    accept: '.css,text/css,text/plain',
    inputPlaceholder: 'Paste CSS stylesheet rules to format locally, or drop a .css file',
    outputPlaceholder: 'Formatted CSS will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'indent',
        label: 'Indent',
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
        new Worker(new URL('../../engines/css-format/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
