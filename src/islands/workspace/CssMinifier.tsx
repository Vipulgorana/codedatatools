import { useState } from 'react';
import cssMinifier from '../../registry/tools/css-minifier';
import { engine } from '../../engines/css-minify';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function CssMinifier({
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
    limits: cssMinifier.limits,
    inputLabel: 'Input CSS',
    outputLabel: 'Minified CSS',
    language: 'css',
    outputLanguage: 'css',
    sampleInput: sample,
    processLabel: 'Minify CSS',
    processIcon: 'compress',
    validLabel: 'Minified CSS',
    invalidLabel: 'CSS syntax error',
    downloadName: 'minified.css',
    downloadUploadedSuffix: '.min.css',
    downloadMime: 'text/css;charset=utf-8',
    accept: '.css,text/css,text/plain',
    inputPlaceholder: 'Paste CSS stylesheet rules to minify safely, or drop a .css file',
    outputPlaceholder: 'Minified CSS will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'checkbox',
        id: 'restructure',
        label: 'Safe restructure cleanup',
        hint: 'Removes empty rules and trailing semicolons.',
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
        new Worker(new URL('../../engines/css-minify/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
