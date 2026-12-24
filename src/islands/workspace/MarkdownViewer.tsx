import { useState } from 'react';
import markdownViewer from '../../registry/tools/markdown-viewer';
import { engine, type MarkdownData } from '../../engines/markdown-render';
import { MarkdownPreview } from './MarkdownPreview';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function MarkdownViewer({ name, sample }: { name: string; sample: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    // Shorter than the default delay, so that the preview keeps up with typing.
    limits: { ...markdownViewer.limits, debounceMs: 150 },
    inputLabel: 'Markdown',
    outputLabel: 'Result',
    language: 'plain',
    outputLanguage: 'html',
    outputView: {
      label: 'Preview',
      textLabel: 'HTML',
      regionLabel: 'Preview of your Markdown',
      render: (data) => <MarkdownPreview data={data as MarkdownData} />,
    },
    sampleInput: sample,
    processLabel: 'Update Preview',
    processIcon: 'description',
    validLabel: 'Preview updated',
    invalidLabel: 'No preview',
    downloadName: 'document.html',
    downloadUploadedSuffix: '.html',
    downloadMime: 'text/html;charset=utf-8',
    accept: '.md,.markdown,.mdown,.mkd,.txt,text/markdown,text/plain',
    inputPlaceholder: 'Write or paste Markdown, or drop an .md file',
    wrapInput: true,
    outputPlaceholder: 'The preview will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'document',
        label: 'HTML output',
        default: 'fragment',
        choices: [
          { value: 'fragment', label: 'Content only' },
          { value: 'page', label: 'Full page' },
        ],
      },
      {
        type: 'select',
        id: 'html',
        label: 'Embedded HTML',
        hint: 'What happens to HTML tags inside the Markdown.',
        default: 'text',
        choices: [
          { value: 'text', label: 'Show as text (safe)' },
          { value: 'raw', label: 'Keep in HTML output (trusted text only)' },
        ],
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/markdown-render/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
