import { useState } from 'react';
import htmlToMarkdown from '../../registry/tools/html-to-markdown';
import { engine } from '../../engines/html-to-markdown';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function HtmlToMarkdown({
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
    limits: htmlToMarkdown.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'HTML',
    outputLabel: 'Markdown',
    language: 'html',
    outputLanguage: 'plain',
    processLabel: 'Convert to Markdown',
    processIcon: 'notes',
    validLabel: 'Markdown ready',
    invalidLabel: 'Nothing to convert',
    downloadName: 'page.md',
    downloadUploadedSuffix: '.md',
    downloadMime: 'text/markdown;charset=utf-8',
    accept: '.html,.htm,text/html,text/plain',
    inputPlaceholder: 'Paste HTML, or drop an .html file',
    outputPlaceholder: 'The Markdown will appear here.',
    options: [
      {
        type: 'select',
        id: 'links',
        label: 'Links',
        default: 'inline',
        choices: [
          { value: 'inline', label: 'In the text' },
          { value: 'reference', label: 'Collected at the end' },
          { value: 'none', label: 'Text only' },
        ],
      },
      {
        type: 'select',
        id: 'bullet',
        label: 'Bullets',
        default: '-',
        choices: [
          { value: '-', label: '- Dash' },
          { value: '*', label: '* Star' },
          { value: '+', label: '+ Plus' },
        ],
      },
      {
        type: 'text',
        id: 'baseUrl',
        label: 'Page address',
        default: '',
        placeholder: 'https://example.com/',
        hint: 'Completes links such as /about. The page is not opened.',
      },
      {
        type: 'checkbox',
        id: 'images',
        label: 'Images',
        hint: 'Off: only the description of an image stays.',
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
        new Worker(new URL('../../engines/html-to-markdown/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
