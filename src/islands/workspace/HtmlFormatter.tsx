import { useState } from 'react';
import htmlFormatter from '../../registry/tools/html-formatter';
import { engine } from '../../engines/html-format';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function HtmlFormatter({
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
    limits: htmlFormatter.limits,
    inputLabel: 'Input HTML',
    outputLabel: 'Formatted HTML',
    language: 'html',
    outputLanguage: 'html',
    sampleInput: sample,
    processLabel: 'Format HTML',
    processIcon: 'html',
    validLabel: 'Formatted HTML',
    invalidLabel: 'Formatting error',
    downloadName: 'formatted.html',
    downloadUploadedSuffix: '.formatted.html',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.html,.htm,text/html,text/plain',
    inputPlaceholder: 'Paste HTML markup to format locally, or drop an .html file',
    outputPlaceholder: 'Formatted HTML markup will appear here as inert text.',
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
      {
        type: 'select',
        id: 'wrapWidth',
        label: 'Attribute wrap width',
        default: '80',
        choices: [
          { value: '80', label: '80 characters (default)' },
          { value: '100', label: '100 characters' },
          { value: '120', label: '120 characters' },
          { value: '0', label: 'Single line (no wrap)' },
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
        new Worker(new URL('../../engines/html-format/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
